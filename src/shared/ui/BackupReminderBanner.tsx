import { Download, ShieldAlert, X } from 'lucide-react';
import { isBackupOverdue } from '../../services/backupLogic';

interface BackupReminderBannerProps {
  lastBackupAt: string | null;
  onExportNow: () => void;
  onDismiss: () => void;
}

export function BackupReminderBanner({
  lastBackupAt,
  onExportNow,
  onDismiss,
}: BackupReminderBannerProps) {
  if (!isBackupOverdue(lastBackupAt)) return null;

  const formattedDate = lastBackupAt
    ? new Date(lastBackupAt).toLocaleDateString()
    : 'Never backed up';

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-md border border-light-warning/40 dark:border-dark-warning/40 bg-light-warning-container/45 dark:bg-dark-warning-container/30 text-light-on-warning-container dark:text-dark-on-warning-container">
      <div className="flex items-start gap-2.5 min-w-0">
        <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
        <div className="text-[13px] leading-[18px]">
          <strong className="font-semibold">Weekly backup reminder:</strong>{' '}
          Last backup: <span className="font-semibold">{formattedDate}</span>. Export a JSON copy
          (including collections) to keep your library safe.
        </div>
      </div>
      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={onExportNow}
          className="inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded bg-light-surface-container-lowest dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface text-[13px] font-semibold hover:opacity-90"
        >
          <Download className="w-4 h-4" aria-hidden="true" />
          Back up now
        </button>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss backup reminder"
          className="inline-flex items-center justify-center min-w-[40px] min-h-[40px] rounded hover:bg-black/5 dark:hover:bg-white/10"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
