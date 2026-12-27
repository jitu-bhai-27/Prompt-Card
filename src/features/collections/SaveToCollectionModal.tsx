import { useRef, useState } from 'react';
import { FolderPlus, X } from 'lucide-react';
import type { CollectionRecord } from '../../types';
import { COPY } from '../../shared/copy';
import { useModalBehavior } from '../../shared/hooks/useModalBehavior';
import { useDoubleClickLock } from '../../shared/hooks/useDoubleClickLock';

interface SaveToCollectionModalProps {
  cardIds: string[];
  cardLabel?: string;
  collections: CollectionRecord[];
  onSaveSingle: (cardId: string, collectionIds: string[]) => void | Promise<void>;
  onSaveMultiple: (cardIds: string[], collectionIds: string[]) => void | Promise<void>;
  onRequestCreateCollection: () => void;
  onClose: () => void;
}

export function SaveToCollectionModal({
  cardIds,
  cardLabel,
  collections,
  onSaveSingle,
  onSaveMultiple,
  onRequestCreateCollection,
  onClose,
}: SaveToCollectionModalProps) {
  const dialogRef = useRef<HTMLElement>(null);
  const { isBusy, runLocked } = useDoubleClickLock();
  const isSingle = cardIds.length === 1;
  const singleId = cardIds[0];

  const [selectedIds, setSelectedIds] = useState<string[]>(() => {
    if (!isSingle) return [];
    return collections
      .filter((col) => col.cardIds.includes(singleId))
      .map((col) => col.id);
  });

  useModalBehavior({
    active: true,
    onClose: () => {
      if (!isBusy) onClose();
    },
    containerRef: dialogRef,
  });

  const toggle = (colId: string) => {
    setSelectedIds((prev) =>
      prev.includes(colId) ? prev.filter((id) => id !== colId) : [...prev, colId]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isBusy) return;
    void runLocked(async () => {
      if (isSingle) {
        await onSaveSingle(singleId, selectedIds);
      } else {
        await onSaveMultiple(cardIds, selectedIds);
      }
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-light-scrim/50 dark:bg-dark-scrim/60 flex items-center justify-center p-4 overscroll-contain touch-none"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !isBusy) onClose();
      }}
    >
      <section
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="save-col-title"
        className="w-full max-w-md rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant shadow-xl overflow-hidden touch-auto"
      >
        <header className="flex items-start justify-between gap-4 p-5 border-b border-light-outline-variant dark:border-dark-outline-variant">
          <div>
            <h2 id="save-col-title" className="font-headline text-[18px] font-bold">
              {COPY.addToCollection}
            </h2>
            <p className="text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isSingle && cardLabel
                ? `Choose one or more collections for "${cardLabel}".`
                : `Add ${cardIds.length} selected cards to collections.`}
            </p>
          </div>
          <button
            type="button"
            disabled={isBusy}
            onClick={onClose}
            aria-label="Close add to collection dialog"
            className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] -m-2 rounded text-light-on-surface-variant hover:bg-light-surface-container-high"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </header>

        <form onSubmit={handleSubmit} className="p-5 flex flex-col gap-4 safe-bottom">
          {collections.length === 0 ? (
            <div className="flex flex-col items-center gap-3 py-4 text-center">
              <p className="text-[14px] text-light-on-surface-variant">
                No collections created yet. Create one to start organizing cards.
              </p>
              <button
                type="button"
                onClick={onRequestCreateCollection}
                className="inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-[14px] font-semibold"
              >
                <FolderPlus className="w-4 h-4" aria-hidden="true" />
                Create collection
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-2 max-h-64 overflow-y-auto overscroll-contain">
              {collections.map((col) => {
                const checked = selectedIds.includes(col.id);
                return (
                  <label
                    key={col.id}
                    className={`flex items-start gap-3 p-3 rounded border cursor-pointer transition-colors ${
                      checked
                        ? 'border-light-primary dark:border-dark-primary bg-light-primary-container/30'
                        : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggle(col.id)}
                      className="mt-0.5 w-5 h-5 rounded-xs accent-[#3525CD] dark:accent-[#C3C0FF]"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[14px] font-semibold truncate">{col.title}</span>
                        <span className="font-mono text-[12px] text-light-on-surface-variant tabular-nums shrink-0">
                          {col.cardIds.length}
                        </span>
                      </div>
                      {col.description && (
                        <p className="text-[12px] text-light-on-surface-variant truncate mt-0.5">
                          {col.description}
                        </p>
                      )}
                    </div>
                  </label>
                );
              })}
            </div>
          )}

          {collections.length > 0 && (
            <div className="flex items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={onRequestCreateCollection}
                className="inline-flex items-center gap-1 min-h-[44px] text-[13px] font-semibold text-light-primary dark:text-dark-primary hover:underline"
              >
                <FolderPlus className="w-4 h-4" aria-hidden="true" />
                New collection
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={onClose}
                  className="min-h-[44px] px-4 rounded border border-light-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-[14px] font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isBusy || (!isSingle && selectedIds.length === 0)}
                  className="min-h-[44px] px-4 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-[14px] font-semibold disabled:opacity-50"
                >
                  {isBusy ? 'Saving...' : 'Save'}
                </button>
              </div>
            </div>
          )}
        </form>
      </section>
    </div>
  );
}
