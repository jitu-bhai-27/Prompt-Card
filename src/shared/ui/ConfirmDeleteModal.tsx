import { useRef, useState } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { useModalBehavior } from '../hooks/useModalBehavior';
import { useDoubleClickLock } from '../hooks/useDoubleClickLock';

interface ConfirmDeleteModalProps {
  title: string;
  message: React.ReactNode;
  note?: string;
  confirmLabel?: string;
  warningTitle?: string;
  warningMessage?: React.ReactNode;
  warningConfirmLabel?: string;
  onConfirm: () => void | Promise<void>;
  onCancel: () => void;
}

export function ConfirmDeleteModal({
  title,
  message,
  note,
  confirmLabel = 'Delete',
  warningTitle,
  warningMessage,
  warningConfirmLabel = 'Yes, delete everything',
  onConfirm,
  onCancel,
}: ConfirmDeleteModalProps) {
  const [step, setStep] = useState<'confirm' | 'warning'>('confirm');
  const dialogRef = useRef<HTMLElement>(null);
  const { isBusy, runLocked } = useDoubleClickLock();
  const hasWarningStep = Boolean(warningTitle && warningMessage);

  useModalBehavior({
    active: true,
    onClose: () => {
      if (!isBusy) onCancel();
    },
    containerRef: dialogRef,
  });

  const isWarning = step === 'warning';

  const handlePrimaryClick = () => {
    if (isBusy) return;
    if (hasWarningStep && step === 'confirm') {
      setStep('warning');
      return;
    }
    void runLocked(async () => {
      await onConfirm();
    });
  };

  return (
    <div
      className="fixed inset-0 z-[90] bg-light-scrim/55 dark:bg-dark-scrim/65 flex items-center justify-center p-4 overscroll-contain touch-none"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !isBusy) onCancel();
      }}
    >
      <section
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-delete-title"
        className="w-full max-w-md rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant shadow-xl overflow-hidden touch-auto"
      >
        <header className="flex items-start justify-between gap-4 p-5 border-b border-light-outline-variant dark:border-dark-outline-variant">
          <div className="flex items-center gap-2.5">
            <div
              className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
                isWarning
                  ? 'bg-light-error text-light-on-error dark:bg-dark-error dark:text-dark-on-error'
                  : 'bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container'
              }`}
            >
              <AlertTriangle className="w-5 h-5" aria-hidden="true" />
            </div>
            <h2
              id="confirm-delete-title"
              className="font-headline text-[18px] font-bold text-light-on-surface dark:text-dark-on-surface"
            >
              {isWarning ? warningTitle : title}
            </h2>
          </div>
          <button
            type="button"
            disabled={isBusy}
            onClick={onCancel}
            aria-label="Close delete confirmation"
            className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] -m-2 rounded text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high disabled:opacity-50"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </header>

        <div className="p-5 flex flex-col gap-2 max-h-[60vh] overflow-y-auto overscroll-contain">
          {isWarning ? (
            <div className="p-3 rounded bg-light-error-container/40 dark:bg-dark-error-container/40 border border-light-error/50 text-[14px] leading-5 text-light-on-error-container dark:text-dark-on-error-container">
              {warningMessage}
            </div>
          ) : (
            <>
              <p className="text-[14px] leading-5 text-light-on-surface dark:text-dark-on-surface">
                {message}
              </p>
              {note && (
                <p className="text-[13px] leading-[18px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {note}
                </p>
              )}
            </>
          )}
        </div>

        <footer className="flex items-center justify-end gap-2 px-5 py-4 border-t border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container safe-bottom">
          <button
            type="button"
            autoFocus
            disabled={isBusy}
            onClick={onCancel}
            className="min-h-[44px] px-4 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface text-[14px] font-semibold hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-highest disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={isBusy}
            onClick={handlePrimaryClick}
            className="min-h-[44px] px-4 rounded bg-light-error dark:bg-dark-error text-light-on-error dark:text-dark-on-error text-[14px] font-semibold hover:opacity-90 disabled:opacity-50"
          >
            {isBusy
              ? 'Working...'
              : isWarning
                ? warningConfirmLabel
                : confirmLabel}
          </button>
        </footer>
      </section>
    </div>
  );
}
