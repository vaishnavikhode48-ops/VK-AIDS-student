import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Bell,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  Flag,
  KeyRound,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Send,
  Share2,
  Tag,
  User,
  X,
  ZoomIn,
  ArrowUpRight,
} from 'lucide-react';
import { Item } from '../types';
import {
  buildMailtoHref,
  findPossibleMatches,
  formatDisplayDate,
  formatTimeAgo,
  isSafeHttpUrl,
} from '../lib/utils';
import { api } from '../lib/api';
import { ItemPhoto } from './ItemPhoto';
import { ConfirmDialog } from './Overlays';

interface ItemDetailsModalProps {
  item: Item;
  allItems: Item[];
  studentId: string;
  focusCommentOnOpen?: boolean;
  onClose: () => void;
  onSelectMatch: (item: Item) => void;
  onShare: (item: Item) => void;
  onZoomPhoto: (url: string, alt: string) => void;
  onToast: (text: string, tone?: 'info' | 'success' | 'error') => void;
  onMutated: () => Promise<void>;
}

export function ItemDetailsModal({
  item,
  allItems,
  studentId,
  focusCommentOnOpen = false,
  onClose,
  onSelectMatch,
  onShare,
  onZoomPhoto,
  onToast,
  onMutated,
}: ItemDetailsModalProps) {
  const isLost = item.type === 'lost';
  const isReturned = item.status === 'returned';
  const safePhoto = isSafeHttpUrl(item.photo);
  const mailtoHref = buildMailtoHref(item.email, `Campus Lost & Found: ${item.title}`);

  const matches = useMemo(() => findPossibleMatches(item, allItems), [item, allItems]);

  // Comment draft state (preserved across 30s background refreshes)
  const [commentName, setCommentName] = useState('');
  const [commentText, setCommentText] = useState('');
  const [commentBusy, setCommentBusy] = useState(false);
  const [commentError, setCommentError] = useState('');
  const commentSectionRef = useRef<HTMLDivElement>(null);
  const commentInputRef = useRef<HTMLInputElement>(null);

  // Action drawers: notify / resolve
  const [activeAction, setActiveAction] = useState<'none' | 'notify' | 'resolve'>('none');

  // Notify form
  const [notifyName, setNotifyName] = useState('');
  const [notifyEmail, setNotifyEmail] = useState('');
  const [notifyText, setNotifyText] = useState('');
  const [notifyBusy, setNotifyBusy] = useState(false);
  const [notifyError, setNotifyError] = useState('');

  // Resolve PIN form
  const [pin, setPin] = useState('');
  const [resolveBusy, setResolveBusy] = useState(false);
  const [resolveError, setResolveError] = useState('');

  // Report confirmation
  const [confirmReportOpen, setConfirmReportOpen] = useState(false);
  const [reportBusy, setReportBusy] = useState(false);

  // Reset inline drawers when switching to a different item (e.g. clicking a match)
  const prevItemIdRef = useRef(item.id);
  useEffect(() => {
    if (prevItemIdRef.current !== item.id) {
      prevItemIdRef.current = item.id;
      setActiveAction('none');
      setCommentError('');
      setNotifyError('');
      setResolveError('');
      setPin('');
      setConfirmReportOpen(false);
    }
  }, [item.id]);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !confirmReportOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose, confirmReportOpen]);

  useEffect(() => {
    if (focusCommentOnOpen) {
      window.setTimeout(() => {
        commentSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        commentInputRef.current?.focus();
      }, 150);
    }
  }, [focusCommentOnOpen, item.id]);

  const handleCommentSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setCommentError('');
    const name = commentName.trim();
    const text = commentText.trim();
    if (!name || !text) {
      setCommentError('Enter both your name and comment.');
      return;
    }

    setCommentBusy(true);
    try {
      const res = await api.comment(studentId, item.id, name, text);
      if (!res.ok) {
        setCommentError(res.error || 'Could not post comment.');
        return;
      }
      setCommentText('');
      onToast('Comment added.', 'success');
      await onMutated();
    } catch {
      setCommentError('Could not post comment. Please try again.');
    } finally {
      setCommentBusy(false);
    }
  };

  const handleNotifySubmit = async (e: FormEvent) => {
    e.preventDefault();
    setNotifyError('');
    const name = notifyName.trim();
    const email = notifyEmail.trim();
    const text = notifyText.trim();

    if (!name) {
      setNotifyError('Enter your name.');
      return;
    }
    if (!/^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(email)) {
      setNotifyError('Enter a valid email address.');
      return;
    }
    if (!text) {
      setNotifyError('Write a short message for the poster.');
      return;
    }

    setNotifyBusy(true);
    try {
      const res = await api.notify(studentId, item.id, name, email, text);
      if (!res.ok) {
        setNotifyError(res.error || 'Could not send notification.');
        return;
      }
      setNotifyName('');
      setNotifyEmail('');
      setNotifyText('');
      setActiveAction('none');
      onToast('Message sent to the poster by email.', 'success');
    } catch {
      setNotifyError('Could not send notification. Please try again.');
    } finally {
      setNotifyBusy(false);
    }
  };

  const handleResolveSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setResolveError('');
    if (!/^\d{4}$/.test(pin.trim())) {
      setResolveError('Enter the 4-digit PIN set when this item was posted.');
      return;
    }

    setResolveBusy(true);
    try {
      const res = await api.resolve(studentId, item.id, pin.trim());
      if (!res.ok) {
        setResolveError(res.error || 'Wrong PIN. Please try again.');
        return;
      }
      setPin('');
      setActiveAction('none');
      onToast('Marked as returned!', 'success');
      await onMutated();
    } catch {
      setResolveError('Could not update item status. Please try again.');
    } finally {
      setResolveBusy(false);
    }
  };

  const handleConfirmReport = async () => {
    setReportBusy(true);
    try {
      const res = await api.report(studentId, item.id);
      if (!res.ok) {
        onToast(res.error || 'Could not report post.', 'error');
      } else {
        onToast('Post reported for admin review.', 'success');
      }
      setConfirmReportOpen(false);
    } catch {
      onToast('Could not report post. Please try again.', 'error');
      setConfirmReportOpen(false);
    } finally {
      setReportBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#1C2A36]/55 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="item-details-title"
      onClick={onClose}
    >
      <div
        className="animate-modal-in glass-modal w-full sm:max-w-2xl max-h-[94vh] sm:max-h-[90vh] rounded-t-3xl sm:rounded-3xl shadow-float flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Modal Header */}
        <div className="flex items-center justify-between gap-3 px-5 py-3.5 border-b border-[#1C2A36]/8 bg-white/90 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className={`px-3 py-1 rounded-full text-xs font-semibold text-white shrink-0 ${
                isLost ? 'bg-[#3B5F7A]' : 'bg-[#D66A4F]'
              }`}
            >
              {isLost ? 'Lost' : 'Found'}
            </span>
            {isReturned && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-[#2A8562] text-white shrink-0">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Returned</span>
              </span>
            )}
            <span className="text-xs text-[#64748B] truncate hidden sm:inline">
              {item.category}
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close item details"
            className="min-w-[44px] min-h-[44px] -mr-2 flex items-center justify-center rounded-2xl text-[#4E6273] hover:bg-[#ECF2F6] hover:text-[#1C2A36] transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto overscroll-contain">
          {/* Photo */}
          <div className="relative bg-[#EBF0F4]">
            {safePhoto ? (
              <button
                type="button"
                onClick={() => onZoomPhoto(safePhoto, item.title)}
                className="relative block w-full aspect-[16/10] sm:aspect-[16/9] overflow-hidden cursor-zoom-in group"
                aria-label="Zoom item photo"
              >
                <ItemPhoto
                  src={item.photo}
                  alt={item.title}
                  category={item.category}
                  type={item.type}
                  className="w-full h-full"
                  iconSize={44}
                />
                <span className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#1C2A36]/75 text-white text-xs font-medium backdrop-blur-sm opacity-95 group-hover:opacity-100">
                  <ZoomIn className="w-3.5 h-3.5" />
                  <span>Tap to zoom</span>
                </span>
              </button>
            ) : (
              <ItemPhoto
                src=""
                alt={item.title}
                category={item.category}
                type={item.type}
                className="w-full aspect-[16/8]"
                iconSize={44}
              />
            )}
          </div>

          <div className="p-5 sm:p-6 space-y-6">
            {/* Title & Meta */}
            <div>
              <h2
                id="item-details-title"
                className="text-xl sm:text-2xl font-bold text-[#1C2A36] tracking-tight leading-snug"
              >
                {item.title}
              </h2>

              <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-sm text-[#4E6273]">
                <div className="flex items-center gap-2">
                  <Tag className="w-4 h-4 text-[#64748B] shrink-0" />
                  <span>{item.category}</span>
                </div>
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-[#64748B] shrink-0" />
                  <span>{item.location}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-[#64748B] shrink-0" />
                  <span>{formatDisplayDate(item.date)}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-[#64748B] shrink-0" />
                  <span>Posted {formatTimeAgo(item.createdAt)}</span>
                </div>
              </div>

              <p className="mt-4 text-sm sm:text-[15px] text-[#1C2A36] leading-relaxed whitespace-pre-wrap break-words">
                {item.description}
              </p>
            </div>

            {/* Found Item Custody Details */}
            {!isLost && (
              <div className="rounded-2xl bg-[#FDF1ED] p-4 space-y-1.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#B84F36]">
                  <Building2 className="w-4 h-4 shrink-0" />
                  <span>Where is this item now?</span>
                </div>
                {item.holding === 'submitted' ? (
                  <div className="text-sm text-[#1C2A36] leading-relaxed">
                    <p>
                      <span className="font-medium">Submitted at:</span> {item.place || 'Not specified'}
                    </p>
                    <p>
                      <span className="font-medium">Department:</span> {item.department || 'Not specified'}
                    </p>
                  </div>
                ) : (
                  <p className="text-sm font-medium text-[#1C2A36]">With finder</p>
                )}
              </div>
            )}

            {/* Poster Info */}
            <div className="rounded-2xl bg-[#F6F8FA] p-4">
              <h3 className="text-xs font-semibold text-[#4E6273] mb-2.5">Posted by</h3>
              <div className="space-y-2 text-sm text-[#1C2A36]">
                <div className="flex items-center gap-2.5">
                  <User className="w-4 h-4 text-[#64748B] shrink-0" />
                  <span className="font-medium break-words">{item.name}</span>
                </div>
                {item.email && (
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Mail className="w-4 h-4 text-[#64748B] shrink-0" />
                    <span className="truncate">{item.email}</span>
                  </div>
                )}
                {item.phone && (
                  <div className="flex items-center gap-2.5">
                    <Phone className="w-4 h-4 text-[#64748B] shrink-0" />
                    <a
                      href={`tel:${item.phone.replace(/[^\d+]/g, '')}`}
                      className="font-medium text-[#3B5F7A] hover:underline tabular-nums"
                    >
                      {item.phone}
                    </a>
                  </div>
                )}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2.5">
              {mailtoHref && (
                <a
                  href={mailtoHref}
                  className="min-h-[44px] px-4 rounded-2xl bg-[#4C7594] hover:bg-[#3B5F7A] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
                >
                  <Mail className="w-4 h-4 shrink-0" />
                  <span>Email</span>
                </a>
              )}

              <button
                type="button"
                onClick={() =>
                  setActiveAction((prev) => (prev === 'notify' ? 'none' : 'notify'))
                }
                className={`min-h-[44px] px-4 rounded-2xl text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${
                  activeAction === 'notify'
                    ? 'bg-[#D66A4F] text-white'
                    : 'bg-[#FDF1ED] hover:bg-[#F7E0D7] text-[#B84F36]'
                }`}
              >
                <Bell className="w-4 h-4 shrink-0" />
                <span>Notify</span>
              </button>

              <button
                type="button"
                onClick={() => onShare(item)}
                className="min-h-[44px] px-4 rounded-2xl bg-[#ECF2F6] hover:bg-[#DCE7EF] text-[#2C4A61] text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Share2 className="w-4 h-4 shrink-0" />
                <span>Share</span>
              </button>

              {!isReturned && (
                <button
                  type="button"
                  onClick={() =>
                    setActiveAction((prev) => (prev === 'resolve' ? 'none' : 'resolve'))
                  }
                  className={`min-h-[44px] px-4 rounded-2xl text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${
                    activeAction === 'resolve'
                      ? 'bg-[#2A8562] text-white'
                      : 'bg-[#EAF5F0] hover:bg-[#D5ECE1] text-[#1E6A4D]'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>Mark returned</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setConfirmReportOpen(true)}
                className="min-h-[44px] px-4 rounded-2xl bg-white hover:bg-[#FDECEC] text-[#A9261C] border border-[#1C2A36]/12 text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap col-span-2 sm:col-span-1"
              >
                <Flag className="w-4 h-4 shrink-0" />
                <span>Report post</span>
              </button>
            </div>

            {/* Inline Notify Form */}
            {activeAction === 'notify' && (
              <form
                onSubmit={handleNotifySubmit}
                noValidate
                className="rounded-2xl bg-[#FDF1ED] p-4 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-[#1C2A36]">Send an email alert</h3>
                  <button
                    type="button"
                    onClick={() => setActiveAction('none')}
                    className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-xl text-[#4E6273] hover:bg-black/5 cursor-pointer"
                    aria-label="Close notify form"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <p className="text-xs text-[#4E6273]">
                  We’ll email the poster with your reply-to address so they can reach you directly.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    placeholder="Your name"
                    value={notifyName}
                    onChange={(e) => setNotifyName(e.target.value)}
                    disabled={notifyBusy}
                    className="min-h-[44px] px-3.5 rounded-xl bg-white text-sm text-[#1C2A36] border border-[#1C2A36]/12 focus:outline-none focus:ring-2 focus:ring-[#E07A5F]"
                  />
                  <input
                    type="email"
                    placeholder="Your email"
                    value={notifyEmail}
                    onChange={(e) => setNotifyEmail(e.target.value)}
                    disabled={notifyBusy}
                    className="min-h-[44px] px-3.5 rounded-xl bg-white text-sm text-[#1C2A36] border border-[#1C2A36]/12 focus:outline-none focus:ring-2 focus:ring-[#E07A5F]"
                  />
                </div>
                <textarea
                  rows={3}
                  placeholder="Share a quick detail (e.g., where you saw it or how to verify it’s yours)."
                  value={notifyText}
                  onChange={(e) => setNotifyText(e.target.value)}
                  disabled={notifyBusy}
                  maxLength={500}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white text-sm text-[#1C2A36] border border-[#1C2A36]/12 focus:outline-none focus:ring-2 focus:ring-[#E07A5F] resize-none"
                />

                {notifyError && (
                  <p role="alert" className="text-xs font-medium text-[#A9261C] flex items-center gap-1.5">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{notifyError}</span>
                  </p>
                )}

                <button
                  type="submit"
                  disabled={notifyBusy}
                  className="min-h-[44px] px-5 rounded-xl bg-[#D66A4F] hover:bg-[#C25A3F] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors disabled:opacity-60 cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  <span>{notifyBusy ? 'Sending…' : 'Send notification'}</span>
                </button>
              </form>
            )}

            {/* Inline Resolve PIN Form */}
            {activeAction === 'resolve' && !isReturned && (
              <form
                onSubmit={handleResolveSubmit}
                noValidate
                className="rounded-2xl bg-[#EAF5F0] p-4 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-[#1C2A36] flex items-center gap-1.5">
                    <KeyRound className="w-4 h-4 text-[#1E6A4D]" />
                    <span>Mark as returned</span>
                  </h3>
                  <button
                    type="button"
                    onClick={() => setActiveAction('none')}
                    className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-xl text-[#4E6273] hover:bg-black/5 cursor-pointer"
                    aria-label="Close PIN form"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <p className="text-xs text-[#4E6273]">
                  Enter the 4-digit PIN chosen when this post was created.
                </p>

                <div className="flex flex-col sm:flex-row gap-2.5">
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={4}
                    placeholder="4-digit PIN"
                    value={pin}
                    onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                    disabled={resolveBusy}
                    className="flex-1 min-h-[44px] px-3.5 rounded-xl bg-white text-sm text-[#1C2A36] tracking-[0.25em] border border-[#1C2A36]/12 focus:outline-none focus:ring-2 focus:ring-[#2A8562]"
                  />
                  <button
                    type="submit"
                    disabled={resolveBusy}
                    className="min-h-[44px] px-5 rounded-xl bg-[#2A8562] hover:bg-[#1E6A4D] text-white text-sm font-semibold transition-colors disabled:opacity-60 cursor-pointer whitespace-nowrap"
                  >
                    {resolveBusy ? 'Verifying…' : 'Confirm returned'}
                  </button>
                </div>

                {resolveError && (
                  <p role="alert" className="text-xs font-medium text-[#A9261C] flex items-center gap-1.5">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{resolveError}</span>
                  </p>
                )}
              </form>
            )}

            {/* Possible Matches */}
            {matches.length > 0 && (
              <div className="pt-4 border-t border-[#1C2A36]/8">
                <h3 className="text-sm font-semibold text-[#1C2A36] mb-3">
                  Possible matches
                </h3>
                <div className="space-y-2.5">
                  {matches.map(({ item: match, score }) => (
                    <button
                      key={match.id}
                      type="button"
                      onClick={() => onSelectMatch(match)}
                      className="w-full flex items-center gap-3 p-2.5 rounded-2xl bg-[#F6F8FA] hover:bg-[#ECF2F6] transition-colors text-left cursor-pointer"
                    >
                      <ItemPhoto
                        src={match.photo}
                        alt={match.title}
                        category={match.category}
                        type={match.type}
                        className="w-16 h-14 rounded-xl shrink-0"
                        iconSize={22}
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-[#1C2A36] truncate">
                          {match.title}
                        </p>
                        <p className="text-xs text-[#4E6273] truncate">
                          {match.type === 'lost' ? 'Lost' : 'Found'} · {match.location} · Score{' '}
                          <span className="tabular-nums font-medium">{score}</span>
                        </p>
                      </div>
                      <ArrowUpRight className="w-4 h-4 text-[#4C7594] shrink-0 mr-1" />
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Comments Section */}
            <div ref={commentSectionRef} className="pt-4 border-t border-[#1C2A36]/8">
              <h3 className="text-sm font-semibold text-[#1C2A36] flex items-center gap-2 mb-3">
                <MessageCircle className="w-4 h-4 text-[#4C7594]" />
                <span>Comments ({item.comments.length})</span>
              </h3>

              {item.comments.length === 0 ? (
                <p className="text-sm text-[#64748B] mb-4">
                  No comments yet. Share a tip or ask a question below.
                </p>
              ) : (
                <ul className="space-y-3 mb-4">
                  {item.comments.map((comment) => (
                    <li
                      key={comment.id}
                      className="rounded-2xl bg-[#F6F8FA] px-4 py-3 text-sm"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-[#1C2A36] break-words">
                          {comment.name}
                        </span>
                        <span className="text-xs text-[#64748B] shrink-0">
                          {formatTimeAgo(comment.createdAt)}
                        </span>
                      </div>
                      <p className="mt-1 text-[#334859] whitespace-pre-wrap break-words leading-relaxed">
                        {comment.text}
                      </p>
                    </li>
                  ))}
                </ul>
              )}

              <form onSubmit={handleCommentSubmit} noValidate className="space-y-2.5">
                <input
                  ref={commentInputRef}
                  type="text"
                  placeholder="Your name"
                  value={commentName}
                  onChange={(e) => setCommentName(e.target.value)}
                  disabled={commentBusy}
                  maxLength={80}
                  className="w-full min-h-[44px] px-3.5 rounded-2xl bg-[#F6F8FA] text-sm text-[#1C2A36] border border-[#1C2A36]/12 focus:outline-none focus:ring-2 focus:ring-[#4C7594] focus:bg-white"
                />
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    placeholder="Write a helpful comment…"
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    disabled={commentBusy}
                    maxLength={500}
                    className="flex-1 min-h-[44px] px-3.5 rounded-2xl bg-[#F6F8FA] text-sm text-[#1C2A36] border border-[#1C2A36]/12 focus:outline-none focus:ring-2 focus:ring-[#4C7594] focus:bg-white"
                  />
                  <button
                    type="submit"
                    disabled={commentBusy}
                    className="min-h-[44px] px-5 rounded-2xl bg-[#4C7594] hover:bg-[#3B5F7A] text-white text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors disabled:opacity-60 cursor-pointer whitespace-nowrap"
                  >
                    <Send className="w-4 h-4" />
                    <span>{commentBusy ? 'Posting…' : 'Post'}</span>
                  </button>
                </div>
                {commentError && (
                  <p role="alert" className="text-xs font-medium text-[#A9261C] flex items-center gap-1.5">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{commentError}</span>
                  </p>
                )}
              </form>
            </div>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={confirmReportOpen}
        title="Report this post?"
        description="This flags the post for admin review if it looks inaccurate, inappropriate, or spam."
        confirmLabel="Report post"
        tone="danger"
        busy={reportBusy}
        onConfirm={handleConfirmReport}
        onCancel={() => setConfirmReportOpen(false)}
      />
    </div>
  );
}
