import { ArrowLeft, Bookmark, Pencil, Plus, Trash2 } from 'lucide-react';
import type { CollectionRecord, PromptCard, ViewMode } from '../../types';
import { EmptyState } from '../../shared/ui/EmptyState';
import { CardItem } from '../cards/CardItem';

interface CollectionsPageProps {
  collections: CollectionRecord[];
  activeCollectionId: string | null;
  cards: PromptCard[];
  selectedIds: string[];
  viewMode: ViewMode;
  onOpenCollection: (id: string | null) => void;
  onCreateCollection: () => void;
  onEditCollection: (collection: CollectionRecord) => void;
  onDeleteCollection: (collection: CollectionRecord) => void;
  onToggleSelect: (id: string) => void;
  onRemoveFromCollection: (cardId: string, collectionId: string) => void;
  onGoToCards: () => void;
}

export function CollectionsPage({
  collections,
  activeCollectionId,
  cards,
  selectedIds,
  viewMode,
  onOpenCollection,
  onCreateCollection,
  onEditCollection,
  onDeleteCollection,
  onToggleSelect,
  onRemoveFromCollection,
  onGoToCards,
}: CollectionsPageProps) {
  const activeCards = cards.filter((c) => !c.deletedAt);
  const activeCardIdSet = new Set(activeCards.map((c) => c.id));
  const selectedSet = new Set(selectedIds);
  const bottomMenuOffset = selectedIds.length > 0 ? 84 : 12;

  const activeCollection = activeCollectionId
    ? collections.find((c) => c.id === activeCollectionId) ?? null
    : null;

  if (activeCollection) {
    const colCardIdSet = new Set(
      activeCollection.cardIds.filter((id) => activeCardIdSet.has(id))
    );
    const colCards = activeCards.filter((c) => colCardIdSet.has(c.id));

    return (
      <div className="flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 p-4 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container">
          <div className="flex flex-col gap-1 min-w-0">
            <button
              type="button"
              onClick={() => onOpenCollection(null)}
              className="inline-flex items-center gap-1 self-start min-h-[36px] text-[13px] font-semibold text-light-primary dark:text-dark-primary hover:underline"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              All collections
            </button>
            <div className="flex flex-wrap items-center gap-2 min-w-0">
              <h2 className="font-headline text-[20px] font-bold break-words [overflow-wrap:anywhere] min-w-0">
                {activeCollection.title}
              </h2>
              <span className="font-mono text-[12px] text-light-on-surface-variant tabular-nums shrink-0">
                {colCards.length} {colCards.length === 1 ? 'card' : 'cards'}
              </span>
            </div>
            {activeCollection.description && (
              <p className="text-[14px] text-light-on-surface-variant dark:text-dark-on-surface-variant break-words [overflow-wrap:anywhere]">
                {activeCollection.description}
              </p>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onEditCollection(activeCollection)}
              className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 rounded border border-light-outline-variant dark:border-dark-outline-variant text-[14px] font-semibold hover:bg-light-surface-container-low"
            >
              <Pencil className="w-4 h-4" aria-hidden="true" />
              Edit
            </button>
            <button
              type="button"
              onClick={() => onDeleteCollection(activeCollection)}
              className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 rounded bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container text-[14px] font-semibold hover:opacity-90"
            >
              <Trash2 className="w-4 h-4" aria-hidden="true" />
              Delete
            </button>
          </div>
        </div>

        {colCards.length === 0 ? (
          <EmptyState
            icon={<Bookmark className="w-6 h-6" aria-hidden="true" />}
            title="This collection is empty"
            description='Open Cards, click the three-dot menu on any card, and choose "Add to collection".'
            primaryAction={
              <button
                type="button"
                onClick={onGoToCards}
                className="inline-flex items-center min-h-[44px] px-4 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-[14px] font-semibold"
              >
                Browse cards
              </button>
            }
          />
        ) : (
          <div
            data-testid="collection-cards-container"
            className={
              viewMode === 'grid'
                ? 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4'
                : 'flex flex-col gap-3'
            }
          >
            {colCards.map((card) => (
              <CardItem
                key={card.id}
                card={card}
                selected={selectedSet.has(card.id)}
                viewMode={viewMode}
                inCollectionView={true}
                bottomMenuOffset={bottomMenuOffset}
                onToggleSelect={onToggleSelect}
                onRemoveFromCollection={(cardId) =>
                  onRemoveFromCollection(cardId, activeCollection.id)
                }
              />
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-headline text-[22px] font-bold">Collections</h2>
          <p className="text-[14px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            One card can belong to multiple collections. Inside a collection, menus show only &ldquo;Remove from collection&rdquo;.
          </p>
        </div>
        <button
          type="button"
          onClick={onCreateCollection}
          className="inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-[14px] font-semibold"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          New collection
        </button>
      </div>

      {collections.length === 0 ? (
        <EmptyState
          icon={<Bookmark className="w-6 h-6" aria-hidden="true" />}
          title="No collections yet"
          description="Create a collection to group related prompts across categories and sides."
          primaryAction={
            <button
              type="button"
              onClick={onCreateCollection}
              className="inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-[14px] font-semibold"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              Create first collection
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {collections.map((col) => {
            const validCount = new Set(
              col.cardIds.filter((id) => activeCardIdSet.has(id))
            ).size;
            return (
            <article
              key={col.id}
              className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container p-4 flex flex-col justify-between gap-3 min-w-0"
            >
              <div className="flex flex-col gap-1 min-w-0">
                <div className="flex items-start justify-between gap-2 min-w-0">
                  <button
                    type="button"
                    onClick={() => onOpenCollection(col.id)}
                    className="text-left font-headline text-[16px] font-bold hover:text-light-primary dark:hover:text-dark-primary break-words [overflow-wrap:anywhere] min-w-0"
                  >
                    {col.title}
                  </button>
                  <span className="font-mono text-[12px] px-2 py-0.5 rounded bg-light-surface-container-high dark:bg-dark-surface-container-highest tabular-nums shrink-0">
                    {validCount}
                  </span>
                </div>
                {col.description ? (
                  <p className="text-[13px] leading-[18px] text-light-on-surface-variant dark:text-dark-on-surface-variant break-words [overflow-wrap:anywhere]">
                    {col.description}
                  </p>
                ) : (
                  <p className="text-[13px] italic text-light-on-surface-variant/70">
                    No description
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-light-outline-variant/50 dark:border-dark-outline-variant/50">
                <button
                  type="button"
                  onClick={() => onOpenCollection(col.id)}
                  className="inline-flex items-center min-h-[44px] px-3 rounded bg-light-primary-container/70 dark:bg-dark-primary-container/70 text-light-on-primary-container dark:text-dark-on-primary-container text-[13px] font-semibold"
                >
                  Open ({validCount})
                </button>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onEditCollection(col)}
                    aria-label={`Edit collection ${col.title}`}
                    className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded hover:bg-light-surface-container-high"
                  >
                    <Pencil className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteCollection(col)}
                    aria-label={`Delete collection ${col.title}`}
                    className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded text-light-error dark:text-dark-error hover:bg-light-error-container/40"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
