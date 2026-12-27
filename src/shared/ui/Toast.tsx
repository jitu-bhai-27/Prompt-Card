import { X } from 'lucide-react';

interface ToastProps {
  message: string;
  actionLabel?: string;
  onAction?: () => void;
  onDismiss: () => void;
  hasSelectionBar?: boolean;
}

export function Toast({
  message,
  actionLabel,
  onAction,
  onDismiss,
  hasSelectionBar = false,
}: ToastProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed left-4 right-4 sm:left-auto sm:right-6 sm:w-auto sm:max-w-md z-[70] transition-all duration-150 ${
        hasSelectionBar
          ? 'bottom-[calc(80px+env(safe-area-inset-bottom,0px))]'
          : 'bottom-[calc(20px+env(safe-area-inset-bottom,0px))]'
      }`}
    >
      <div className="flex items-center justify-between gap-3 px-4 py-2.5 min-h-[48px] rounded-md shadow-xl bg-light-inverse-surface text-light-inverse-on-surface dark:bg-dark-inverse-surface dark:text-dark-inverse-on-surface">
        <span className="text-[14px] leading-5 font-medium">{message}</span>
        <div className="flex items-center gap-1 shrink-0">
          {actionLabel && onAction && (
            <button
              type="button"
              onClick={onAction}
              className="min-h-[36px] px-3 rounded text-[13px] font-semibold text-light-inverse-primary dark:text-dark-inverse-primary hover:bg-white/10 dark:hover:bg-black/10"
            >
              {actionLabel}
            </button>
          )}
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss notification"
            className="inline-flex items-center justify-center w-9 h-9 rounded opacity-80 hover:opacity-100 hover:bg-white/10 dark:hover:bg-black/10"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
