import { useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  EyeOff,
  FileUp,
  PackagePlus,
  RefreshCw,
  RotateCcw,
  WifiOff,
} from 'lucide-react';
import type { InstalledReleaseRecord, PromptPackRelease } from '../../types';

interface UpdatesPageProps {
  releases: PromptPackRelease[];
  installedReleases: InstalledReleaseRecord[];
  dismissedIds: string[];
  loading: boolean;
  remoteStatus: 'ok' | 'offline' | 'skipped';
  statusMessage: string | null;
  lastCheckedAt: string | null;
  installingReleaseId: string | null;
  totalCards: number;
  onCheckForUpdates: () => void;
  onInstallRelease: (release: PromptPackRelease) => void;
  onDismissRelease: (releaseId: string) => void;
  onRestoreDismissed: () => void;
  onImportJsonFile: (file: File) => void;
  onGoToCards: () => void;
}

function formatDate(raw: string): string {
  if (!raw) return '';
  const ts = Date.parse(raw);
  if (!Number.isFinite(ts)) return raw;
  return new Date(ts).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function UpdatesPage({
  releases,
  installedReleases,
  dismissedIds,
  loading,
  remoteStatus,
  statusMessage,
  lastCheckedAt,
  installingReleaseId,
  totalCards,
  onCheckForUpdates,
  onInstallRelease,
  onDismissRelease,
  onRestoreDismissed,
  onImportJsonFile,
  onGoToCards,
}: UpdatesPageProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [showDismissed, setShowDismissed] = useState(false);

  const installedById = new Map(installedReleases.map((r) => [r.id, r]));
  const dismissedSet = new Set(dismissedIds);

  const visibleReleases = releases.filter(
    (r) => showDismissed || installedById.has(r.id) || !dismissedSet.has(r.id)
  );
  const hiddenCount = releases.filter(
    (r) => !installedById.has(r.id) && dismissedSet.has(r.id)
  ).length;
  const availableCount = releases.filter(
    (r) => !installedById.has(r.id) && !dismissedSet.has(r.id)
  ).length;

  return (
    <div className="flex flex-col gap-5 max-w-5xl">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-3 pb-4 border-b border-light-outline-variant/70 dark:border-dark-outline-variant/70">
        <div className="flex flex-col gap-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="font-headline text-[20px] sm:text-[22px] font-bold text-light-on-surface dark:text-dark-on-surface">
              New Releases
            </h2>
            {availableCount > 0 && (
              <span
                data-testid="available-releases-badge"
                className="inline-flex items-center px-2 py-0.5 rounded bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container text-[12px] font-semibold"
              >
                {availableCount} {availableCount === 1 ? 'pack' : 'packs'} available
              </span>
            )}
          </div>
          <p className="text-[14px] leading-5 text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Updates are always optional. Your saved cards, edits, and collections stay untouched — only new cards are added.
          </p>
          <p className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
            On this device:{' '}
            <span className="font-mono font-semibold text-light-on-surface dark:text-dark-on-surface">
              {totalCards} {totalCards === 1 ? 'card' : 'cards'}
            </span>
            {lastCheckedAt ? ` • Last checked ${formatDate(lastCheckedAt)}` : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onCheckForUpdates}
            disabled={loading}
            className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3.5 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-[13px] font-semibold text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high disabled:opacity-60"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
            {loading ? 'Checking...' : 'Check updates'}
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) {
                onImportJsonFile(file);
              }
              e.target.value = '';
            }}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3.5 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-[13px] font-semibold hover:opacity-90"
          >
            <FileUp className="w-4 h-4" aria-hidden="true" />
            Import JSON pack
          </button>
        </div>
      </div>

      {/* Offline / status notice */}
      {statusMessage && (
        <div
          role="status"
          className={`flex items-start gap-2.5 px-3.5 py-3 rounded-md border text-[13px] leading-5 ${
            remoteStatus === 'offline'
              ? 'bg-light-warning-container/60 dark:bg-dark-warning-container/40 border-light-warning/30 dark:border-dark-warning/30 text-light-on-warning-container dark:text-dark-warning'
              : 'bg-light-surface-container-low dark:bg-dark-surface-container border-light-outline-variant/70 dark:border-dark-outline-variant/70 text-light-on-surface-variant dark:text-dark-on-surface-variant'
          }`}
        >
          {remoteStatus === 'offline' ? (
            <WifiOff className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          ) : (
            <PackagePlus className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          )}
          <span>{statusMessage}</span>
        </div>
      )}

      {/* Release cards */}
      {visibleReleases.length === 0 ? (
        <div className="rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-6 text-center flex flex-col items-center gap-3">
          <PackagePlus className="w-8 h-8 text-light-on-surface-variant dark:text-dark-on-surface-variant" aria-hidden="true" />
          <p className="text-[15px] font-semibold text-light-on-surface dark:text-dark-on-surface">
            You are all caught up
          </p>
          <p className="text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-md">
            No pending prompt packs right now. You can also import a JSON release file offline anytime.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2 mt-1">
            {hiddenCount > 0 && (
              <button
                type="button"
                onClick={() => {
                  setShowDismissed(true);
                  onRestoreDismissed();
                }}
                className="inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded border border-light-outline-variant dark:border-dark-outline-variant text-[13px] font-semibold"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                Show {hiddenCount} skipped
              </button>
            )}
            <button
              type="button"
              onClick={onGoToCards}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-[13px] font-semibold"
            >
              Back to cards
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {visibleReleases.map((release) => {
            const installed = installedById.get(release.id);
            const isInstalling = installingReleaseId === release.id;

            return (
              <article
                key={release.id}
                className={`rounded-lg border p-4 flex flex-col justify-between gap-4 bg-light-surface-container-lowest dark:bg-dark-surface-container-low ${
                  installed
                    ? 'border-light-outline-variant/80 dark:border-dark-outline-variant/80'
                    : 'border-light-primary/40 dark:border-dark-primary/40'
                }`}
              >
                <div className="flex flex-col gap-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="font-headline text-[16px] font-bold text-light-on-surface dark:text-dark-on-surface leading-snug">
                        {release.title}
                      </h3>
                      <p className="text-[12px] font-mono text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
                        v{release.version}
                        {release.releasedAt ? ` • ${formatDate(release.releasedAt)}` : ''}
                        {release.cardCount > 0 ? ` • ${release.cardCount} cards` : ''}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold ${
                        installed
                          ? 'bg-light-success-container dark:bg-dark-success-container text-light-on-success-container dark:text-dark-on-success-container'
                          : 'bg-light-info-container dark:bg-dark-info-container text-light-on-info-container dark:text-dark-on-info-container'
                      }`}
                    >
                      {installed ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          Added
                        </>
                      ) : release.bundled ? (
                        'Built-in'
                      ) : (
                        'New'
                      )}
                    </span>
                  </div>

                  {release.notes && (
                    <p className="text-[13px] leading-5 text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {release.notes}
                    </p>
                  )}

                  {installed && (
                    <p className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Imported {formatDate(installed.importedAt)} • +{installed.addedCount} added
                      {installed.skippedCount > 0 ? `, ${installed.skippedCount} already existed` : ''}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-light-outline-variant/50 dark:border-dark-outline-variant/50">
                  {installed ? (
                    <button
                      type="button"
                      onClick={() => onInstallRelease(release)}
                      disabled={isInstalling}
                      className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3 rounded border border-light-outline-variant dark:border-dark-outline-variant text-[13px] font-semibold text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container disabled:opacity-60"
                    >
                      <RotateCcw className="w-4 h-4" aria-hidden="true" />
                      {isInstalling ? 'Checking...' : 'Add missing cards'}
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => onInstallRelease(release)}
                        disabled={isInstalling}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3.5 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-[13px] font-semibold whitespace-nowrap hover:opacity-90 disabled:opacity-60"
                      >
                        <Download className="w-4 h-4" aria-hidden="true" />
                        {isInstalling
                          ? 'Adding...'
                          : release.cardCount > 0
                            ? `Add pack (+${release.cardCount})`
                            : 'Add pack'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onDismissRelease(release.id)}
                        disabled={isInstalling}
                        aria-label={`Skip ${release.title}`}
                        className="inline-flex items-center justify-center gap-1 min-h-[44px] px-3 rounded border border-light-outline-variant dark:border-dark-outline-variant text-[13px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container"
                      >
                        <EyeOff className="w-4 h-4" aria-hidden="true" />
                        Skip
                      </button>
                    </>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {hiddenCount > 0 && !showDismissed && visibleReleases.length > 0 && (
        <div className="flex justify-start">
          <button
            type="button"
            onClick={() => {
              setShowDismissed(true);
              onRestoreDismissed();
            }}
            className="text-[13px] font-semibold text-light-primary dark:text-dark-primary hover:underline min-h-[36px]"
          >
            Show {hiddenCount} skipped {hiddenCount === 1 ? 'release' : 'releases'}
          </button>
        </div>
      )}

      {/* Installed history for manual JSON files */}
      {installedReleases.some((r) => r.source === 'file') && (
        <section className="flex flex-col gap-2 pt-3 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60">
          <h3 className="text-[12px] font-semibold uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Imported JSON files
          </h3>
          <div className="flex flex-col gap-2">
            {installedReleases
              .filter((r) => r.source === 'file')
              .map((rec) => (
                <div
                  key={`${rec.id}-${rec.importedAt}`}
                  className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 rounded-md border border-light-outline-variant/60 dark:border-dark-outline-variant/60 bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-[13px]"
                >
                  <span className="font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
                    {rec.title}
                  </span>
                  <span className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    +{rec.addedCount} added
                    {rec.skippedCount > 0 ? `, ${rec.skippedCount} skipped` : ''} •{' '}
                    {formatDate(rec.importedAt)}
                  </span>
                </div>
              ))}
          </div>
        </section>
      )}
    </div>
  );
}
