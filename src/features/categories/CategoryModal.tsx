import { useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import type { CategoryRecord, PromptCard, Side } from '../../types';
import { getCategoryCardCount } from './categoryLogic';
import { ConfirmDeleteModal } from '../../shared/ui/ConfirmDeleteModal';
import { useModalBehavior } from '../../shared/hooks/useModalBehavior';

interface CategoryModalProps {
  categories: CategoryRecord[];
  cards: PromptCard[];
  initialSide?: Side;
  initialCategory?: string;
  onAddCategory: (side: Side, name: string, subCategory: string) => void | Promise<void>;
  onRenameCategory: (side: Side, oldName: string, newName: string) => void | Promise<void>;
  onDeleteCategory: (side: Side, name: string) => void | Promise<void>;
  onReorderCategory: (side: Side, draggedName: string, targetName: string) => void | Promise<void>;
  onAddSubCategory: (side: Side, category: string, subName: string) => void | Promise<void>;
  onRenameSubCategory: (
    side: Side,
    category: string,
    oldSub: string,
    newSub: string
  ) => void | Promise<void>;
  onDeleteSubCategory: (side: Side, category: string, subName: string) => void | Promise<void>;
  onClose: () => void;
}

type DeleteTarget =
  | { kind: 'category'; name: string; subCount: number; cardCount: number }
  | { kind: 'sub'; category: string; sub: string; cardCount: number };

export function CategoryModal({
  categories,
  cards,
  initialSide = 'frontend',
  initialCategory,
  onAddCategory,
  onRenameCategory,
  onDeleteCategory,
  onReorderCategory,
  onAddSubCategory,
  onRenameSubCategory,
  onDeleteSubCategory,
  onClose,
}: CategoryModalProps) {
  const dialogRef = useRef<HTMLElement>(null);
  const [activeSide, setActiveSide] = useState<Side>(initialSide);
  const [newCatName, setNewCatName] = useState('');
  const [newCatSub, setNewCatSub] = useState('');
  const [createError, setCreateError] = useState('');
  const [editingCat, setEditingCat] = useState<string | null>(initialCategory ?? null);
  const [editCatValue, setEditCatValue] = useState(initialCategory ?? '');
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null);

  const [newSubInputs, setNewSubInputs] = useState<Record<string, string>>({});
  const [editingSub, setEditingSub] = useState<{ cat: string; sub: string } | null>(null);
  const [editSubValue, setEditSubValue] = useState('');

  useModalBehavior({
    active: true,
    onClose: () => {
      if (!deleteTarget) onClose();
    },
    containerRef: dialogRef,
  });

  const sideCats = categories
    .filter((c) => c.side === activeSide)
    .sort((a, b) => a.order - b.order);

  const handleCreateCategory = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = newCatName.trim();
    const trimmedSub = newCatSub.trim();
    if (!trimmedName || !trimmedSub) {
      setCreateError('Both category name and initial sub-category are required.');
      return;
    }
    setCreateError('');
    void onAddCategory(activeSide, trimmedName, trimmedSub);
    setNewCatName('');
    setNewCatSub('');
  };

  return (
    <>
      <div
        className="fixed inset-0 z-50 bg-light-scrim/50 dark:bg-dark-scrim/60 flex items-center justify-center p-0 sm:p-4 overscroll-contain touch-none"
        onMouseDown={(e) => {
          if (e.target === e.currentTarget && !deleteTarget) onClose();
        }}
      >
        <section
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby="cat-modal-title"
          className="w-full h-full sm:h-auto sm:max-w-2xl sm:max-h-[90vh] sm:rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container-low border-0 sm:border border-light-outline-variant dark:border-dark-outline-variant shadow-xl flex flex-col overflow-hidden touch-auto"
        >
          <header className="flex items-start justify-between gap-4 p-4 sm:p-6 border-b border-light-outline-variant dark:border-dark-outline-variant safe-top">
            <div>
              <h2 id="cat-modal-title" className="font-headline text-[20px] leading-7 font-bold">
                Manage categories
              </h2>
              <p className="text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Every category requires at least one sub-category.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close manage categories dialog"
              className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] -m-2 rounded text-light-on-surface-variant hover:bg-light-surface-container-high"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </header>

          <div className="p-4 sm:p-6 flex flex-col gap-4 overflow-y-auto overscroll-contain flex-1 min-h-0">
            <div className="flex items-center gap-2">
              {(['frontend', 'backend'] as Side[]).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => {
                    setActiveSide(s);
                    setEditingCat(null);
                    setDeleteTarget(null);
                    setCreateError('');
                  }}
                  className={`min-h-[44px] px-4 rounded text-[14px] font-semibold ${
                    activeSide === s
                      ? 'bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container'
                      : 'text-light-on-surface-variant hover:bg-light-surface-container-low'
                  }`}
                >
                  {s === 'frontend' ? 'Frontend' : 'Backend'}
                </button>
              ))}
            </div>

            <form
              onSubmit={handleCreateCategory}
              className="flex flex-col gap-2 p-3 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container"
            >
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={newCatName}
                  onChange={(e) => {
                    setNewCatName(e.target.value);
                    if (createError) setCreateError('');
                  }}
                  placeholder={`New ${activeSide} category *`}
                  aria-label="New category name"
                  required
                  className="flex-1 min-h-[44px] px-3 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-[14px]"
                />
                <input
                  type="text"
                  value={newCatSub}
                  onChange={(e) => {
                    setNewCatSub(e.target.value);
                    if (createError) setCreateError('');
                  }}
                  placeholder="First sub-category *"
                  aria-label="Initial sub-category name"
                  required
                  className="flex-1 min-h-[44px] px-3 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-[14px]"
                />
                <button
                  type="submit"
                  disabled={!newCatName.trim() || !newCatSub.trim()}
                  className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-[14px] font-semibold disabled:opacity-50"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  Add
                </button>
              </div>
              {createError && (
                <p className="text-[12px] font-medium text-light-error dark:text-dark-error">
                  {createError}
                </p>
              )}
              <p className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Both a category name and a first sub-category are required.
              </p>
            </form>

            {sideCats.length === 0 ? (
              <p className="text-[14px] text-light-on-surface-variant py-6 text-center">
                No {activeSide} categories yet. Add one above.
              </p>
            ) : (
              <div className="flex flex-col gap-3">
                {sideCats.map((cat, idx) => {
                  const count = getCategoryCardCount(cards, activeSide, cat.name);
                  const isEditing = editingCat === cat.name;

                  return (
                    <div
                      key={cat.name}
                      className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container p-3 flex flex-col gap-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        {isEditing ? (
                          <form
                            className="flex items-center gap-2 flex-1 min-w-[200px]"
                            onSubmit={(e) => {
                              e.preventDefault();
                              if (editCatValue.trim()) {
                                void onRenameCategory(activeSide, cat.name, editCatValue.trim());
                              }
                              setEditingCat(null);
                            }}
                          >
                            <input
                              type="text"
                              autoFocus
                              value={editCatValue}
                              onChange={(e) => setEditCatValue(e.target.value)}
                              aria-label="Rename category"
                              className="flex-1 min-h-[44px] px-3 rounded border-2 border-light-primary bg-light-surface dark:bg-dark-surface text-[14px]"
                            />
                            <button
                              type="submit"
                              aria-label="Save category name"
                              className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary"
                            >
                              <Check className="w-4 h-4" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingCat(null)}
                              aria-label="Cancel rename"
                              className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded border border-light-outline-variant"
                            >
                              <X className="w-4 h-4" aria-hidden="true" />
                            </button>
                          </form>
                        ) : (
                          <div className="flex items-center gap-2 min-w-0">
                            <h3 className="text-[15px] font-semibold truncate">{cat.name}</h3>
                            <span className="font-mono text-[12px] text-light-on-surface-variant tabular-nums">
                              {count} {count === 1 ? 'card' : 'cards'}
                            </span>
                          </div>
                        )}

                        {!isEditing && (
                          <div className="flex items-center gap-0.5">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() =>
                                void onReorderCategory(activeSide, cat.name, sideCats[idx - 1].name)
                              }
                              aria-label={`Move ${cat.name} up`}
                              className="inline-flex items-center justify-center min-w-[40px] min-h-[40px] rounded hover:bg-light-surface-container-high disabled:opacity-30"
                            >
                              <ArrowUp className="w-4 h-4" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === sideCats.length - 1}
                              onClick={() =>
                                void onReorderCategory(activeSide, cat.name, sideCats[idx + 1].name)
                              }
                              aria-label={`Move ${cat.name} down`}
                              className="inline-flex items-center justify-center min-w-[40px] min-h-[40px] rounded hover:bg-light-surface-container-high disabled:opacity-30"
                            >
                              <ArrowDown className="w-4 h-4" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingCat(cat.name);
                                setEditCatValue(cat.name);
                              }}
                              aria-label={`Rename ${cat.name}`}
                              className="inline-flex items-center justify-center min-w-[40px] min-h-[40px] rounded hover:bg-light-surface-container-high"
                            >
                              <Pencil className="w-4 h-4" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setDeleteTarget({
                                  kind: 'category',
                                  name: cat.name,
                                  subCount: cat.subCategories.length,
                                  cardCount: count,
                                })
                              }
                              aria-label={`Delete ${cat.name}`}
                              className="inline-flex items-center justify-center min-w-[40px] min-h-[40px] rounded text-light-error dark:text-dark-error hover:bg-light-error-container/40"
                            >
                              <Trash2 className="w-4 h-4" aria-hidden="true" />
                            </button>
                          </div>
                        )}
                      </div>

                      <div className="pl-2 border-l-2 border-light-outline-variant/60 flex flex-col gap-2">
                        {cat.subCategories.map((sub) => {
                          const subCount = getCategoryCardCount(cards, activeSide, cat.name, sub);
                          const isSubEdit =
                            editingSub?.cat === cat.name && editingSub?.sub === sub;

                          return (
                            <div
                              key={sub}
                              className="flex items-center justify-between gap-2 px-2 py-1 rounded bg-light-surface-container-low dark:bg-dark-surface-container-high/50"
                            >
                              {isSubEdit ? (
                                <form
                                  className="flex items-center gap-1.5 flex-1"
                                  onSubmit={(e) => {
                                    e.preventDefault();
                                    if (editSubValue.trim()) {
                                      void onRenameSubCategory(
                                        activeSide,
                                        cat.name,
                                        sub,
                                        editSubValue.trim()
                                      );
                                    }
                                    setEditingSub(null);
                                  }}
                                >
                                  <input
                                    type="text"
                                    autoFocus
                                    value={editSubValue}
                                    onChange={(e) => setEditSubValue(e.target.value)}
                                    aria-label="Rename sub-category"
                                    className="flex-1 min-h-[40px] px-2 rounded border border-light-primary bg-light-surface dark:bg-dark-surface text-[13px]"
                                  />
                                  <button
                                    type="submit"
                                    aria-label="Save sub-category name"
                                    className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded bg-light-primary text-light-on-primary"
                                  >
                                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setEditingSub(null)}
                                    aria-label="Cancel sub-category rename"
                                    className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded border border-light-outline-variant"
                                  >
                                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                                  </button>
                                </form>
                              ) : (
                                <>
                                  <div className="flex items-center gap-2 min-w-0">
                                    <span className="text-[13px] truncate">{sub}</span>
                                    <span className="font-mono text-[12px] text-light-on-surface-variant tabular-nums">
                                      ({subCount})
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-0.5 shrink-0">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setEditingSub({ cat: cat.name, sub });
                                        setEditSubValue(sub);
                                      }}
                                      aria-label={`Rename sub-category ${sub}`}
                                      className="min-w-[38px] min-h-[38px] inline-flex items-center justify-center rounded hover:bg-light-surface-container-high"
                                    >
                                      <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setDeleteTarget({
                                          kind: 'sub',
                                          category: cat.name,
                                          sub,
                                          cardCount: subCount,
                                        })
                                      }
                                      aria-label={`Delete sub-category ${sub}`}
                                      className="min-w-[38px] min-h-[38px] inline-flex items-center justify-center rounded text-light-error dark:text-dark-error hover:bg-light-error-container/40"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                                    </button>
                                  </div>
                                </>
                              )}
                            </div>
                          );
                        })}

                        <form
                          className="flex items-center gap-1.5"
                          onSubmit={(e) => {
                            e.preventDefault();
                            const val = (newSubInputs[cat.name] ?? '').trim();
                            if (!val) return;
                            void onAddSubCategory(activeSide, cat.name, val);
                            setNewSubInputs((prev) => ({ ...prev, [cat.name]: '' }));
                          }}
                        >
                          <input
                            type="text"
                            value={newSubInputs[cat.name] ?? ''}
                            onChange={(e) =>
                              setNewSubInputs((prev) => ({
                                ...prev,
                                [cat.name]: e.target.value,
                              }))
                            }
                            placeholder={`Add sub-category to ${cat.name}...`}
                            aria-label={`Add sub-category to ${cat.name}`}
                            className="flex-1 min-h-[40px] px-2.5 rounded border border-light-outline-variant bg-light-surface dark:bg-dark-surface text-[13px]"
                          />
                          <button
                            type="submit"
                            disabled={!(newSubInputs[cat.name] ?? '').trim()}
                            className="inline-flex items-center justify-center min-h-[40px] px-3 rounded bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container text-[12px] font-semibold disabled:opacity-50"
                          >
                            Add sub
                          </button>
                        </form>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <footer className="flex items-center justify-end p-4 sm:p-6 border-t border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container safe-bottom">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center justify-center min-h-[44px] px-5 py-2 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-[14px] font-semibold"
            >
              Done
            </button>
          </footer>
        </section>
      </div>

      {deleteTarget?.kind === 'category' && (
        <ConfirmDeleteModal
          title="Delete category?"
          message={
            <>
              Are you sure you want to delete category <strong>{deleteTarget.name}</strong>?
            </>
          }
          note={
            deleteTarget.subCount > 0 || deleteTarget.cardCount > 0
              ? `Contains ${deleteTarget.subCount} sub-categories and ${deleteTarget.cardCount} cards. Cards will move to Deleted (recoverable for 30 days).`
              : 'This category is currently empty.'
          }
          warningTitle={
            deleteTarget.subCount > 0 || deleteTarget.cardCount > 0
              ? 'Warning: Move cards to Deleted'
              : undefined
          }
          warningMessage={
            deleteTarget.subCount > 0 || deleteTarget.cardCount > 0 ? (
              <>
                Deleting category <strong>{deleteTarget.name}</strong> will remove{' '}
                <strong>{deleteTarget.subCount} sub-categories</strong> and move{' '}
                <strong>all {deleteTarget.cardCount} cards</strong> into the{' '}
                <strong>Deleted</strong> page for 30 days.
              </>
            ) : undefined
          }
          warningConfirmLabel="Delete category & move cards"
          onCancel={() => setDeleteTarget(null)}
          onConfirm={async () => {
            await onDeleteCategory(activeSide, deleteTarget.name);
            setDeleteTarget(null);
          }}
        />
      )}

      {deleteTarget?.kind === 'sub' && (
        <ConfirmDeleteModal
          title="Delete sub-category?"
          message={
            <>
              Are you sure you want to delete sub-category <strong>{deleteTarget.sub}</strong>{' '}
              from <strong>{deleteTarget.category}</strong>?
            </>
          }
          note={
            deleteTarget.cardCount > 0
              ? `Contains ${deleteTarget.cardCount} cards. They will move to Deleted (recoverable for 30 days).`
              : 'This sub-category is currently empty.'
          }
          warningTitle={
            deleteTarget.cardCount > 0 ? 'Warning: Move cards to Deleted' : undefined
          }
          warningMessage={
            deleteTarget.cardCount > 0 ? (
              <>
                Deleting sub-category <strong>{deleteTarget.sub}</strong> will move{' '}
                <strong>all {deleteTarget.cardCount} cards</strong> inside it into the{' '}
                <strong>Deleted</strong> page for 30 days.
              </>
            ) : undefined
          }
          warningConfirmLabel="Delete sub-category & move cards"
          onCancel={() => setDeleteTarget(null)}
          onConfirm={async () => {
            await onDeleteSubCategory(activeSide, deleteTarget.category, deleteTarget.sub);
            setDeleteTarget(null);
          }}
        />
      )}
    </>
  );
}
