import { LayoutGrid, List, Plus, RotateCcw, Search, Upload, X } from 'lucide-react';
import type {
  ActiveCategoryFilter,
  PromptCard,
  SideFilter,
  TypeFilter,
  ViewMode,
} from '../../types';
import { CARD_TYPE_LABELS } from '../../shared/copy';
import { EmptyState } from '../../shared/ui/EmptyState';
import { SkeletonGrid } from '../../shared/ui/SkeletonGrid';
import { BackupReminderBanner } from '../../shared/ui/BackupReminderBanner';
import { formatSearchMatchLabel } from './cardSearch';
import { CardItem } from './CardItem';
import { VirtualizedCardList } from './VirtualizedCardList';

interface CardsPageProps {
  loading: boolean;
  loadError: string | null;
  onRetryLoad: () => void;
  totalCards: number;
  visibleCards: PromptCard[];
  selectedIds: string[];
  searchQuery: string;
  sideFilter: SideFilter;
  typeFilter: TypeFilter;
  activeCategoryFilter: ActiveCategoryFilter | null;
  viewMode: ViewMode;
  lastBackupAt: string | null;
  showBackupReminder: boolean;
  onDismissBackupReminder: () => void;
  onOpenExport: () => void;
  onOpenImport: () => void;
  onAddCard: () => void;
  onTypeFilterChange: (type: TypeFilter) => void;
  onViewModeChange: (mode: ViewMode) => void;
  onClearFilters: () => void;
  onToggleSelectAllVisible: () => void;
  onToggleSelect: (id: string) => void;
  onEditCard: (card: PromptCard) => void;
  onDuplicateCard: (id: string) => void;
  onMoveCard: (card: PromptCard) => void;
  onAddToCollection: (card: PromptCard) => void;
  onDeleteCard: (id: string) => void;
  onDragDropCard: (draggedId: string, targetId: string) => void;
}

