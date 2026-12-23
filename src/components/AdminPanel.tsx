import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Copy,
  Download,
  Flag,
  LogOut,
  MessageCircle,
  RefreshCw,
  Search,
  Trash2,
  WifiOff,
  X,
  ZoomIn,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { Item, ItemStatus, ItemType } from '../types';
import {
  copyToClipboard,
  exportItemsToCsv,
  formatDisplayDate,
  formatTimeAgo,
  isSafeHttpUrl,
} from '../lib/utils';
import { Wordmark } from './Brand';
import { ItemPhoto } from './ItemPhoto';
import { ConfirmDialog } from './Overlays';
import { api } from '../lib/api';

type StatFilter = 'all' | 'reported' | 'open' | 'returned' | 'hidden' | 'comments';
type SortOption = 'reported' | 'newest' | 'oldest' | 'comments';

interface AdminPanelProps {
  adminKey: string;
  items: Item[];
  loading: boolean;
  refreshing: boolean;
  error: string;
  isOffline: boolean;
  onRefresh: () => Promise<void>;
  onLogout: () => void;
  onZoomPhoto: (url: string, alt: string) => void;
  onToast: (text: string, tone?: 'info' | 'success' | 'error') => void;
}

export function AdminPanel({
  adminKey,
  items,
  loading,
  refreshing,
  error,
  isOffline,
  onRefresh,
  onLogout,
  onZoomPhoto,
  onToast,
}: AdminPanelProps) {
  const [statFilter, setStatFilter] = useState<StatFilter>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | ItemType>('all');
  const [sortBy, setSortBy] = useState<SortOption>('reported');
  const [search, setSearch] = useState('');
  const [expandedComments, setExpandedComments] = useState<Record<string, boolean>>({});
  const [busyStatusId, setBusyStatusId] = useState<string | null>(null);

  const [confirmState, setConfirmState] = useState<
    | { kind: 'post'; item: Item }
    | { kind: 'comment'; commentId: string; author: string; itemTitle: string }
    | null
  >(null);
  const [confirmBusy, setConfirmBusy] = useState(false);

  const stats = useMemo(() => {
    let reported = 0;
    let open = 0;
    let returned = 0;
    let hidden = 0;
    let comments = 0;
    for (const item of items) {
      if ((item.flags ?? 0) > 0) reported += 1;
      if (item.status === 'open') open += 1;
      else if (item.status === 'returned') returned += 1;
      else if (item.status === 'hidden') hidden += 1;
      comments += item.comments.length;
    }
    return { total: items.length, reported, open, returned, hidden, comments };
  }, [items]);

  const filteredItems = useMemo(() => {
    const query = search.trim().toLowerCase();
    const list = items.filter((item) => {
      if (statFilter === 'reported' && (item.flags ?? 0) <= 0) return false;
      if (statFilter === 'open' && item.status !== 'open') return false;
      if (statFilter === 'returned' && item.status !== 'returned') return false;
      if (statFilter === 'hidden' && item.status !== 'hidden') return false;
      if (statFilter === 'comments' && item.comments.length === 0) return false;
      if (typeFilter !== 'all' && item.type !== typeFilter) return false;

      if (query) {
        const commentBlob = item.comments
          .map((c) => `${c.name} ${c.text} ${c.studentId ?? ''}`)
          .join(' ');
        const hay = `${item.title} ${item.description} ${item.location} ${item.category} ${item.name} ${item.email} ${item.phone} ${item.studentId ?? ''} ${commentBlob}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      const aFlags = a.flags ?? 0;
      const bFlags = b.flags ?? 0;
      const aTime = new Date(a.createdAt).getTime() || 0;
      const bTime = new Date(b.createdAt).getTime() || 0;

      if (sortBy === 'reported') {
        if (bFlags !== aFlags) return bFlags - aFlags;
        return bTime - aTime;
      }
      if (sortBy === 'oldest') {
        return aTime - bTime;
      }
      if (sortBy === 'comments') {
        if (b.comments.length !== a.comments.length) {
          return b.comments.length - a.comments.length;
        }
        return bTime - aTime;
      }
      return bTime - aTime;
    });
  }, [items, statFilter, typeFilter, sortBy, search]);

  const handleCopyId = async (studentId: string) => {
    const ok = await copyToClipboard(studentId);
    if (ok) {
      onToast(`Copied ${studentId}`, 'success');
    } else {
      onToast('Could not copy student ID.', 'error');
    }
  };

  const handleStatusChange = async (item: Item, nextStatus: ItemStatus) => {
    if (item.status === nextStatus) return;
    setBusyStatusId(item.id);
    try {
      const res = await api.adminStatus(adminKey, item.id, nextStatus);
      if (!res.ok) {
        onToast(res.error || 'Could not update status.', 'error');
        return;
      }
      onToast(`Status updated to ${nextStatus}.`, 'success');
      await onRefresh();
    } catch {
      onToast('Could not update status. Please try again.', 'error');
    } finally {
      setBusyStatusId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmState) return;
    setConfirmBusy(true);
    try {
      if (confirmState.kind === 'post') {
        const res = await api.adminDelete(adminKey, confirmState.item.id);
        if (!res.ok) {
          onToast(res.error || 'Could not delete post.', 'error');
        } else {
          onToast('Post deleted.', 'success');
          await onRefresh();
        }
      } else {
        const res = await api.adminDeleteComment(adminKey, confirmState.commentId);
        if (!res.ok) {
          onToast(res.error || 'Could not delete comment.', 'error');
        } else {
          onToast('Comment deleted.', 'success');
          await onRefresh();
        }
      }
      setConfirmState(null);
    } catch {
      onToast('Delete request failed. Please try again.', 'error');
      setConfirmState(null);
    } finally {
      setConfirmBusy(false);
    }
  };

  const handleExportCsv = () => {
    if (filteredItems.length === 0) {
      onToast('No records to export.', 'info');
      return;
    }
    exportItemsToCsv(filteredItems);
    onToast(`Exported ${filteredItems.length} item(s) to CSV.`, 'success');
  };

  const statCards: Array<{ key: StatFilter; label: string; value: number; tone: string }> = [
    { key: 'all', label: 'Total', value: stats.total, tone: 'text-[#1C2A36]' },
    { key: 'reported', label: 'Reported', value: stats.reported, tone: 'text-[#B45309]' },
    { key: 'open', label: 'Open', value: stats.open, tone: 'text-[#3B5F7A]' },
    { key: 'returned', label: 'Returned', value: stats.returned, tone: 'text-[#1E6A4D]' },
    { key: 'hidden', label: 'Hidden', value: stats.hidden, tone: 'text-[#64748B]' },
    { key: 'comments', label: 'Comments', value: stats.comments, tone: 'text-[#B84F36]' },
  ];

  return (
    <div className="min-h-screen bg-[#F6F8FA] pb-12">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 glass-surface border-b border-[#1C2A36]/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Wordmark variant="dark" compact />
            <span className="hidden sm:inline-block text-xs font-semibold text-[#4E6273] pl-3 border-l border-[#1C2A36]/12 whitespace-nowrap">
              Admin Console
            </span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={handleExportCsv}
              className="min-h-[44px] px-3 sm:px-4 rounded-2xl bg-[#ECF2F6] hover:bg-[#DCE7EF] text-[#2C4A61] text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Download className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">Export CSV</span>
            </button>
            <button
              type="button"
              onClick={() => void onRefresh()}
              disabled={refreshing}
              aria-label="Refresh admin list"
              className="min-w-[44px] min-h-[44px] px-3 rounded-2xl bg-white hover:bg-[#ECF2F6] text-[#1C2A36] border border-[#1C2A36]/10 inline-flex items-center justify-center gap-1.5 text-sm font-medium transition-colors cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
              <span className="hidden md:inline">Refresh</span>
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="min-h-[44px] px-3 sm:px-4 rounded-2xl bg-[#1C2A36] hover:bg-[#2C4052] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <LogOut className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">Log out</span>
            </button>
          </div>
        </div>
      </header>

      {isOffline && (
        <div
          role="status"
          className="bg-[#FEF3C7] text-[#92400E] px-4 py-2.5 text-xs sm:text-sm font-medium flex items-center justify-center gap-2"
        >
          <WifiOff className="w-4 h-4 shrink-0" />
          <span>You are offline. Changes cannot be saved until you reconnect.</span>
        </div>
      )}

      <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-5 space-y-5">
        {/* Clickable Stat Cards */}
        <section
          className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3"
          aria-label="Summary statistics"
        >
          {statCards.map((card) => {
            const active = statFilter === card.key;
            return (
              <button
                key={card.key}
                type="button"
                onClick={() =>
                  setStatFilter((prev) => (prev === card.key ? 'all' : card.key))
                }
                aria-pressed={active}
                className={`rounded-3xl p-4 text-left transition-all cursor-pointer min-h-[84px] flex flex-col justify-between ${
                  active
                    ? 'bg-[#3B5F7A] text-white shadow-soft'
                    : 'bg-white text-[#1C2A36] shadow-card hover:bg-[#FAFCFE]'
                }`}
              >
                <span
                  className={`text-xs font-medium ${active ? 'text-white/80' : 'text-[#64748B]'}`}
                >
                  {card.label}
                </span>
                <span
                  className={`text-2xl font-bold tabular-nums tracking-tight ${
                    active ? 'text-white' : card.tone
                  }`}
                >
                  {card.value}
                </span>
              </button>
            );
          })}
        </section>

        {/* Search, Type & Sort Controls */}
        <section className="bg-white rounded-3xl p-4 shadow-card flex flex-col md:flex-row gap-3 items-stretch md:items-center">
          <div className="relative flex-1">
            <Search
              className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search titles, posters, student IDs, or comments"
              aria-label="Search admin items"
              className="w-full min-h-[44px] pl-10 pr-10 rounded-2xl bg-[#F6F8FA] text-sm text-[#1C2A36] border border-[#1C2A36]/10 focus:outline-none focus:ring-2 focus:ring-[#4C7594] focus:bg-white"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label="Clear search"
                className="absolute right-1.5 top-1/2 -translate-y-1/2 min-w-[36px] min-h-[36px] flex items-center justify-center rounded-xl text-[#64748B] hover:bg-[#ECF2F6] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as 'all' | ItemType)}
              aria-label="Filter by type"
              className="min-h-[44px] px-3.5 rounded-2xl bg-[#F6F8FA] text-xs sm:text-sm font-medium text-[#1C2A36] border border-[#1C2A36]/10 focus:outline-none focus:ring-2 focus:ring-[#4C7594] cursor-pointer"
            >
              <option value="all">All types</option>
              <option value="lost">Lost only</option>
              <option value="found">Found only</option>
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              aria-label="Sort posts"
              className="min-h-[44px] px-3.5 rounded-2xl bg-[#F6F8FA] text-xs sm:text-sm font-medium text-[#1C2A36] border border-[#1C2A36]/10 focus:outline-none focus:ring-2 focus:ring-[#4C7594] cursor-pointer"
            >
              <option value="reported">Reported first</option>
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
              <option value="comments">Most comments</option>
            </select>
          </div>
        </section>

        {error && (
          <div
            role="alert"
            className="rounded-2xl bg-[#FDECEC] text-[#A9261C] px-4 py-3 text-sm flex items-center gap-2.5"
          >
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Item List */}
        <section className="space-y-4" aria-label="Moderation list">
          <div className="flex items-center justify-between text-xs text-[#64748B] px-1">
            <span>
              Showing <strong className="text-[#1C2A36] tabular-nums">{filteredItems.length}</strong> of{' '}
              <strong className="text-[#1C2A36] tabular-nums">{items.length}</strong> posts
            </span>
            <span>Auto-refreshes every 30s</span>
          </div>

          {loading ? (
            <div className="space-y-3" aria-busy="true">
              {Array.from({ length: 3 }).map((_, idx) => (
                <div key={idx} className="h-36 rounded-3xl bg-white shadow-card animate-pulse" />
              ))}
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="bg-white rounded-3xl p-10 text-center shadow-card text-sm text-[#4E6273]">
              No posts match the current filters.
            </div>
          ) : (
            filteredItems.map((item) => {
              const safePhoto = isSafeHttpUrl(item.photo);
              const flags = item.flags ?? 0;
              const isCommentsOpen = Boolean(expandedComments[item.id]);

              return (
                <article
                  key={item.id}
                  className={`bg-white rounded-3xl p-4 sm:p-5 shadow-card ${
                    flags > 0 ? 'ring-1 ring-[#F59E0B]/50' : ''
                  }`}
                >
                  <div className="flex flex-col lg:flex-row gap-4">
                    {/* Photo Thumbnail */}
                    <div className="shrink-0">
                      {safePhoto ? (
                        <button
                          type="button"
                          onClick={() => onZoomPhoto(safePhoto, item.title)}
                          className="relative block w-full sm:w-44 aspect-[4/3] rounded-2xl overflow-hidden cursor-zoom-in group"
                          aria-label={`Zoom photo for ${item.title}`}
                        >
                          <ItemPhoto
                            src={item.photo}
                            alt={item.title}
                            category={item.category}
                            type={item.type}
                            className="w-full h-full"
                            iconSize={28}
                          />
                          <span className="absolute bottom-2 right-2 w-8 h-8 rounded-full bg-[#1C2A36]/75 text-white flex items-center justify-center opacity-90 group-hover:opacity-100">
                            <ZoomIn className="w-4 h-4" />
                          </span>
                        </button>
                      ) : (
                        <ItemPhoto
                          src=""
                          alt={item.title}
                          category={item.category}
                          type={item.type}
                          className="w-full sm:w-44 aspect-[4/3] rounded-2xl"
                          iconSize={28}
                        />
                      )}
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0 space-y-2.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-xs font-semibold text-white ${
                            item.type === 'lost' ? 'bg-[#3B5F7A]' : 'bg-[#D66A4F]'
                          }`}
                        >
                          {item.type === 'lost' ? 'Lost' : 'Found'}
                        </span>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                            item.status === 'returned'
                              ? 'bg-[#EAF5F0] text-[#1E6A4D]'
                              : item.status === 'hidden'
                                ? 'bg-[#E8EEF3] text-[#4E6273]'
                                : 'bg-[#ECF2F6] text-[#3B5F7A]'
                          }`}
                        >
                          {item.status.charAt(0).toUpperCase() + item.status.slice(1)}
                        </span>
                        {flags > 0 && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#FEF3C7] text-[#92400E]">
                            <Flag className="w-3 h-3" />
                            <span className="tabular-nums">
                              {flags} {flags === 1 ? 'report' : 'reports'}
                            </span>
                          </span>
                        )}
                      </div>

                      <div>
                        <h3 className="text-base font-bold text-[#1C2A36] break-words">
                          {item.title}
                        </h3>
                        <p className="mt-1 text-xs text-[#64748B]">
                          {item.category} · {item.location} · {formatDisplayDate(item.date)} · Posted{' '}
                          {formatTimeAgo(item.createdAt)}
                        </p>
                      </div>

                      <p className="text-sm text-[#334859] leading-relaxed whitespace-pre-wrap break-words">
                        {item.description}
                      </p>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#4E6273] pt-1">
                        <span>
                          <strong className="text-[#1C2A36]">Poster:</strong> {item.name}
                        </span>
                        {item.email && <span className="break-all">{item.email}</span>}
                        {item.phone && <span className="tabular-nums">{item.phone}</span>}
                        {item.type === 'found' && (
                          <span>
                            <strong className="text-[#1C2A36]">Custody:</strong>{' '}
                            {item.holding === 'submitted'
                              ? `${item.place} (${item.department})`
                              : 'With finder'}
                          </span>
                        )}
                      </div>

                      {/* Student ID Copy + Controls */}
                      <div className="pt-3 border-t border-[#1C2A36]/7 flex flex-wrap items-center justify-between gap-2.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleCopyId(item.studentId || '')}
                            disabled={!item.studentId}
                            className="min-h-[40px] px-3 rounded-xl bg-[#F6F8FA] hover:bg-[#ECF2F6] text-xs font-mono font-semibold text-[#1C2A36] inline-flex items-center gap-1.5 border border-[#1C2A36]/10 cursor-pointer disabled:opacity-50"
                            title="Copy poster student ID"
                          >
                            <span>{item.studentId || 'Unknown ID'}</span>
                            <Copy className="w-3.5 h-3.5 text-[#4C7594]" />
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              setExpandedComments((prev) => ({
                                ...prev,
                                [item.id]: !prev[item.id],
                              }))
                            }
                            aria-expanded={isCommentsOpen}
                            className="min-h-[40px] px-3 rounded-xl bg-[#F6F8FA] hover:bg-[#ECF2F6] text-xs font-semibold text-[#4E6273] inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            <span className="tabular-nums">{item.comments.length} comments</span>
                            {isCommentsOpen ? (
                              <ChevronUp className="w-3.5 h-3.5" />
                            ) : (
                              <ChevronDown className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>

                        <div className="flex items-center gap-2">
                          <select
                            value={item.status}
                            disabled={busyStatusId === item.id}
                            onChange={(e) =>
                              void handleStatusChange(item, e.target.value as ItemStatus)
                            }
                            aria-label={`Change status for ${item.title}`}
                            className="min-h-[44px] px-3 rounded-xl bg-[#F6F8FA] text-xs font-semibold text-[#1C2A36] border border-[#1C2A36]/12 focus:outline-none focus:ring-2 focus:ring-[#4C7594] cursor-pointer disabled:opacity-50"
                          >
                            <option value="open">Open</option>
                            <option value="returned">Returned</option>
                            <option value="hidden">Hidden</option>
                          </select>

                          <button
                            type="button"
                            onClick={() => setConfirmState({ kind: 'post', item })}
                            aria-label={`Delete post ${item.title}`}
                            className="min-h-[44px] px-3.5 rounded-xl bg-[#FDECEC] hover:bg-[#FAD6D6] text-[#A9261C] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                            <span className="hidden sm:inline">Delete</span>
                          </button>
                        </div>
                      </div>

                      {/* Expandable Admin Comments List */}
                      {isCommentsOpen && (
                        <div className="mt-3 pt-3 border-t border-[#1C2A36]/6 space-y-2">
                          {item.comments.length === 0 ? (
                            <p className="text-xs text-[#64748B]">No comments on this post.</p>
                          ) : (
                            item.comments.map((comment) => (
                              <div
                                key={comment.id}
                                className="rounded-2xl bg-[#F6F8FA] p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                              >
                                <div className="min-w-0">
                                  <div className="flex flex-wrap items-center gap-2 text-xs">
                                    <span className="font-semibold text-[#1C2A36]">
                                      {comment.name}
                                    </span>
                                    <span className="text-[#64748B]">
                                      {formatTimeAgo(comment.createdAt)}
                                    </span>
                                    {comment.studentId && (
                                      <button
                                        type="button"
                                        onClick={() => handleCopyId(comment.studentId || '')}
                                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-white border border-[#1C2A36]/10 font-mono text-[11px] font-semibold text-[#3B5F7A] hover:bg-[#ECF2F6] cursor-pointer"
                                        title="Copy commenter student ID"
                                      >
                                        <span>{comment.studentId}</span>
                                        <Copy className="w-3 h-3" />
                                      </button>
                                    )}
                                  </div>
                                  <p className="mt-1 text-sm text-[#334859] whitespace-pre-wrap break-words">
                                    {comment.text}
                                  </p>
                                </div>

                                <button
                                  type="button"
                                  onClick={() =>
                                    setConfirmState({
                                      kind: 'comment',
                                      commentId: comment.id,
                                      author: comment.name,
                                      itemTitle: item.title,
                                    })
                                  }
                                  aria-label={`Delete comment by ${comment.name}`}
                                  className="min-h-[40px] min-w-[40px] px-3 rounded-xl bg-white hover:bg-[#FDECEC] text-[#A9261C] border border-[#1C2A36]/10 text-xs font-medium inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer self-end sm:self-center"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  <span>Delete</span>
                                </button>
                              </div>
                            ))
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </section>
      </main>

      <ConfirmDialog
        open={confirmState !== null}
        title={
          confirmState?.kind === 'comment'
            ? 'Delete this comment?'
            : 'Delete this post permanently?'
        }
        description={
          confirmState?.kind === 'comment'
            ? `Remove the comment by "${confirmState.author}" on "${confirmState.itemTitle}". This cannot be undone.`
            : confirmState?.kind === 'post'
              ? `Permanently delete "${confirmState.item.title}", its photo, and all ${confirmState.item.comments.length} comment(s). This cannot be undone.`
              : ''
        }
        confirmLabel="Delete"
        tone="danger"
        busy={confirmBusy}
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setConfirmState(null)}
      />
    </div>
  );
}
