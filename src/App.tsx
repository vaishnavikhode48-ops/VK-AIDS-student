import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Item, ItemType, ToastMessage } from './types';
import { IS_API_CONFIGURED, api } from './lib/api';
import { REFRESH_INTERVAL_MS, SESSION_STUDENT_KEY } from './lib/constants';
import { buildItemShareUrl, copyToClipboard, parseHashRoute } from './lib/utils';
import { SetupScreen } from './components/SetupScreen';
import { LoginScreen } from './components/LoginScreen';
import { StudentView } from './components/StudentView';
import { AdminPanel } from './components/AdminPanel';
import { ItemDetailsModal } from './components/ItemDetailsModal';
import { ReportFormModal } from './components/ReportFormModal';
import { PhotoLightbox, ToastContainer } from './components/Overlays';

export default function App() {
  // Student ID persisted in sessionStorage; adminKey strictly in memory only
  const [studentId, setStudentId] = useState<string>(() => {
    try {
      return sessionStorage.getItem(SESSION_STUDENT_KEY) || '';
    } catch {
      return '';
    }
  });
  const [adminKey, setAdminKey] = useState<string>('');
  const [hashRoute, setHashRoute] = useState(() => parseHashRoute());
  const [pendingItemId, setPendingItemId] = useState<string | null>(() => {
    const initial = parseHashRoute();
    return initial.itemId;
  });

  // Student feed state
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [feedError, setFeedError] = useState<string>('');
  const [likingId, setLikingId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'home' | 'returned'>('home');

  // Admin state
  const [adminItems, setAdminItems] = useState<Item[]>([]);
  const [adminLoading, setAdminLoading] = useState<boolean>(false);
  const [adminRefreshing, setAdminRefreshing] = useState<boolean>(false);
  const [adminError, setAdminError] = useState<string>('');

  // Modals & UI
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [focusCommentOnOpen, setFocusCommentOnOpen] = useState<boolean>(false);
  const [reportModalType, setReportModalType] = useState<ItemType | null>(null);
  const [zoomedPhoto, setZoomedPhoto] = useState<{ url: string; alt: string } | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [isOffline, setIsOffline] = useState<boolean>(
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );

  // Request sequence guards to ignore stale responses
  const studentReqSeqRef = useRef(0);
  const adminReqSeqRef = useRef(0);
  const studentAbortRef = useRef<AbortController | null>(null);
  const adminAbortRef = useRef<AbortController | null>(null);
  const hasLoadedStudentRef = useRef(false);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (text: string, tone: ToastMessage['tone'] = 'info') => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-2), { id, text, tone }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3600);
    },
    []
  );

  // Online / offline listeners
  useEffect(() => {
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Hash route listener (#admin and #item-ID)
  useEffect(() => {
    const onHashChange = () => {
      const next = parseHashRoute();
      setHashRoute(next);
      if (next.itemId) {
        if (studentId && !adminKey) {
          setSelectedItemId(next.itemId);
          setFocusCommentOnOpen(false);
          setPendingItemId(null);
        } else {
          setPendingItemId(next.itemId);
        }
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [studentId, adminKey]);

  const fetchStudentItems = useCallback(
    async (sid: string, silent = false) => {
      if (!sid || !IS_API_CONFIGURED) return;
      studentAbortRef.current?.abort();
      const controller = new AbortController();
      studentAbortRef.current = controller;
      const reqId = ++studentReqSeqRef.current;

      if (silent || hasLoadedStudentRef.current) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      try {
        const res = await api.list(sid, controller.signal);
        if (reqId !== studentReqSeqRef.current) return;
        if (!res.ok) {
          setFeedError(res.error || 'Could not load items.');
          if (silent) showToast(res.error || 'Could not refresh items.', 'error');
          return;
        }
        setItems(res.items ?? []);
        setFeedError('');
        hasLoadedStudentRef.current = true;
      } catch (err: unknown) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        if (reqId !== studentReqSeqRef.current) return;
        setFeedError('Unable to reach the server. Please try again.');
      } finally {
        if (reqId === studentReqSeqRef.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [showToast]
  );

  const fetchAdminItems = useCallback(
    async (key: string, silent = false) => {
      if (!key || !IS_API_CONFIGURED) return;
      adminAbortRef.current?.abort();
      const controller = new AbortController();
      adminAbortRef.current = controller;
      const reqId = ++adminReqSeqRef.current;

      if (silent) {
        setAdminRefreshing(true);
      } else {
        setAdminLoading(true);
      }

      try {
        const res = await api.adminList(key, controller.signal);
        if (reqId !== adminReqSeqRef.current) return;
        if (!res.ok) {
          setAdminError(res.error || 'Could not load admin list.');
          return;
        }
        setAdminItems(res.items ?? []);
        setAdminError('');
      } catch (err: unknown) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        if (reqId !== adminReqSeqRef.current) return;
        setAdminError('Unable to reach the server. Please try again.');
      } finally {
        if (reqId === adminReqSeqRef.current) {
          setAdminLoading(false);
          setAdminRefreshing(false);
        }
      }
    },
    []
  );

  // Initial student fetch when signed in
  useEffect(() => {
    if (!IS_API_CONFIGURED || !studentId || adminKey || hashRoute.isAdmin) return;
    void fetchStudentItems(studentId, false);
  }, [studentId, adminKey, hashRoute.isAdmin, fetchStudentItems]);

  // Open deep-linked #item-ID once student items are loaded
  useEffect(() => {
    if (!studentId || adminKey || !pendingItemId || loading) return;
    if (!hasLoadedStudentRef.current) return;

    const found = items.find((item) => item.id === pendingItemId);
    if (found) {
      setSelectedItemId(found.id);
      setFocusCommentOnOpen(false);
    } else if (items.length > 0 || !feedError) {
      showToast('That shared item could not be found or may have been removed.', 'error');
    }
    setPendingItemId(null);
  }, [studentId, adminKey, pendingItemId, loading, items, feedError, showToast]);

  // 30-second visible-tab auto-refresh for Student view
  useEffect(() => {
    if (!IS_API_CONFIGURED || !studentId || adminKey || hashRoute.isAdmin) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible' && navigator.onLine) {
        void fetchStudentItems(studentId, true);
      }
    }, REFRESH_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [studentId, adminKey, hashRoute.isAdmin, fetchStudentItems]);

  // 30-second visible-tab auto-refresh for Admin view
  useEffect(() => {
    if (!IS_API_CONFIGURED || !adminKey) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible' && navigator.onLine) {
        void fetchAdminItems(adminKey, true);
      }
    }, REFRESH_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [adminKey, fetchAdminItems]);

  const handleStudentLogin = (sid: string) => {
    try {
      sessionStorage.setItem(SESSION_STUDENT_KEY, sid);
    } catch {
      // Ignore storage failures
    }
    hasLoadedStudentRef.current = false;
    setStudentId(sid);
    setAdminKey('');
    if (hashRoute.isAdmin) {
      window.location.hash = '';
      setHashRoute({ isAdmin: false, itemId: null });
    }
    showToast('Signed in successfully.', 'success');
  };

  const handleAdminLogin = (key: string, initialItems: Item[]) => {
    setAdminKey(key);
    setAdminItems(initialItems);
    setAdminError('');
    setAdminLoading(false);
    window.location.hash = '#admin';
    setHashRoute({ isAdmin: true, itemId: null });
    showToast('Admin console unlocked.', 'success');
  };

  const handleLogout = () => {
    studentAbortRef.current?.abort();
    adminAbortRef.current?.abort();
    studentReqSeqRef.current += 1;
    adminReqSeqRef.current += 1;
    hasLoadedStudentRef.current = false;
    try {
      sessionStorage.removeItem(SESSION_STUDENT_KEY);
    } catch {
      // Ignore
    }
    setStudentId('');
    setAdminKey('');
    setItems([]);
    setAdminItems([]);
    setSelectedItemId(null);
    setReportModalType(null);
    setZoomedPhoto(null);
    setFeedError('');
    setAdminError('');
    if (window.location.hash) {
      window.history.replaceState(null, '', window.location.pathname);
    }
    setHashRoute({ isAdmin: false, itemId: null });
    setPendingItemId(null);
    showToast('Logged out.', 'info');
  };

  const handleOpenDetails = useCallback((item: Item, focusComment = false) => {
    setSelectedItemId(item.id);
    setFocusCommentOnOpen(focusComment);
    if (window.location.hash !== `#item-${encodeURIComponent(item.id)}`) {
      window.history.replaceState(
        null,
        '',
        `${window.location.pathname}#item-${encodeURIComponent(item.id)}`
      );
    }
  }, []);

  const handleCloseDetails = useCallback(() => {
    setSelectedItemId(null);
    setFocusCommentOnOpen(false);
    if (window.location.hash.startsWith('#item-')) {
      window.history.replaceState(null, '', window.location.pathname);
    }
  }, []);

  const handleShare = useCallback(
    async (item: Item) => {
      const shareUrl = buildItemShareUrl(item.id);
      if (navigator.share) {
        try {
          await navigator.share({
            title: `${item.type === 'lost' ? 'Lost' : 'Found'}: ${item.title}`,
            text: `Check this ${item.type} item on Campus Lost & Found: ${item.title}`,
            url: shareUrl,
          });
          return;
        } catch (err: unknown) {
          if (err instanceof DOMException && err.name === 'AbortError') return;
        }
      }
      const copied = await copyToClipboard(shareUrl);
      if (copied) {
        showToast('Share link copied to clipboard.', 'success');
      } else {
        showToast('Could not copy link. Copy it from the address bar.', 'error');
      }
    },
    [showToast]
  );

  const handleLike = useCallback(
    async (target: Item) => {
      if (!studentId || likingId === target.id) return;
      setLikingId(target.id);

      // Optimistic toggle
      setItems((prev) =>
        prev.map((item) =>
          item.id === target.id
            ? {
                ...item,
                liked: !item.liked,
                likes: Math.max(0, item.likes + (item.liked ? -1 : 1)),
              }
            : item
        )
      );

      try {
        const res = await api.like(studentId, target.id);
        if (!res.ok) {
          // Roll back on failure
          setItems((prev) =>
            prev.map((item) =>
              item.id === target.id
                ? { ...item, liked: target.liked, likes: target.likes }
                : item
            )
          );
          showToast(res.error || 'Could not update like.', 'error');
        }
      } catch {
        setItems((prev) =>
          prev.map((item) =>
            item.id === target.id
              ? { ...item, liked: target.liked, likes: target.likes }
              : item
          )
        );
        showToast('Could not update like. Please try again.', 'error');
      } finally {
        setLikingId(null);
      }
    },
    [studentId, likingId, showToast]
  );

  const selectedItem = useMemo(
    () => items.find((item) => item.id === selectedItemId) || null,
    [items, selectedItemId]
  );

  if (!IS_API_CONFIGURED) {
    return <SetupScreen />;
  }

  // Admin panel (password kept in memory only)
  if (adminKey) {
    return (
      <>
        <AdminPanel
          adminKey={adminKey}
          items={adminItems}
          loading={adminLoading}
          refreshing={adminRefreshing}
          error={adminError}
          isOffline={isOffline}
          onRefresh={() => fetchAdminItems(adminKey, true)}
          onLogout={handleLogout}
          onZoomPhoto={(url, alt) => setZoomedPhoto({ url, alt })}
          onToast={showToast}
        />
        <PhotoLightbox
          src={zoomedPhoto?.url ?? null}
          alt={zoomedPhoto?.alt ?? ''}
          onClose={() => setZoomedPhoto(null)}
        />
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  // Login screen (or #admin password prompt)
  if (!studentId || hashRoute.isAdmin) {
    return (
      <>
        <LoginScreen
          key={hashRoute.isAdmin ? 'admin' : 'student'}
          initialMode={hashRoute.isAdmin ? 'admin' : 'student'}
          pendingItemNotice={Boolean(pendingItemId)}
          onStudentLogin={handleStudentLogin}
          onAdminLogin={handleAdminLogin}
          onCancelAdminHash={() => {
            if (window.location.hash === '#admin') {
              window.history.replaceState(null, '', window.location.pathname);
            }
            setHashRoute({ isAdmin: false, itemId: pendingItemId });
          }}
        />
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  // Authenticated Student App
  return (
    <>
      <StudentView
        items={items}
        loading={loading}
        refreshing={refreshing}
        error={feedError}
        isOffline={isOffline}
        likingId={likingId}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onRefresh={() => void fetchStudentItems(studentId, true)}
        onLogout={handleLogout}
        onOpenReport={(type) => setReportModalType(type)}
        onOpenDetails={handleOpenDetails}
        onLike={(item) => void handleLike(item)}
        onShare={(item) => void handleShare(item)}
      />

      {selectedItem && (
        <ItemDetailsModal
          item={selectedItem}
          allItems={items}
          studentId={studentId}
          focusCommentOnOpen={focusCommentOnOpen}
          onClose={handleCloseDetails}
          onSelectMatch={(match) => handleOpenDetails(match, false)}
          onShare={(item) => void handleShare(item)}
          onZoomPhoto={(url, alt) => setZoomedPhoto({ url, alt })}
          onToast={showToast}
          onMutated={() => fetchStudentItems(studentId, true)}
        />
      )}

      {reportModalType && (
        <ReportFormModal
          initialType={reportModalType}
          studentId={studentId}
          onClose={() => setReportModalType(null)}
          onSuccess={async () => {
            setReportModalType(null);
            setActiveTab('home');
            showToast('Your report has been posted!', 'success');
            await fetchStudentItems(studentId, true);
          }}
        />
      )}

      <PhotoLightbox
        src={zoomedPhoto?.url ?? null}
        alt={zoomedPhoto?.alt ?? ''}
        onClose={() => setZoomedPhoto(null)}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </>
  );
}
