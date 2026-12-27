import { useRef, useState } from 'react';
import { X } from 'lucide-react';
import type { CollectionRecord } from '../../types';
import { useModalBehavior } from '../../shared/hooks/useModalBehavior';
import { useDoubleClickLock } from '../../shared/hooks/useDoubleClickLock';

interface CollectionModalProps {
  mode: 'create' | 'edit';
  initialCollection?: CollectionRecord;
  onSave: (title: string, description: string) => void | Promise<void>;
  onClose: () => void;
}

export function CollectionModal({
  mode,
  initialCollection,
  onSave,
  onClose,
}: CollectionModalProps) {
  const dialogRef = useRef<HTMLElement>(null);
  const { isBusy, runLocked } = useDoubleClickLock();
  const [title, setTitle] = useState(initialCollection?.title ?? '');
  const [description, setDescription] = useState(initialCollection?.description ?? '');

  useModalBehavior({
    active: true,
    onClose: () => {
      if (!isBusy) onClose();
    },
    containerRef: dialogRef,
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle || isBusy) return;
    void runLocked(async () => {
      await onSave(trimmedTitle, description.trim());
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
        aria-labelledby="collection-modal-title"
        className="w-full max-w-md rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant shadow-xl overflow-hidden touch-auto"
      >
        <header className="flex items-start justify-between gap-4 p-5 border-b border-light-outline-variant dark:border-dark-outline-variant">
          <div>
            <h2 id="collection-modal-title" className="font-headline text-[18px] font-bold">
              {mode === 'create' ? 'New collection' : 'Edit collection'}
            </h2>
            <p className="text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Group your saved prompt cards with a title and description.
            </p>
          </div>
          <button
            type="button"
            disabled={isBusy}
            onClick={onClose}
            aria-label="Close collection dialog"
            className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] -m-2 rounded text-light-on-surface-variant hover:bg-light-surface-container-high"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </header>

        <form onSubmit={handleSubmit} className="p-5 flex flex-col gap-4 safe-bottom">
          <label className="flex flex-col gap-1">
            <span className="text-[12px] font-semibold">
              Title <span className="text-light-error dark:text-dark-error">*</span>
            </span>
            <input
              type="text"
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Launch Checklist"
              className="w-full min-h-[44px] px-3.5 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-[14px] focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-[12px] font-semibold">Description</span>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What prompts belong in this collection?"
              className="w-full p-3.5 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-[14px] leading-5 focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
            />
          </label>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              disabled={isBusy}
              onClick={onClose}
              className="min-h-[44px] px-4 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-[14px] font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!title.trim() || isBusy}
              className="min-h-[44px] px-4 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-[14px] font-semibold disabled:opacity-50"
            >
              {isBusy
                ? 'Saving...'
                : mode === 'create'
                  ? 'Create collection'
                  : 'Save changes'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
