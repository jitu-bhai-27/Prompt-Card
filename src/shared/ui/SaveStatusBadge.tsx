import { AlertCircle, Check, Loader2 } from 'lucide-react';
import type { SaveStatus } from '../../types';

interface SaveStatusBadgeProps {
  status: SaveStatus;
  errorMessage?: string | null;
  onRetry?: () => void;
}

export function SaveStatusBadge({ status, errorMessage, onRetry }: SaveStatusBadgeProps) {
  if (status === 'idle') return null;

  if (status === 'saving') {
    return (
      <span
        role="status"
        className="inline-flex items-center gap-1 whitespace-nowrap text-[11px] sm:text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant"
      >
        <Loader2 className="w-3 h-3 sm:w-3.5 sm:h-3.5 animate-spin shrink-0" aria-hidden="true" />
        Saving...
      </span>
    );
  }

  if (status === 'saved') {
    return (
      <span
        role="status"
        className="inline-flex items-center gap-1 whitespace-nowrap text-[11px] sm:text-[12px] font-semibold text-light-success dark:text-dark-success"
      >
        <Check className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" aria-hidden="true" />
        Saved
      </span>
    );
  }

  return (
    <span
      role="alert"
      className="inline-flex items-center gap-1 whitespace-nowrap text-[11px] sm:text-[12px] font-semibold text-light-error dark:text-dark-error"
      title={errorMessage ?? 'Save failed'}
    >
      <AlertCircle className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" aria-hidden="true" />
      <span>Save failed</span>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="underline hover:opacity-80 min-h-[24px] px-0.5"
        >
          Retry
        </button>
      )}
    </span>
  );
}
