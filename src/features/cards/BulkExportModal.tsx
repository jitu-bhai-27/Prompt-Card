import { useMemo, useRef, useState } from 'react';
import { Copy, Download, X } from 'lucide-react';
import type {
  CategoryRecord,
  CollectionRecord,
  ExportScope,
  PromptCard,
  Side,
} from '../../types';
import { buildBackup } from '../../services/backupLogic';
import { useModalBehavior } from '../../shared/hooks/useModalBehavior';

interface BulkExportModalProps {
  categories: CategoryRecord[];
  cards: PromptCard[];
  collections: CollectionRecord[];
  selectedIds: string[];
  lastBackupAt: string | null;
  onCopyJson: (json: string) => void;
  onDownloadJson: (filename: string, json: string) => void;
  onClose: () => void;
}

type ScopeChoice = 'all' | 'side' | 'category' | 'subCategory' | 'selected';

export function BulkExportModal({
  categories,
  cards,
  collections,
  selectedIds,
  lastBackupAt,
  onCopyJson,
  onDownloadJson,
  onClose,
}: BulkExportModalProps) {
  const dialogRef = useRef<HTMLElement>(null);
  const [choice, setChoice] = useState<ScopeChoice>('all');
  const [chosenSide, setChosenSide] = useState<Side>('frontend');

  const firstCat = categories[0];
  const [chosenCatKey, setChosenCatKey] = useState(
    firstCat ? `${firstCat.side}::${firstCat.name}` : ''
  );

  const subOptions = useMemo(() => {
    const out: { key: string; side: Side; category: string; subCategory: string }[] = [];
    for (const c of categories) {
      for (const s of c.subCategories) {
        out.push({
          key: `${c.side}::${c.name}::${s}`,
          side: c.side,
          category: c.name,
          subCategory: s,
        });
      }
    }
    return out;
  }, [categories]);

  const [chosenSubKey, setChosenSubKey] = useState(subOptions[0]?.key ?? '');

  useModalBehavior({
    active: true,
    onClose,
    containerRef: dialogRef,
  });

  const scope: ExportScope = useMemo(() => {
    if (choice === 'side') return { kind: 'side', side: chosenSide };
    if (choice === 'category' && chosenCatKey) {
      const [side, ...rest] = chosenCatKey.split('::');
      return { kind: 'category', side: side as Side, category: rest.join('::') };
    }
    if (choice === 'subCategory' && chosenSubKey) {
      const [side, category, ...rest] = chosenSubKey.split('::');
      return {
        kind: 'subCategory',
        side: side as Side,
        category,
        subCategory: rest.join('::'),
      };
    }
    if (choice === 'selected') return { kind: 'selected' };
    return { kind: 'all' };
  }, [choice, chosenSide, chosenCatKey, chosenSubKey]);

  const backup = useMemo(
    () => buildBackup(categories, cards, collections, scope, selectedIds),
    [categories, cards, collections, scope, selectedIds]
  );

  const jsonString = useMemo(() => JSON.stringify(backup, null, 2), [backup]);

  const filename = useMemo(() => {
    if (scope.kind === 'all') return 'prompt-cards-backup.json';
    if (scope.kind === 'side') return `prompt-cards-${scope.side}.json`;
    if (scope.kind === 'category') {
      return `prompt-cards-${scope.category.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.json`;
    }
    if (scope.kind === 'subCategory') {
      return `prompt-cards-${scope.subCategory.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.json`;
    }
    return 'prompt-cards-selected.json';
  }, [scope]);

  return (
    <div
      className="fixed inset-0 z-50 bg-light-scrim/50 dark:bg-dark-scrim/60 flex items-center justify-center p-0 sm:p-4 overscroll-contain touch-none"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <section
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="export-modal-title"
        className="w-full h-full sm:h-auto sm:max-w-xl sm:max-h-[90vh] sm:rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container-low border-0 sm:border border-light-outline-variant dark:border-dark-outline-variant shadow-xl flex flex-col overflow-hidden touch-auto"
      >
        <header className="flex items-start justify-between gap-4 p-4 sm:p-6 border-b border-light-outline-variant dark:border-dark-outline-variant safe-top">
          <div>
            <h2
              id="export-modal-title"
              className="font-headline text-[20px] leading-7 font-bold"
            >
              Bulk export (backup)
            </h2>
            <p className="text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Last backup:{' '}
              <span className="font-mono">
                {lastBackupAt ? new Date(lastBackupAt).toLocaleDateString() : 'Never'}
              </span>
              . Full backup includes cards, categories, sub-categories, and collections.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] -m-2 rounded text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-high"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </header>

        <div className="p-4 sm:p-6 flex flex-col gap-4 overflow-y-auto overscroll-contain flex-1 min-h-0">
          <fieldset className="flex flex-col gap-2">
            <legend className="text-[12px] font-semibold mb-1">What to export</legend>

            <label
              className={`flex items-start gap-3 p-4 rounded cursor-pointer ${
                choice === 'all'
                  ? 'border-2 border-light-primary dark:border-dark-primary bg-light-primary-container/25'
                  : 'border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container'
              }`}
            >
              <input
                type="radio"
                name="export-scope"
                checked={choice === 'all'}
                onChange={() => setChoice('all')}
                className="mt-1 accent-[#3525CD] dark:accent-[#C3C0FF]"
              />
              <div className="flex flex-col gap-0.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[15px] font-semibold">Export all (full backup)</span>
                  <span className="font-mono text-[12px] text-light-primary dark:text-dark-primary tabular-nums">
                    {cards.length} cards &bull; {collections.length} collections
                  </span>
                </div>
                <span className="text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Includes every card, category, sub-category, card order, and collection.
                </span>
              </div>
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {(
                [
                  { id: 'side', label: 'A side (Frontend / Backend)', disabled: false },
                  { id: 'category', label: 'A category', disabled: categories.length === 0 },
                  { id: 'subCategory', label: 'A sub-category', disabled: subOptions.length === 0 },
                  {
                    id: 'selected',
                    label: `Selected cards only (${selectedIds.length})`,
                    disabled: selectedIds.length === 0,
                  },
                ] as { id: ScopeChoice; label: string; disabled: boolean }[]
              ).map((opt) => (
                <label
                  key={opt.id}
                  className={`flex items-center gap-2 min-h-[44px] px-3 py-2 rounded cursor-pointer ${
                    opt.disabled ? 'opacity-50' : ''
                  } ${
                    choice === opt.id
                      ? 'border-2 border-light-primary dark:border-dark-primary bg-light-primary-container/20'
                      : 'border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container'
                  }`}
                >
                  <input
                    type="radio"
                    name="export-scope"
                    disabled={opt.disabled}
                    checked={choice === opt.id}
                    onChange={() => setChoice(opt.id)}
                    className="accent-[#3525CD] dark:accent-[#C3C0FF]"
                  />
                  <span className="text-[14px]">{opt.label}</span>
                </label>
              ))}
            </div>
          </fieldset>

          {choice === 'side' && (
            <label className="flex flex-col gap-1">
              <span className="text-[12px] font-semibold">Choose side</span>
              <select
                value={chosenSide}
                onChange={(e) => setChosenSide(e.target.value as Side)}
                className="min-h-[44px] px-3 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-[14px]"
              >
                <option value="frontend">Frontend</option>
                <option value="backend">Backend</option>
              </select>
            </label>
          )}

          {choice === 'category' && categories.length > 0 && (
            <label className="flex flex-col gap-1">
              <span className="text-[12px] font-semibold">Choose category</span>
              <select
                value={chosenCatKey}
                onChange={(e) => setChosenCatKey(e.target.value)}
                className="min-h-[44px] px-3 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-[14px]"
              >
                {categories.map((c) => (
                  <option key={`${c.side}::${c.name}`} value={`${c.side}::${c.name}`}>
                    {c.side === 'frontend' ? 'Frontend' : 'Backend'} › {c.name}
                  </option>
                ))}
              </select>
            </label>
          )}

          {choice === 'subCategory' && subOptions.length > 0 && (
            <label className="flex flex-col gap-1">
              <span className="text-[12px] font-semibold">Choose sub-category</span>
              <select
                value={chosenSubKey}
                onChange={(e) => setChosenSubKey(e.target.value)}
                className="min-h-[44px] px-3 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-[14px]"
              >
                {subOptions.map((o) => (
                  <option key={o.key} value={o.key}>
                    {o.side === 'frontend' ? 'Frontend' : 'Backend'} › {o.category} ›{' '}
                    {o.subCategory}
                  </option>
                ))}
              </select>
            </label>
          )}

          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                JSON preview ({backup.cards.length} cards, {backup.collections?.length ?? 0}{' '}
                collections)
              </span>
              <span className="font-mono text-[12px] text-light-on-surface-variant tabular-nums">
                {filename}
              </span>
            </div>
            <pre className="p-3 rounded bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant/60 dark:border-dark-outline-variant/60 font-mono text-[12px] leading-4 overflow-x-auto max-h-48">
              {jsonString}
            </pre>
          </div>
        </div>

        <footer className="flex flex-wrap items-center justify-end gap-2 p-4 sm:p-6 border-t border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container safe-bottom">
          <button
            type="button"
            onClick={() => onCopyJson(jsonString)}
            className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-[14px] font-semibold"
          >
            <Copy className="w-[18px] h-[18px]" aria-hidden="true" />
            Copy JSON
          </button>
          <button
            type="button"
            onClick={() => onDownloadJson(filename, jsonString)}
            className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-[14px] font-semibold hover:opacity-90"
          >
            <Download className="w-[18px] h-[18px]" aria-hidden="true" />
            Download .json
          </button>
        </footer>
      </section>
    </div>
  );
}
