import { useState } from 'react';
import {
  Bookmark,
  BookmarkMinus,
  Copy,
  FolderInput,
  GripVertical,
  Pencil,
  Trash2,
} from 'lucide-react';
import type { PromptCard, ViewMode } from '../../types';
import { SideBadge, TypeBadge } from '../../shared/ui/Badge';
import { PopoverMenu, type PopoverMenuItem } from '../../shared/ui/PopoverMenu';
import { COPY } from '../../shared/copy';

interface CardItemProps {
  card: PromptCard;
  selected: boolean;
  viewMode: ViewMode;
  inCollectionView?: boolean;
  bottomMenuOffset?: number;
  onToggleSelect: (id: string) => void;
  onEdit?: (card: PromptCard) => void;
  onDuplicate?: (id: string) => void;
  onMove?: (card: PromptCard) => void;
  onAddToCollection?: (card: PromptCard) => void;
  onRemoveFromCollection?: (cardId: string) => void;
  onDelete?: (id: string) => void;
  onDragDropCard?: (draggedId: string, targetId: string) => void;
}

export function CardItem({
  card,
  selected,
  viewMode,
  inCollectionView = false,
  bottomMenuOffset = 12,
  onToggleSelect,
  onEdit,
  onDuplicate,
  onMove,
  onAddToCollection,
  onRemoveFromCollection,
  onDelete,
  onDragDropCard,
}: CardItemProps) {
  const [isDragOver, setIsDragOver] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const pathLabel = card.subCategory
    ? `${card.category} › ${card.subCategory}`
    : card.category;

  const containerClasses = `relative h-full rounded-md transition-colors duration-100 ${
    selected
      ? 'bg-light-primary-container/25 dark:bg-dark-primary-container/25 border-2 border-light-primary dark:border-dark-primary'
      : 'bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-outline dark:hover:border-dark-outline'
  } ${isDragOver ? 'ring-2 ring-light-primary dark:ring-dark-primary ring-offset-1' : ''} ${
    isDragging ? 'opacity-50' : ''
  }`;

  // CRITICAL requirement C:
  // Inside a collection, card three-dot menu shows ONLY "Remove from collection", never "Add to collection".
  const menuItems: PopoverMenuItem[] = inCollectionView
    ? onRemoveFromCollection
      ? [
          {
            id: 'remove-from-collection',
            label: COPY.removeFromCollection,
            icon: <BookmarkMinus className="w-4 h-4 text-light-error dark:text-dark-error" aria-hidden="true" />,
            danger: true,
            onSelect: () => onRemoveFromCollection(card.id),
          },
        ]
      : []
    : [
        ...(onEdit
          ? [
              {
                id: 'edit',
                label: 'Edit',
                icon: <Pencil className="w-4 h-4 text-light-on-surface-variant dark:text-dark-on-surface-variant" aria-hidden="true" />,
                onSelect: () => onEdit(card),
              },
            ]
          : []),
        ...(onDuplicate
          ? [
              {
                id: 'duplicate',
                label: 'Duplicate',
                icon: <Copy className="w-4 h-4 text-light-on-surface-variant dark:text-dark-on-surface-variant" aria-hidden="true" />,
                onSelect: () => onDuplicate(card.id),
              },
            ]
          : []),
        ...(onMove
          ? [
              {
                id: 'move',
                label: 'Move',
                icon: <FolderInput className="w-4 h-4 text-light-on-surface-variant dark:text-dark-on-surface-variant" aria-hidden="true" />,
                onSelect: () => onMove(card),
              },
            ]
          : []),
        ...(onAddToCollection
          ? [
              {
                id: 'add-to-collection',
                label: COPY.addToCollection,
                icon: <Bookmark className="w-4 h-4 text-light-on-surface-variant dark:text-dark-on-surface-variant" aria-hidden="true" />,
                onSelect: () => onAddToCollection(card),
              },
            ]
          : []),
        ...(onDelete
          ? [
              {
                id: 'delete',
                label: 'Delete',
                icon: <Trash2 className="w-4 h-4" aria-hidden="true" />,
                danger: true,
                dividerBefore: true,
                onSelect: () => onDelete(card.id),
              },
            ]
          : []),
      ];

  const actionMenu = (
    <PopoverMenu
      ariaLabel={`Card actions for ${card.label}`}
      items={menuItems}
      bottomSafeOffset={bottomMenuOffset}
    />
  );

  const canDrag = Boolean(onDragDropCard) && !inCollectionView;
  const dragProps = canDrag
    ? {
        draggable: true,
        onDragStart: (e: React.DragEvent) => {
          e.dataTransfer.setData('text/prompt-card-id', card.id);
          e.dataTransfer.effectAllowed = 'move';
          setIsDragging(true);
        },
        onDragEnd: () => {
          setIsDragging(false);
          setIsDragOver(false);
        },
        onDragOver: (e: React.DragEvent) => {
          if (e.dataTransfer.types.includes('text/prompt-card-id')) {
            e.preventDefault();
            setIsDragOver(true);
          }
        },
        onDragLeave: () => setIsDragOver(false),
        onDrop: (e: React.DragEvent) => {
          e.preventDefault();
          setIsDragOver(false);
          const draggedId = e.dataTransfer.getData('text/prompt-card-id');
          if (draggedId && draggedId !== card.id && onDragDropCard) {
            onDragDropCard(draggedId, card.id);
          }
        },
      }
    : {};

  if (viewMode === 'list') {
    return (
      <article
        {...dragProps}
        data-card-id={card.id}
        className={`${containerClasses} flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-4 px-4 py-3`}
      >
        <div className="flex items-start sm:items-center gap-2 min-w-0 flex-1">
          {canDrag && (
            <GripVertical
              className="hidden sm:block w-4 h-4 shrink-0 text-light-on-surface-variant dark:text-dark-on-surface-variant cursor-grab"
              aria-hidden="true"
            />
          )}
          <label className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] -m-2 shrink-0">
            <input
              type="checkbox"
              checked={selected}
              onChange={() => onToggleSelect(card.id)}
              aria-label={`${selected ? 'Deselect' : 'Select'} ${card.label}`}
              className="w-5 h-5 rounded-xs border-light-outline dark:border-dark-outline text-light-primary focus:ring-light-primary accent-[#3525CD] dark:accent-[#C3C0FF]"
            />
          </label>
          <div className="min-w-0 flex-1 text-left">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 min-w-0">
              <h4 className="text-[15px] leading-[22px] font-semibold text-light-on-surface dark:text-dark-on-surface break-words [overflow-wrap:anywhere]">
                {card.label}
              </h4>
              <span className="text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant break-words [overflow-wrap:anywhere]">
                {pathLabel}
              </span>
            </div>
            <p className="text-[14px] leading-5 text-light-on-surface dark:text-dark-on-surface truncate">
              {card.prompt}
            </p>
            {card.effect && (
              <p className="text-[13px] leading-[18px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                Effect: {card.effect}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-2 pl-9 sm:pl-0 shrink-0">
          <div className="flex items-center gap-1.5">
            <SideBadge side={card.side} />
            <TypeBadge type={card.type} />
          </div>
          {actionMenu}
        </div>
      </article>
    );
  }

  return (
    <article
      {...dragProps}
      data-card-id={card.id}
      className={`${containerClasses} flex flex-col justify-between gap-2 p-4`}
    >
      <header className="flex items-start justify-between gap-2">
        <div className="flex items-start gap-2 min-w-0">
          <label className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] -m-2 shrink-0">
            <input
              type="checkbox"
              checked={selected}
              onChange={() => onToggleSelect(card.id)}
              aria-label={`${selected ? 'Deselect' : 'Select'} ${card.label}`}
              className="w-5 h-5 rounded-xs border-light-outline dark:border-dark-outline text-light-primary focus:ring-light-primary accent-[#3525CD] dark:accent-[#C3C0FF]"
            />
          </label>
          <div className="min-w-0 flex-1 pt-0.5 text-left">
            <h4 className="text-[15px] leading-[22px] font-semibold text-light-on-surface dark:text-dark-on-surface break-words [overflow-wrap:anywhere]">
              {card.label}
            </h4>
            <p className="text-[12px] leading-4 font-semibold tracking-[0.02em] text-light-on-surface-variant dark:text-dark-on-surface-variant break-words [overflow-wrap:anywhere]">
              {pathLabel}
            </p>
          </div>
        </div>
        {actionMenu}
      </header>

      <div className="flex flex-col gap-1 py-0.5 pl-9 min-w-0 text-left">
        <p className="text-[14px] leading-5 text-light-on-surface dark:text-dark-on-surface break-words [overflow-wrap:anywhere]">
          {card.prompt}
        </p>
        {card.effect && (
          <p className="text-[13px] leading-[18px] text-light-on-surface-variant dark:text-dark-on-surface-variant break-words [overflow-wrap:anywhere]">
            Effect: {card.effect}
          </p>
        )}
      </div>

      <footer className="flex items-center justify-between gap-1.5 pt-1 pl-9">
        <div className="flex flex-wrap items-center gap-1 min-w-0">
          <SideBadge side={card.side} />
          <TypeBadge type={card.type} />
        </div>
        {canDrag && (
          <GripVertical
            className="w-[18px] h-[18px] shrink-0 text-light-on-surface-variant dark:text-dark-on-surface-variant cursor-grab"
            aria-hidden="true"
          />
        )}
      </footer>
    </article>
  );
}