export function CardsPage({
  loading,
  loadError,
  onRetryLoad,
  totalCards,
  visibleCards,
  selectedIds,
  searchQuery,
  sideFilter,
  typeFilter,
  activeCategoryFilter,
  viewMode,
  lastBackupAt,
  showBackupReminder,
  onDismissBackupReminder,
  onOpenExport,
  onOpenImport,
  onAddCard,
  onTypeFilterChange,
  onViewModeChange,
  onClearFilters,
  onToggleSelectAllVisible,
  onToggleSelect,
  onEditCard,
  onDuplicateCard,
  onMoveCard,
  onAddToCollection,
  onDeleteCard,
  onDragDropCard,
}: CardsPageProps) {
  const selectedSet = new Set(selectedIds);
  const allVisibleSelected =
    visibleCards.length > 0 && visibleCards.every((c) => selectedSet.has(c.id));
  const hasSearch = searchQuery.trim().length > 0;
  const hasFilters =
    hasSearch || sideFilter !== 'all' || typeFilter !== 'all' || Boolean(activeCategoryFilter);

  const typeFilters: { key: TypeFilter; label: string }[] = [
    { key: 'all', label: 'All' },
    { key: 'default', label: CARD_TYPE_LABELS.default },
    { key: 'on-demand', label: CARD_TYPE_LABELS['on-demand'] },
    { key: 'optional', label: CARD_TYPE_LABELS.optional },
  ];

  const bottomMenuOffset = selectedIds.length > 0 ? 84 : 12;

  return (
    <div className="flex flex-col gap-4">
      {showBackupReminder && !loading && totalCards > 0 && (
        <BackupReminderBanner
          lastBackupAt={lastBackupAt}
          onExportNow={onOpenExport}
          onDismiss={onDismissBackupReminder}
        />
      )}

      {/* Filter & View toolbar */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-2.5">
          {/* Keep all 4 type filter options on ONE line on mobile */}
          <div
            role="group"
            aria-label="Filter by card type"
            className="grid grid-cols-4 sm:flex sm:items-center gap-1.5 w-full sm:w-auto"
          >
            {typeFilters.map((tf) => {
              const active = typeFilter === tf.key;
              return (
                <button
                  key={tf.key}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onTypeFilterChange(tf.key)}
                  className={`min-h-[44px] px-1.5 sm:px-3.5 rounded text-[12px] sm:text-[13px] font-semibold whitespace-nowrap text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary ${
                    active
                      ? 'bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container'
                      : 'border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-low'
                  }`}
                >
                  {tf.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-2">
            {visibleCards.length > 0 && (
              <button
                type="button"
                onClick={onToggleSelectAllVisible}
                className="inline-flex items-center min-h-[44px] px-3 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-[13px] font-semibold text-light-primary dark:text-dark-primary hover:bg-light-primary-container/30 whitespace-nowrap"
              >
                {allVisibleSelected
                  ? `Deselect (${visibleCards.length})`
                  : `Select all (${visibleCards.length})`}
              </button>
            )}

            <div
              role="group"
              aria-label="View mode"
              className="inline-flex items-center rounded border border-light-outline-variant dark:border-dark-outline-variant overflow-hidden shrink-0"
            >
              <button
                type="button"
                aria-label="Grid view"
                aria-pressed={viewMode === 'grid'}
                onClick={() => onViewModeChange('grid')}
                className={`inline-flex items-center justify-center min-w-[44px] min-h-[44px] ${
                  viewMode === 'grid'
                    ? 'bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container'
                    : 'bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface-variant'
                }`}
              >
                <LayoutGrid className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label="List view"
                aria-pressed={viewMode === 'list'}
                onClick={() => onViewModeChange('list')}
                className={`inline-flex items-center justify-center min-w-[44px] min-h-[44px] border-l border-light-outline-variant dark:border-dark-outline-variant ${
                  viewMode === 'list'
                    ? 'bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container'
                    : 'bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface-variant'
                }`}
              >
                <List className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        {/* Active category chip / Search match count */}
        {(activeCategoryFilter || hasSearch) && (
          <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant/60 dark:border-dark-outline-variant/60 text-[13px]">
            <div className="flex flex-wrap items-center gap-2">
              {hasSearch && (
                <span className="font-semibold text-light-on-surface dark:text-dark-on-surface" data-testid="search-match-count">
                  {formatSearchMatchLabel(visibleCards.length, searchQuery)}
                </span>
              )}
              {activeCategoryFilter && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-light-primary-container/70 dark:bg-dark-primary-container/60 text-light-on-primary-container dark:text-dark-on-primary-container font-semibold text-[12px]">
                  {activeCategoryFilter.side === 'frontend' ? 'Frontend' : 'Backend'} ›{' '}
                  {activeCategoryFilter.category}
                  {activeCategoryFilter.subCategory
                    ? ` › ${activeCategoryFilter.subCategory}`
                    : ''}
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={onClearFilters}
              className="inline-flex items-center gap-1 text-[12px] font-semibold text-light-primary dark:text-dark-primary hover:underline min-h-[32px] px-1"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
              Clear filters
            </button>
          </div>
        )}
      </div>

      {/* Content States */}
      {loading ? (
        <SkeletonGrid count={6} />
      ) : loadError ? (
        <EmptyState
          icon={<RotateCcw className="w-6 h-6" aria-hidden="true" />}
          title="Could not load cards"
          description={loadError}
          primaryAction={
            <button
              type="button"
              onClick={onRetryLoad}
              className="inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-[14px] font-semibold"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              Retry
            </button>
          }
        />
      ) : totalCards === 0 ? (
        <EmptyState
          icon={<Plus className="w-6 h-6" aria-hidden="true" />}
          title="Your prompt library is empty"
          description="Add your first AI prompt card or import an existing JSON backup (including collections)."
          primaryAction={
            <button
              type="button"
              onClick={onAddCard}
              className="inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-[14px] font-semibold"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              Add first card
            </button>
          }
          secondaryAction={
            <button
              type="button"
              onClick={onOpenImport}
              className="inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-[14px] font-semibold"
            >
              <Upload className="w-4 h-4" aria-hidden="true" />
              Bulk import
            </button>
          }
        />
      ) : visibleCards.length === 0 ? (
        <EmptyState
          icon={<Search className="w-6 h-6" aria-hidden="true" />}
          title={hasSearch ? `No cards match "${searchQuery.trim()}"` : 'No matching cards'}
          description="Try fewer words, check spelling, or clear active filters to see all cards."
          primaryAction={
            hasFilters ? (
              <button
                type="button"
                onClick={onClearFilters}
                className="inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-[14px] font-semibold"
              >
                <X className="w-4 h-4" aria-hidden="true" />
                Clear filters
              </button>
            ) : undefined
          }
        />
      ) : (
        <VirtualizedCardList
          cards={visibleCards}
          viewMode={viewMode}
          renderCard={(card) => (
            <CardItem
              card={card}
              selected={selectedSet.has(card.id)}
              viewMode={viewMode}
              bottomMenuOffset={bottomMenuOffset}
              onToggleSelect={onToggleSelect}
              onEdit={onEditCard}
              onDuplicate={onDuplicateCard}
              onMove={onMoveCard}
              onAddToCollection={onAddToCollection}
              onDelete={onDeleteCard}
              onDragDropCard={onDragDropCard}
            />
          )}
        />
      )}
    </div>
  );
}
