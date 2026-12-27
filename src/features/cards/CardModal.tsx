import { useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';
import type { CardType, CategoryRecord, PromptCard, Side } from '../../types';
import { formatCardType } from './cardLogic';
import { useModalBehavior } from '../../shared/hooks/useModalBehavior';
import { useDoubleClickLock } from '../../shared/hooks/useDoubleClickLock';

interface CardModalProps {
  mode: 'add' | 'edit';
  initialCard?: PromptCard;
  categories: CategoryRecord[];
  defaultSide?: Side;
  onSave: (data: {
    id?: string;
    label: string;
    prompt: string;
    effect: string;
    side: Side;
    type: CardType;
    category: string;
    subCategory: string;
  }) => Promise<boolean> | boolean;
  onClose: () => void;
}

export function CardModal({
  mode,
  initialCard,
  categories,
  defaultSide = 'frontend',
  onSave,
  onClose,
}: CardModalProps) {
  const dialogRef = useRef<HTMLElement>(null);
  const { isBusy, runLocked } = useDoubleClickLock();

  const [label, setLabel] = useState(initialCard?.label ?? '');
  const [prompt, setPrompt] = useState(initialCard?.prompt ?? '');
  const [effect, setEffect] = useState(initialCard?.effect ?? '');
  const [side, setSide] = useState<Side>(initialCard?.side ?? defaultSide);
  const [type, setType] = useState<CardType>(initialCard?.type ?? 'default');
  const [saveError, setSaveError] = useState('');

  const initialSideCats = categories
    .filter((c) => c.side === (initialCard?.side ?? defaultSide))
    .sort((a, b) => a.order - b.order);

  const [creatingCat, setCreatingCat] = useState(
    !initialCard && initialSideCats.length === 0
  );
  const [category, setCategory] = useState(
    initialCard?.category ?? initialSideCats[0]?.name ?? ''
  );
  const [newCategory, setNewCategory] = useState('');

  const initialCatObj = initialSideCats.find(
    (c) => c.name === (initialCard?.category ?? initialSideCats[0]?.name)
  );
  const [creatingSub, setCreatingSub] = useState(false);
  const [subCategory, setSubCategory] = useState(
    initialCard?.subCategory && initialCard.subCategory.trim().length > 0
      ? initialCard.subCategory
      : initialCatObj?.subCategories[0] ?? ''
  );
  const [newSubCategory, setNewSubCategory] = useState('');
  const [submitted, setSubmitted] = useState(false);

  useModalBehavior({
    active: true,
    onClose: () => {
      if (!isBusy) onClose();
    },
    containerRef: dialogRef,
  });

  const sideCategories = categories
    .filter((c) => c.side === side)
    .sort((a, b) => a.order - b.order);

  const selectedCatObj = sideCategories.find((c) => c.name === category);
  const availableSubs = selectedCatObj?.subCategories ?? [];

  const handleSideChange = (nextSide: Side) => {
    setSide(nextSide);
    const nextCats = categories
      .filter((c) => c.side === nextSide)
      .sort((a, b) => a.order - b.order);
    if (nextCats.length === 0) {
      setCreatingCat(true);
      setCategory('');
      setSubCategory('');
    } else {
      setCreatingCat(false);
      setCategory(nextCats[0].name);
      setSubCategory(nextCats[0].subCategories[0] ?? '');
      setCreatingSub(false);
      setNewSubCategory('');
    }
  };

  const finalCategory = creatingCat ? newCategory.trim() : category.trim();
  const finalSubCategory =
    creatingCat || creatingSub ? newSubCategory.trim() : subCategory.trim();

  const missingFields: string[] = [];
  if (!label.trim()) missingFields.push('Label');
  if (!prompt.trim()) missingFields.push('AI Prompt');
  if (!finalCategory) missingFields.push('Category');
  if (!finalSubCategory) missingFields.push('Sub-category');
  const isValid = missingFields.length === 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    setSaveError('');
    if (!isValid || isBusy) return;

    void runLocked(async () => {
      try {
        const ok = await onSave({
          id: initialCard?.id,
          label: label.trim(),
          prompt: prompt.trim(),
          effect: effect.trim(),
          side,
          type,
          category: finalCategory,
          subCategory: finalSubCategory,
        });
        if (!ok) {
          setSaveError('Could not save this card. Your text is preserved—please retry.');
        }
      } catch (err) {
        setSaveError(
          err instanceof Error
            ? `${err.message} (your text is preserved)`
            : 'Save failed. Your text is preserved—please retry.'
        );
      }
    });
  };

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
        aria-labelledby="card-modal-title"
        className="w-full h-full sm:h-auto sm:max-w-xl sm:max-h-[90vh] sm:rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container-low border-0 sm:border border-light-outline-variant dark:border-dark-outline-variant shadow-xl flex flex-col overflow-hidden touch-auto"
      >
        <header className="flex items-start justify-between gap-4 p-4 sm:p-6 border-b border-light-outline-variant dark:border-dark-outline-variant safe-top">
          <div>
            <h2
              id="card-modal-title"
              className="font-headline text-[20px] leading-7 font-bold text-light-on-surface dark:text-dark-on-surface"
            >
              {mode === 'add' ? 'Add card' : 'Edit card'}
            </h2>
            <p className="text-[13px] leading-[18px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {mode === 'add'
                ? 'Create a new prompt card in your library.'
                : 'Update this prompt card.'}
            </p>
          </div>
          <button
            type="button"
            disabled={isBusy}
            onClick={onClose}
            aria-label="Close dialog"
            className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] -m-2 rounded text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high disabled:opacity-50"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </header>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto overscroll-contain flex flex-col min-h-0">
          <div className="p-4 sm:p-6 flex flex-col gap-4 flex-1">
            {saveError && (
              <div
                role="alert"
                className="flex items-start gap-2 p-3 rounded border border-light-error/50 bg-light-error-container/40 dark:bg-dark-error-container/40 text-light-on-error-container dark:text-dark-on-error-container text-[13px]"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{saveError}</span>
              </div>
            )}

            <label className="flex flex-col gap-1">
              <span className="text-[12px] font-semibold tracking-[0.02em]">
                Label <span className="text-light-error dark:text-dark-error">*</span>
              </span>
              <input
                type="text"
                autoFocus
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder="e.g. Skeleton Loaders"
                className="w-full min-h-[44px] px-4 py-2 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-[14px] focus:border-light-primary dark:focus:border-dark-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-[12px] font-semibold tracking-[0.02em]">
                AI Prompt <span className="text-light-error dark:text-dark-error">*</span>
              </span>
              <textarea
                rows={3}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="e.g. Add skeleton loaders while content loads"
                className="w-full p-3.5 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-[14px] leading-5 focus:border-light-primary dark:focus:border-dark-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
              />
              <span className="text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Only this text is included when combining selected prompts.
              </span>
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-[12px] font-semibold tracking-[0.02em]">Effect</span>
              <input
                type="text"
                value={effect}
                onChange={(e) => setEffect(e.target.value)}
                placeholder="e.g. Waiting feels shorter"
                className="w-full min-h-[44px] px-4 py-2 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-[14px] focus:border-light-primary dark:focus:border-dark-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
              />
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <fieldset className="flex flex-col gap-1">
                <legend className="text-[12px] font-semibold tracking-[0.02em] mb-1">
                  Side <span className="text-light-error dark:text-dark-error">*</span>
                </legend>
                <div className="grid grid-cols-2 gap-1.5">
                  {(['frontend', 'backend'] as Side[]).map((option) => {
                    const active = side === option;
                    return (
                      <label
                        key={option}
                        className={`flex items-center justify-center min-h-[44px] px-3 rounded text-[12px] font-semibold cursor-pointer ${
                          active
                            ? 'border-2 border-light-primary dark:border-dark-primary bg-light-primary-container/40 dark:bg-dark-primary-container/40 text-light-on-primary-container dark:text-dark-on-primary-container'
                            : 'border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container'
                        }`}
                      >
                        <input
                          type="radio"
                          name="card-side"
                          value={option}
                          checked={active}
                          onChange={() => handleSideChange(option)}
                          className="sr-only"
                        />
                        <span>{option === 'frontend' ? 'Frontend' : 'Backend'}</span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>

              <label className="flex flex-col gap-1">
                <span className="text-[12px] font-semibold tracking-[0.02em]">
                  Type <span className="text-light-error dark:text-dark-error">*</span>
                </span>
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value as CardType)}
                  className="w-full min-h-[44px] px-3 py-2 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-[14px]"
                >
                  <option value="default">{formatCardType('default')}</option>
                  <option value="on-demand">{formatCardType('on-demand')}</option>
                  <option value="optional">{formatCardType('optional')}</option>
                </select>
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="card-cat-input" className="text-[12px] font-semibold">
                    Category <span className="text-light-error dark:text-dark-error">*</span>
                  </label>
                  {sideCategories.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setCreatingCat((v) => !v);
                        if (!creatingCat) setNewCategory('');
                      }}
                      className="text-[12px] font-semibold text-light-primary dark:text-dark-primary hover:underline"
                    >
                      {creatingCat ? 'Pick existing' : '+ New category'}
                    </button>
                  )}
                </div>
                {creatingCat ? (
                  <input
                    id="card-cat-input"
                    type="text"
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                    placeholder="New category name"
                    className="w-full min-h-[44px] px-3 py-2 rounded border-2 border-light-primary dark:border-dark-primary bg-light-surface-container-lowest dark:bg-dark-surface-container text-[14px]"
                  />
                ) : (
                  <select
                    id="card-cat-input"
                    value={category}
                    onChange={(e) => {
                      const nextName = e.target.value;
                      setCategory(nextName);
                      const nextObj = sideCategories.find((c) => c.name === nextName);
                      setSubCategory(nextObj?.subCategories[0] ?? '');
                      setCreatingSub(false);
                    }}
                    className="w-full min-h-[44px] px-3 py-2 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-[14px]"
                  >
                    {sideCategories.map((c) => (
                      <option key={c.name} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div className="flex flex-col gap-1">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="card-subcat-input" className="text-[12px] font-semibold">
                    Sub-category <span className="text-light-error dark:text-dark-error">*</span>
                  </label>
                  {!creatingCat && availableSubs.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setCreatingSub((v) => !v);
                        setNewSubCategory('');
                      }}
                      className="text-[12px] font-semibold text-light-primary dark:text-dark-primary hover:underline"
                    >
                      {creatingSub ? 'Pick existing' : '+ New sub-category'}
                    </button>
                  )}
                </div>
                {creatingCat || creatingSub || availableSubs.length === 0 ? (
                  <input
                    id="card-subcat-input"
                    type="text"
                    value={creatingCat || creatingSub ? newSubCategory : subCategory}
                    onChange={(e) => {
                      if (creatingCat || creatingSub) setNewSubCategory(e.target.value);
                      else setSubCategory(e.target.value);
                    }}
                    placeholder="Sub-category name (required)"
                    className={`w-full min-h-[44px] px-3 py-2 rounded bg-light-surface-container-lowest dark:bg-dark-surface-container text-[14px] ${
                      creatingSub
                        ? 'border-2 border-light-primary dark:border-dark-primary'
                        : 'border border-light-outline-variant dark:border-dark-outline-variant'
                    }`}
                  />
                ) : (
                  <select
                    id="card-subcat-input"
                    value={subCategory}
                    onChange={(e) => setSubCategory(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-[14px]"
                  >
                    {availableSubs.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </div>

            {isValid ? (
              <div className="flex items-center gap-2 px-4 py-2.5 rounded bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant/60 dark:border-dark-outline-variant/60">
                <CheckCircle2 className="w-[18px] h-[18px] shrink-0 text-light-success dark:text-dark-success" aria-hidden="true" />
                <span className="text-[13px]">All required fields valid. Ready to save.</span>
              </div>
            ) : (
              <div
                className={`flex items-center gap-2 px-4 py-2.5 rounded border ${
                  submitted
                    ? 'bg-light-error-container/40 dark:bg-dark-error-container/40 border-light-error/50 text-light-on-error-container dark:text-dark-on-error-container'
                    : 'bg-light-surface-container-low dark:bg-dark-surface-container border-light-outline-variant/60 dark:border-dark-outline-variant/60 text-light-on-surface-variant dark:text-dark-on-surface-variant'
                }`}
              >
                <AlertCircle className="w-[18px] h-[18px] shrink-0" aria-hidden="true" />
                <span className="text-[13px]">Required: {missingFields.join(', ')}.</span>
              </div>
            )}
          </div>

          <footer className="flex items-center justify-end gap-2 p-4 sm:p-6 border-t border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container safe-bottom">
            <button
              type="button"
              disabled={isBusy}
              onClick={onClose}
              className="inline-flex items-center justify-center min-h-[44px] px-4 py-2 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-[14px] font-semibold disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isBusy}
              className="inline-flex items-center justify-center min-h-[44px] px-4 py-2 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-[14px] font-semibold hover:opacity-90 disabled:opacity-50"
            >
              {isBusy
                ? 'Saving...'
                : mode === 'add'
                  ? 'Save card'
                  : 'Save changes'}
            </button>
          </footer>
        </form>
      </section>
    </div>
  );
}
