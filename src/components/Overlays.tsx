import { useEffect } from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { ToastMessage } from '../types';
import { isSafeHttpUrl } from '../lib/utils';

export function ToastContainer({
  toasts,
  onDismiss,
}: {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}) {
  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-24 md:bottom-6 left-1/2 -translate-x-1/2 z-50 flex flex-col gap-2 w-[calc(100%-2rem)] max-w-sm pointer-events-none"
      aria-live="polite"
      aria-atomic="false"
    >
      {toasts.map((toast) => {
        const toneClasses =
          toast.tone === 'success'
            ? 'bg-[#1C2A36] text-white'
            : toast.tone === 'error'
              ? 'bg-[#B42318] text-white'
              : 'bg-[#2C455A] text-white';

        return (
          <div
            key={toast.id}
            role={toast.tone === 'error' ? 'alert' : 'status'}
            className={`animate-toast-in pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-2xl shadow-float text-sm font-medium ${toneClasses}`}
          >
            {toast.tone === 'success' ? (
              <CheckCircle2 className="w-5 h-5 text-[#6ED2A8] shrink-0" />
            ) : toast.tone === 'error' ? (
              <AlertCircle className="w-5 h-5 text-[#FECACA] shrink-0" />
            ) : (
              <Info className="w-5 h-5 text-[#BBD7EB] shrink-0" />
            )}
            <span className="flex-1 leading-snug">{toast.text}</span>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Dismiss notification"
              className="min-w-[32px] min-h-[32px] -mr-1.5 flex items-center justify-center rounded-xl hover:bg-white/15 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel?: string;
  tone?: 'danger' | 'primary';
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel = 'Cancel',
  tone = 'danger',
  busy = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busy) onCancel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, busy, onCancel]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-[#1C2A36]/50 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      onClick={() => !busy && onCancel()}
    >
      <div
        className="animate-modal-in glass-modal w-full max-w-sm rounded-3xl p-6 shadow-float"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 id="confirm-dialog-title" className="text-lg font-semibold text-[#1C2A36]">
          {title}
        </h3>
        <p className="mt-2 text-sm text-[#4E6273] leading-relaxed">{description}</p>
        <div className="mt-6 flex items-center justify-end gap-2.5">
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            className="min-h-[44px] px-4 rounded-2xl text-sm font-medium text-[#4E6273] bg-[#EDF2F6] hover:bg-[#E1E9EF] transition-colors disabled:opacity-50 cursor-pointer whitespace-nowrap"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onConfirm}
            className={`min-h-[44px] px-5 rounded-2xl text-sm font-semibold text-white transition-colors disabled:opacity-60 cursor-pointer whitespace-nowrap ${
              tone === 'danger'
                ? 'bg-[#C0392B] hover:bg-[#A93226]'
                : 'bg-[#4C7594] hover:bg-[#3B5F7A]'
            }`}
          >
            {busy ? 'Working…' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export function PhotoLightbox({
  src,
  alt,
  onClose,
}: {
  src: string | null;
  alt: string;
  onClose: () => void;
}) {
  const safeSrc = isSafeHttpUrl(src || '');

  useEffect(() => {
    if (!safeSrc) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [safeSrc, onClose]);

  if (!safeSrc) return null;

  return (
    <div
      className="fixed inset-0 z-[80] bg-[#101922]/90 backdrop-blur-md flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Zoomed photo preview"
      onClick={onClose}
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="Close photo preview"
        className="absolute top-4 right-4 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 transition-colors cursor-pointer"
      >
        <X className="w-6 h-6" />
      </button>
      <img
        src={safeSrc}
        alt={alt}
        referrerPolicy="no-referrer"
        onClick={(e) => e.stopPropagation()}
        className="max-w-full max-h-[85vh] rounded-2xl object-contain shadow-float"
      />
    </div>
  );
}

export function FeedSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5" aria-busy="true" aria-label="Loading items">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="bg-white rounded-3xl overflow-hidden shadow-card animate-pulse"
        >
          <div className="aspect-[4/3] bg-[#E6EDF3]" />
          <div className="p-4 space-y-3">
            <div className="h-5 w-3/4 bg-[#E6EDF3] rounded-lg" />
            <div className="h-4 w-1/2 bg-[#EEF3F7] rounded-lg" />
            <div className="pt-2 border-t border-[#1C2A36]/6 flex items-center justify-between gap-2">
              <div className="h-9 w-20 bg-[#EEF3F7] rounded-xl" />
              <div className="h-9 w-20 bg-[#EEF3F7] rounded-xl" />
              <div className="h-9 w-20 bg-[#EEF3F7] rounded-xl" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
