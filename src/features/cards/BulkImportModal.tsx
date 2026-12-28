import { useMemo, useRef, useState } from 'react';
import { AlertTriangle, Copy, Upload, X } from 'lucide-react';
import type {
  CategoryRecord,
  CollectionRecord,
  ImportMode,
  ImportPreviewRow,
  PromptCard,
} from '../../types';
import { parseImportInput } from '../../services/backupLogic';
import { SAMPLE_IMPORT_ARRAY_JSON } from '../../lib/seedData';
import { useModalBehavior } from '../../shared/hooks/useModalBehavior';
import { useDoubleClickLock } from '../../shared/hooks/useDoubleClickLock';

interface BulkImportModalProps {
  existingCards: PromptCard[];
  onCopySample: () => void;
  onImport: (
    rows: ImportPreviewRow[],
    categories: CategoryRecord[],
    collections: CollectionRecord[],
    mode: ImportMode
  ) => void | Promise<void>;
  onClose: () => void;
}

export function BulkImportModal({
  existingCards,
  onCopySample,
  onImport,
  onClose,
}: BulkImportModalProps) {
  const dialogRef = useRef<HTMLElement>(null);
  const { isBusy, runLocked } = useDoubleClickLock();
  const [rawJson, setRawJson] = useState('');
  const [mode, setMode] = useState<ImportMode>('merge-skip');
  const [confirmReplace, setConfirmReplace] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useModalBehavior({
    active: true,
    onClose: () => {
      if (!isBusy) onClose();
    },
    containerRef: dialogRef,
  });

  const parsed = useMemo(
    () => parseImportInput(rawJson, existingCards),
    [rawJson, existingCards]
  );

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setRawJson(reader.result);
        setConfirmReplace(false);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const actionableCount = useMemo(() => {
    if (mode === 'merge-skip') return parsed.counts.valid;
    return parsed.counts.valid + parsed.counts.duplicate;
  }, [mode, parsed.counts]);

  const handleConfirmClick = () => {
    if (isBusy) return;
    if (
      actionableCount === 0 &&
      !(mode === 'replace' && rawJson.trim() && !parsed.parseError)
    ) {
      return;
    }
    if (mode === 'replace' && !confirmReplace) {
      setConfirmReplace(true);
      return;
    }
    void runLocked(async () => {
      await onImport(parsed.rows, parsed.categories, parsed.collections, mode);
    });
  };

  const buttonLabel = useMemo(() => {
    if (isBusy) return 'Importing...';
    if (mode === 'replace') {
      if (confirmReplace) return `Confirm replace all (${actionableCount} cards)`;
      return `Replace all with ${actionableCount} ${actionableCount === 1 ? 'card' : 'cards'}`;
    }
    if (mode === 'merge-update') {
      return `Import & update ${actionableCount} ${actionableCount === 1 ? 'card' : 'cards'}`;
    }
    return `Import ${actionableCount} valid ${actionableCount === 1 ? 'card' : 'cards'}`;
  }, [isBusy, mode, confirmReplace, actionableCount]);

  return (
    <div
      className="fixed inset-0 z-50 bg-light-scrim/50 dark:bg-dark-scrim/60 flex items-center justify-center p-0 sm:p-4 overscroll-contain touch-none"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !isBusy) onClose();
      }}
    >
      <section
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="import-modal-title"
        className="w-full h-full sm:h-auto sm:max-w-4xl sm:max-h-[90vh] sm:rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container-low border-0 sm:border border-light-outline-variant dark:border-dark-outline-variant shadow-xl flex flex-col overflow-hidden touch-auto"
      >
        <header className="flex items-start justify-between gap-4 p-4 sm:p-6 border-b border-light-outline-variant dark:border-dark-outline-variant safe-top">
          <div>
            <h2
              id="import-modal-title"
              className="font-headline text-[20px] leading-7 font-bold"
            >
              Bulk import
            </h2>
            <p className="text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Paste JSON backup (including collections) or a plain array of cards, or upload a .json file.
            </p>
          </div>
          <button
            type="button"
            disabled={isBusy}
            onClick={onClose}
            aria-label="Close dialog"
            className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] -m-2 rounded text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-high"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </header>

        <div className="p-4 sm:p-6 flex flex-col gap-4 overflow-y-auto overscroll-contain flex-1 min-h-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-[14px] font-semibold"
              >
                <Upload className="w-[18px] h-[18px]" aria-hidden="true" />
                Upload .json
              </button>
              <button
                type="button"
                onClick={onCopySample}
                className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 rounded bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container text-[14px] font-semibold"
              >
                <Copy className="w-[18px] h-[18px]" aria-hidden="true" />
                Copy sample format
              </button>
            </div>

            {rawJson.trim() && !parsed.parseError && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center px-2 py-0.5 rounded-sm bg-light-success-container dark:bg-dark-success-container text-light-on-success-container dark:text-dark-on-success-container text-[12px] font-semibold">
                  {parsed.counts.valid} Valid
                </span>
                <span className="inline-flex items-center px-2 py-0.5 rounded-sm bg-light-warning-container dark:bg-dark-warning-container text-light-on-warning-container dark:text-dark-on-warning-container text-[12px] font-semibold">
                  {parsed.counts.duplicate} Duplicate
                </span>
                <span className="inline-flex items-center px-2 py-0.5 rounded-sm bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container text-[12px] font-semibold">
                  {parsed.counts.invalid} Invalid
                </span>
                {parsed.collections.length > 0 && (
                  <span className="inline-flex items-center px-2 py-0.5 rounded-sm bg-light-info-container dark:bg-dark-info-container text-light-on-info-container dark:text-dark-on-info-container text-[12px] font-semibold">
                    {parsed.collections.length} Collections
                  </span>
                )}
              </div>
            )}
          </div>

          <label className="flex flex-col gap-1">
            <span className="text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Paste JSON (backup object with version 1, or plain array of cards)
            </span>
            <textarea
              rows={11}
              value={rawJson}
              onChange={(e) => {
                setRawJson(e.target.value);
                setConfirmReplace(false);
              }}
              placeholder={SAMPLE_IMPORT_ARRAY_JSON}
              className="w-full p-3 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container font-mono text-[12px] leading-5 focus:border-light-primary dark:focus:border-dark-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
            />
          </label>

          {parsed.parseError && (
            <div className="flex items-start gap-2 p-3 rounded bg-light-error-container/40 dark:bg-dark-error-container/40 border border-light-error/50 text-light-on-error-container dark:text-dark-on-error-container text-[13px]">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{parsed.parseError}</span>
            </div>
          )}

          {parsed.rows.length > 0 && (
            <div className="rounded border border-light-outline-variant dark:border-dark-outline-variant overflow-x-auto max-h-64 overflow-y-auto overscroll-contain">
              <table className="w-full text-left border-collapse min-w-[600px]">
                <thead className="sticky top-0 bg-light-surface-container-low dark:bg-dark-surface-container border-b border-light-outline-variant dark:border-dark-outline-variant">
                  <tr>
                    <th className="py-2 px-3 text-[12px] font-semibold">Status</th>
                    <th className="py-2 px-3 text-[12px] font-semibold">Label</th>
                    <th className="py-2 px-3 text-[12px] font-semibold">AI Prompt</th>
                    <th className="py-2 px-3 text-[12px] font-semibold">Side &bull; Type</th>
                    <th className="py-2 px-3 text-[12px] font-semibold">Category</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline-variant/60 dark:divide-dark-outline-variant/60">
                  {parsed.rows.slice(0, 150).map((row) => (
                    <tr
                      key={row.index}
                      className={
                        row.status === 'duplicate'
                          ? 'bg-light-warning-container/20'
                          : row.status === 'invalid'
                            ? 'bg-light-error-container/20'
                            : ''
                      }
                    >
                      <td className="py-2 px-3 align-top text-[12px] font-semibold capitalize">
                        {row.status}
                      </td>
                      <td className="py-2 px-3 align-top text-[14px] font-semibold">
                        {row.rawLabel || <span className="italic opacity-60">Empty</span>}
                      </td>
                      <td className="py-2 px-3 align-top text-[13px]">
                        {row.status === 'invalid' ? (
                          <span className="text-light-error dark:text-dark-error">
                            {row.error}
                          </span>
                        ) : (
                          row.rawPrompt
                        )}
                      </td>
                      <td className="py-2 px-3 align-top text-[12px] whitespace-nowrap">
                        {row.rawSide || '—'} &bull; {row.rawType || 'default'}
                      </td>
                      <td className="py-2 px-3 align-top text-[13px] whitespace-nowrap">
                        {row.rawCategory
                          ? row.rawSubCategory
                            ? `${row.rawCategory} › ${row.rawSubCategory}`
                            : row.rawCategory
                          : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {parsed.rows.length > 150 && (
                <p className="px-3 py-2 text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Showing first 150 of {parsed.rows.length} rows in preview; all valid rows will be imported.
                </p>
              )}
            </div>
          )}

          <fieldset className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2 sm:gap-5 pt-1">
            <legend className="text-[12px] font-semibold mb-1">Import mode:</legend>
            <label className="inline-flex items-center gap-2 min-h-[40px] cursor-pointer">
              <input
                type="radio"
                name="import-mode"
                checked={mode === 'merge-skip'}
                onChange={() => {
                  setMode('merge-skip');
                  setConfirmReplace(false);
                }}
                className="accent-[#3525CD] dark:accent-[#C3C0FF]"
              />
              <span className="text-[14px]">Merge (skip duplicates)</span>
            </label>
            <label className="inline-flex items-center gap-2 min-h-[40px] cursor-pointer">
              <input
                type="radio"
                name="import-mode"
                checked={mode === 'merge-update'}
                onChange={() => {
                  setMode('merge-update');
                  setConfirmReplace(false);
                }}
                className="accent-[#3525CD] dark:accent-[#C3C0FF]"
              />
              <span className="text-[14px]">Merge (update duplicates)</span>
            </label>
            <label className="inline-flex items-center gap-2 min-h-[40px] cursor-pointer">
              <input
                type="radio"
                name="import-mode"
                checked={mode === 'replace'}
                onChange={() => {
                  setMode('replace');
                  setConfirmReplace(false);
                }}
                className="accent-[#BA1A1A]"
              />
              <span className="text-[14px] text-light-error dark:text-dark-error">
                Replace all (requires confirmation)
              </span>
            </label>
          </fieldset>

          {confirmReplace && mode === 'replace' && (
            <div className="flex items-start gap-2 p-3 rounded bg-light-error-container/40 dark:bg-dark-error-container/40 border border-light-error/50 text-light-on-error-container dark:text-dark-on-error-container text-[13px]">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                This will replace your existing library ({existingCards.length} cards) with{' '}
                {actionableCount} imported cards and {parsed.collections.length} collections.
                Click again to confirm.
              </span>
            </div>
          )}
        </div>

        <footer className="flex items-center justify-end gap-2 p-4 sm:p-6 border-t border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container safe-bottom">
          <button
            type="button"
            disabled={isBusy}
            onClick={onClose}
            className="inline-flex items-center justify-center min-h-[44px] px-4 py-2 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-[14px] font-semibold"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={
              isBusy ||
              Boolean(parsed.parseError) ||
              !rawJson.trim() ||
              (actionableCount === 0 && mode !== 'replace')
            }
            onClick={handleConfirmClick}
            className={`inline-flex items-center justify-center min-h-[44px] px-4 py-2 rounded text-[14px] font-semibold hover:opacity-90 disabled:opacity-50 ${
              mode === 'replace'
                ? 'bg-light-error dark:bg-dark-error text-light-on-error dark:text-dark-on-error'
                : 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
            }`}
          >
            {buttonLabel}
          </button>
        </footer>
      </section>
    </div>
  );
}
