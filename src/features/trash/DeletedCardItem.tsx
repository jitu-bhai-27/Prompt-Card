import { Clock, RotateCcw, Trash2 } from 'lucide-react';
import type { PromptCard } from '../../types';
import { SideBadge, TypeBadge } from '../../shared/ui/Badge';
import { getDaysRemaining } from './trashLogic';

interface DeletedCardItemProps {
  card: PromptCard;
  onRestore: (cardId: string) => void;
  onDeleteForever: (card: PromptCard) => void;
}

export function DeletedCardItem({
  card,
  onRestore,
  onDeleteForever,
}: DeletedCardItemProps) {
  const daysLeft = getDaysRemaining(card.deletedAt);
  const pathLabel = card.subCategory
    ? `${card.category} › ${card.subCategory}`
    : card.category;

  return (
    <article
      data-deleted-card-id={card.id}
      className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container p-4 flex flex-col gap-3"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="text-[15px] font-semibold">{card.label}</h3>
          <p className="text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {pathLabel}
          </p>
        </div>
        <span
          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-sm font-mono text-[12px] font-medium tabular-nums shrink-0 ${
            daysLeft <= 5
              ? 'bg-light-error-container text-light-on-error-container dark:bg-dark-error-container dark:text-dark-on-error-container'
              : 'bg-light-warning-container text-light-on-warning-container dark:bg-dark-warning-container dark:text-dark-on-warning-container'
          }`}
        >
          <Clock className="w-3.5 h-3.5" aria-hidden="true" />
          {daysLeft} {daysLeft === 1 ? 'day' : 'days'} left
        </span>
      </div>

      <p className="text-[14px] leading-5">{card.prompt}</p>
      {card.effect && (
        <p className="text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
          Effect: {card.effect}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-light-outline-variant/50 dark:border-dark-outline-variant/50">
        <div className="flex items-center gap-1.5">
          <SideBadge side={card.side} />
          <TypeBadge type={card.type} />
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onRestore(card.id)}
            className="inline-flex items-center gap-1.5 min-h-[44px] px-3 rounded bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container text-[13px] font-semibold hover:opacity-90"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            Restore
          </button>
          <button
            type="button"
            onClick={() => onDeleteForever(card)}
            className="inline-flex items-center gap-1.5 min-h-[44px] px-3 rounded bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container text-[13px] font-semibold hover:opacity-90"
          >
            <Trash2 className="w-4 h-4" aria-hidden="true" />
            Delete forever
          </button>
        </div>
      </div>
    </article>
  );
}
