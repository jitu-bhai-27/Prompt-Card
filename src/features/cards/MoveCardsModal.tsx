import { useRef, useState } from 'react';
import { X } from 'lucide-react';
import type { CategoryRecord, Side } from '../../types';
import { useModalBehavior } from '../../shared/hooks/useModalBehavior';
import { useDoubleClickLock } from '../../shared/hooks/useDoubleClickLock';

interface MoveCardsModalProps {
  count: number;
  categories: CategoryRecord[];
  initialSide: Side;
  initialCategory?: string;
  initialSubCategory?: string;
  onMove: (side: Side, category: string, subCategory: string) => void | Promise<void>;
  onClose: () => void;
}

export function MoveCardsModal({
  count,
  categories,
  initialSide,
  initialCategory,
  initialSubCategory,
  onMove,
  onClose,
}: MoveCardsModalProps) {
  const dialogRef = useRef<HTMLElement>(null);
  const { isBusy, runLocked } = useDoubleClickLock();

  const [side, setSide] = useState<Side>(initialSide);
  const initialSideCats = categories
    .filter((c) => c.side === initialSide)
    .sort((a, b) => a.order - b.order);

  const initialCatName =
    initialCategory && initialSideCats.some((c) => c.name === initialCategory)
      ? initialCategory
      : initialSideCats[0]?.name ?? '';
  const initialCatObj = initialSideCats.find((c) => c.name === initialCatName);
  const initialSubValue =
    initialSubCategory && initialCatObj?.subCategories.includes(initialSubCategory)
      ? initialSubCategory
      : initialCatObj?.subCategories[0] ?? '';

  const [category, setCategory] = useState(initialCatName);
  const [subCategory, setSubCategory] = useState(initialSubValue);

  useModalBehavior({
    active: true,
    onClose: () => {
      if (!isBusy) onClose();
    },
    containerRef: dialogRef,
  });

  const sideCats = categories
    .filter((c) => c.side === side)
    .sort((a, b) => a.order - b.order);
  const currentCatObj = sideCats.find((c) => c.name === category);
  const availableSubs = currentCatObj?.subCategories ?? [];

  const handleSideChange = (nextSide: Side) => {
    setSide(nextSide);
    const nextCats = categories
      .filter((c) => c.side === nextSide)
      .sort((a, b) => a.order - b.order);
    const nextCat = nextCats[0];
    setCategory(nextCat?.name ?? '');
    setSubCategory(nextCat?.subCategories[0] ?? '');
  };

  const canMove =
    sideCats.length > 0 &&
    category.trim().length > 0 &&
    availableSubs.length > 0 &&
    subCategory.trim().length > 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canMove || isBusy) return;
    void runLocked(async () => {
      await onMove(side, category.trim(), subCategory.trim());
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
        aria-labelledby="move-modal-title"
        className="w-full max-w-md rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant shadow-xl overflow-hidden touch-auto"
      >
        <header className="flex items-start justify-between gap-4 p-5 border-b border-light-outline-variant dark:border-dark-outline-variant">
          <div>
            <h2
              id="move-modal-title"
              className="font-headline text-[18px] font-bold text-light-on-surface dark:text-dark-on-surface"
            >
              Move {count === 1 ? 'card' : `${count} cards`}
            </h2>
            <p className="text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Select a category and sub-category (both required).
            </p>
          </div>
          <button
            type="button"
            disabled={isBusy}
            onClick={onClose}
            aria-label="Close move dialog"
            className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] -m-2 rounded text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </header>

        <form onSubmit={handleSubmit} className="p-5 flex flex-col gap-4 safe-bottom">
          <fieldset className="flex flex-col gap-1">
            <legend className="text-[12px] font-semibold mb-1">Side</legend>
            <div className="grid grid-cols-2 gap-1.5">
              {(['frontend', 'backend'] as Side[]).map((s) => (
                <label
                  key={s}
                  className={`flex items-center justify-center min-h-[44px] rounded text-[13px] font-semibold cursor-pointer ${
                    side === s
                      ? 'border-2 border-light-primary dark:border-dark-primary bg-light-primary-container/40 dark:bg-dark-primary-container/40 text-light-on-primary-container dark:text-dark-on-primary-container'
                      : 'border border-light-outline-variant dark:border-dark-outline-variant'
                  }`}
                >
                  <input
                    type="radio"
                    name="move-side"
                    value={s}
                    checked={side === s}
                    onChange={() => handleSideChange(s)}
                    className="sr-only"
                  />
                  {s === 'frontend' ? 'Frontend' : 'Backend'}
                </label>
              ))}
            </div>
          </fieldset>

          <label className="flex flex-col gap-1">
            <span className="text-[12px] font-semibold">
              Category <span className="text-light-error dark:text-dark-error">*</span>
            </span>
            {sideCats.length === 0 ? (
              <p className="text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant p-3 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container">
                No {side} categories exist yet. Create one from Categories first.
              </p>
            ) : (
              <select
                id="move-category"
                value={category}
                onChange={(e) => {
                  const nextCatName = e.target.value;
                  setCategory(nextCatName);
                  const nextObj = sideCats.find((c) => c.name === nextCatName);
                  setSubCategory(nextObj?.subCategories[0] ?? '');
                }}
                className="w-full min-h-[44px] px-3 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-[14px]"
              >
                {sideCats.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            )}
          </label>

          {sideCats.length > 0 && (
            <label className="flex flex-col gap-1">
              <span className="text-[12px] font-semibold">
                Sub-category <span className="text-light-error dark:text-dark-error">*</span>
              </span>
              {availableSubs.length === 0 ? (
                <p className="text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant p-3 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container">
                  This category has no sub-categories yet. Add one from Categories first.
                </p>
              ) : (
                <select
                  id="move-subcategory"
                  value={subCategory}
                  onChange={(e) => setSubCategory(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-[14px]"
                >
                  {availableSubs.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              )}
            </label>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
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
              disabled={!canMove || isBusy}
              className="min-h-[44px] px-4 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-[14px] font-semibold disabled:opacity-50"
            >
              {isBusy
                ? 'Moving...'
                : `Move to ${side === 'frontend' ? 'Frontend' : 'Backend'}`}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
