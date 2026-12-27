import { Trash2 } from 'lucide-react';
import type { PromptCard } from '../../types';
import { EmptyState } from '../../shared/ui/EmptyState';
import { DeletedCardItem } from './DeletedCardItem';

interface DeletedPageProps {
  deletedCards: PromptCard[];
  onRestore: (cardId: string) => void;
  onDeleteForever: (card: PromptCard) => void;
  onEmptyAll: () => void;
  onGoToCards: () => void;
}

export function DeletedPage({
  deletedCards,
  onRestore,
  onDeleteForever,
  onEmptyAll,
  onGoToCards,
}: DeletedPageProps) {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-headline text-[22px] font-bold">Deleted (Trash)</h2>
          <p className="text-[14px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Every deleted card stays here for 30 days before automatic removal. Restoring a card recreates any missing category or sub-category.
          </p>
        </div>
        {deletedCards.length > 0 && (
          <button
            type="button"
            onClick={onEmptyAll}
            className="inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded bg-light-error dark:bg-dark-error text-light-on-error dark:text-dark-on-error text-[14px] font-semibold hover:opacity-90"
          >
            <Trash2 className="w-4 h-4" aria-hidden="true" />
            Empty all ({deletedCards.length})
          </button>
        )}
      </div>

      {deletedCards.length === 0 ? (
        <EmptyState
          icon={<Trash2 className="w-6 h-6" aria-hidden="true" />}
          title="Trash is empty"
          description="Deleted cards (including cards removed with a category, sub-category, or collection) will appear here for 30 days."
          primaryAction={
            <button
              type="button"
              onClick={onGoToCards}
              className="inline-flex items-center min-h-[44px] px-4 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-[14px] font-semibold"
            >
              Back to cards
            </button>
          }
        />
      ) : (
        <div
          data-testid="deleted-cards-container"
          className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4"
        >
          {deletedCards.map((card) => (
            <DeletedCardItem
              key={card.id}
              card={card}
              onRestore={onRestore}
              onDeleteForever={onDeleteForever}
            />
          ))}
        </div>
      )}
    </div>
  );
}
