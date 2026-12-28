import { useEffect, useRef, useState } from 'react';
import {
  Bookmark,
  FolderPlus,
  GripVertical,
  Layers,
  LogOut,
  PackagePlus,
  Plus,
  ShieldOff,
  Trash2,
  X,
} from 'lucide-react';
import type {
  ActiveCategoryFilter,
  AppRoute,
  CategoryRecord,
  CollectionRecord,
  PromptCard,
  Side,
} from '../../types';
import { getCategoryCardCount } from '../../features/categories/categoryLogic';
import { useBodyScrollLock } from '../hooks/useBodyScrollLock';
import { THEME_CLASSES } from '../theme';
import { COPY } from '../copy';

interface SidebarProps {
  route: AppRoute;
  categories: CategoryRecord[];
  collections: CollectionRecord[];
  cards: PromptCard[];
  deletedCount: number;
  activeFilter: ActiveCategoryFilter | null;
  userEmail: string;
  onNavigate: (route: AppRoute) => void;
  onSelectFilter: (filter: ActiveCategoryFilter | null) => void;
  onCreateCollection: () => void;
  onOpenManageCategories: (focusSide?: Side, focusCategory?: string) => void;
  onDropCardOnCategory: (
    cardId: string,
    side: Side,
    category: string,
    subCategory: string
  ) => void;
  onReorderCategory: (side: Side, draggedName: string, targetName: string) => void;
  onLogout: () => void;
  onLogoutAllDevices: () => void;
  isMobileDrawerOpen: boolean;
  onCloseMobileDrawer: () => void;
  desktopOpen: boolean;
  isOfflineMode?: boolean;
  pendingUpdatesCount?: number;
}

export function Sidebar({
  route,
  categories,
  collections,
  cards,
  deletedCount,
  activeFilter,
  userEmail,
  onNavigate,
  onSelectFilter,
  onCreateCollection,
  onOpenManageCategories,
  onDropCardOnCategory,
  onReorderCategory,
  onLogout,
  onLogoutAllDevices,
  isMobileDrawerOpen,
  onCloseMobileDrawer,
  desktopOpen,
  isOfflineMode = false,
  pendingUpdatesCount = 0,
}: SidebarProps) {
  const [dragOverTarget, setDragOverTarget] = useState<string | null>(null);
  const [draggingCategory, setDraggingCategory] = useState<{
    side: Side;
    name: string;
  } | null>(null);

  useBodyScrollLock(isMobileDrawerOpen);

  const sides: Side[] = ['frontend', 'backend'];
  const activeCollectionId =
    route.page === 'collections' ? route.collectionId : null;
  const activeCards = cards.filter((c) => !c.deletedAt);
  const activeCardIdSet = new Set(activeCards.map((c) => c.id));

  const handleCardOrCatDrop = (
    e: React.DragEvent,
    side: Side,
    categoryName: string,
    subCategoryName = ''
  ) => {
    e.preventDefault();
    setDragOverTarget(null);
    const cardId = e.dataTransfer.getData('text/prompt-card-id');
    if (cardId) {
      if (subCategoryName) {
        onDropCardOnCategory(cardId, side, categoryName, subCategoryName);
      } else {
        const cat = categories.find((c) => c.side === side && c.name === categoryName);
        if (cat && cat.subCategories.length > 0) {
          onDropCardOnCategory(cardId, side, categoryName, cat.subCategories[0]);
        }
      }
      return;
    }
    const catPayload = e.dataTransfer.getData('text/prompt-category');
    if (catPayload && subCategoryName === '') {
      try {
        const parsed = JSON.parse(catPayload) as { side: Side; name: string };
        if (parsed.side === side && parsed.name !== categoryName) {
          onReorderCategory(side, parsed.name, categoryName);
        }
      } catch {
        // ignore
      }
    }
    setDraggingCategory(null);
  };

  const renderContent = (inDrawer: boolean) => (
    <div className="flex flex-col gap-3 h-full min-h-0">
      {/* Header */}
      <div className="flex items-center justify-between gap-2 pb-2 border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60 shrink-0">
        <h2
          className={
            inDrawer
              ? 'font-headline text-[16px] font-bold text-light-on-surface dark:text-dark-on-surface'
              : 'text-[12px] font-semibold uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant'
          }
        >
          {inDrawer ? 'Library Menu' : 'Browse'}
        </h2>
        <div className="flex items-center gap-1 -mr-2">
          <button
            type="button"
            onClick={() => {
              onCloseMobileDrawer();
              onOpenManageCategories();
            }}
            aria-label="Manage categories"
            title="Add or manage categories"
            className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded text-light-primary dark:text-dark-primary hover:bg-light-primary-container/50 dark:hover:bg-dark-primary-container/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
          >
            <FolderPlus className="w-5 h-5" aria-hidden="true" />
          </button>
          {inDrawer && (
            <button
              type="button"
              onClick={onCloseMobileDrawer}
              aria-label="Close categories drawer"
              className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Scrollable body — scrollbar hidden in hamburger menu & sidebar while scrolling still works */}
      <div className="flex flex-col gap-5 overflow-y-auto overscroll-contain no-scrollbar flex-1 min-h-0 pr-0.5">
        {/* Primary Page Links: Cards */}
        <div className="flex flex-col gap-1">
          <button
            type="button"
            onClick={() => {
              onSelectFilter(null);
              onNavigate({ page: 'cards' });
              if (inDrawer) onCloseMobileDrawer();
            }}
            aria-current={route.page === 'cards' && !activeFilter ? 'page' : undefined}
            className={`w-full flex items-center justify-between gap-2 px-2.5 min-h-[44px] rounded-md text-[14px] font-semibold transition-colors ${
              route.page === 'cards' && !activeFilter
                ? 'bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container'
                : 'text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container'
            }`}
          >
            <span className="flex items-center gap-2 min-w-0">
              <Layers className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="truncate">All cards</span>
            </span>
            <span className={THEME_CLASSES.countCell}>{activeCards.length}</span>
          </button>
        </div>

        {/* 1. Categories Section (strictly ABOVE Collections) */}
        <section
          aria-label="Categories"
          className="flex flex-col gap-3 pt-3 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60"
        >
          <div className="flex items-center justify-between pl-2 pr-2">
            <h3 className="text-[12px] font-semibold uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Categories
            </h3>
          </div>

          {categories.length === 0 ? (
            <p className="px-2 text-[13px] leading-[18px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              No categories yet. Use the folder icon above to create one with a sub-category.
            </p>
          ) : (
            <div className="flex flex-col gap-4">
              {sides.map((side, sideIdx) => {
                const sideCats = categories
                  .filter((c) => c.side === side)
                  .sort((a, b) => a.order - b.order);
                const sideCardCount = activeCards.filter((c) => c.side === side).length;

                return (
                  <div
                    key={side}
                    className={`flex flex-col gap-1.5 ${
                      sideIdx > 0
                        ? 'pt-3 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60'
                        : ''
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 pl-2 pr-2.5">
                      <span
                        className={`text-[12px] font-semibold uppercase tracking-wider ${
                          side === 'frontend'
                            ? 'text-light-info dark:text-dark-info'
                            : 'text-light-tertiary dark:text-dark-tertiary'
                        }`}
                      >
                        {side === 'frontend' ? 'Frontend' : 'Backend'}
                      </span>
                      <span className={THEME_CLASSES.countCell}>{sideCardCount}</span>
                    </div>

                    {sideCats.length === 0 ? (
                      <p className="px-2 text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        None yet
                      </p>
                    ) : (
                      <div className="flex flex-col gap-1">
                        {sideCats.map((cat) => {
                          const catCount = getCategoryCardCount(activeCards, side, cat.name);
                          const isDraggingThis =
                            draggingCategory?.side === side &&
                            draggingCategory?.name === cat.name;
                          const catTargetKey = `${side}::${cat.name}`;

                          return (
                            <div
                              key={catTargetKey}
                              draggable
                              onDragStart={(e) => {
                                setDraggingCategory({ side, name: cat.name });
                                e.dataTransfer.setData(
                                  'text/prompt-category',
                                  JSON.stringify({ side, name: cat.name })
                                );
                                e.dataTransfer.effectAllowed = 'move';
                              }}
                              onDragEnd={() => {
                                setDraggingCategory(null);
                                setDragOverTarget(null);
                              }}
                              onDragOver={(e) => {
                                if (
                                  e.dataTransfer.types.includes('text/prompt-card-id') ||
                                  e.dataTransfer.types.includes('text/prompt-category')
                                ) {
                                  e.preventDefault();
                                  setDragOverTarget(catTargetKey);
                                }
                              }}
                              onDragLeave={() => {
                                if (dragOverTarget === catTargetKey) setDragOverTarget(null);
                              }}
                              onDrop={(e) => handleCardOrCatDrop(e, side, cat.name)}
                              className={`flex flex-col gap-0.5 rounded ${
                                dragOverTarget === catTargetKey
                                  ? 'ring-2 ring-light-primary dark:ring-dark-primary bg-light-primary-container/25'
                                  : ''
                              } ${isDraggingThis ? 'opacity-50' : ''}`}
                            >
                              {/* Non-clickable parent category heading with aligned count */}
                              <div className="flex items-center justify-between gap-2 pl-2 pr-2.5 min-h-[36px] text-[13px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant select-none">
                                <span className="flex items-center gap-1.5 min-w-0">
                                  <GripVertical
                                    className="w-3.5 h-3.5 shrink-0 opacity-60 cursor-grab"
                                    aria-hidden="true"
                                  />
                                  <span className="truncate">{cat.name}</span>
                                </span>
                                <span className={THEME_CLASSES.countCell}>{catCount}</span>
                              </div>

                              {/* Clickable sub-categories with aligned counts */}
                              {cat.subCategories.length > 0 && (
                                <div className="flex flex-col gap-0.5">
                                  {cat.subCategories.map((sub) => {
                                    const subCount = getCategoryCardCount(
                                      activeCards,
                                      side,
                                      cat.name,
                                      sub
                                    );
                                    const subTargetKey = `${side}::${cat.name}::${sub}`;
                                    const isSubActive =
                                      route.page === 'cards' &&
                                      activeFilter?.side === side &&
                                      activeFilter?.category === cat.name &&
                                      activeFilter?.subCategory === sub;

                                    return (
                                      <button
                                        key={subTargetKey}
                                        type="button"
                                        onClick={() => {
                                          onNavigate({ page: 'cards' });
                                          onSelectFilter(
                                            isSubActive
                                              ? null
                                              : { side, category: cat.name, subCategory: sub }
                                          );
                                          if (inDrawer) onCloseMobileDrawer();
                                        }}
                                        onDragOver={(e) => {
                                          if (
                                            e.dataTransfer.types.includes(
                                              'text/prompt-card-id'
                                            )
                                          ) {
                                            e.preventDefault();
                                            e.stopPropagation();
                                            setDragOverTarget(subTargetKey);
                                          }
                                        }}
                                        onDragLeave={() => {
                                          if (dragOverTarget === subTargetKey) {
                                            setDragOverTarget(null);
                                          }
                                        }}
                                        onDrop={(e) => {
                                          e.stopPropagation();
                                          handleCardOrCatDrop(e, side, cat.name, sub);
                                        }}
                                        className={`w-full flex items-center justify-between gap-2 pl-6 pr-2.5 min-h-[40px] text-left text-[13px] transition-colors border-l-[3px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary ${
                                          isSubActive
                                            ? 'border-light-primary dark:border-dark-primary bg-light-primary-container/80 dark:bg-dark-primary-container/70 text-light-on-primary-container dark:text-dark-on-primary-container font-semibold rounded-r-md'
                                            : 'border-transparent text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container rounded-r-md'
                                        } ${
                                          dragOverTarget === subTargetKey
                                            ? 'ring-2 ring-light-primary dark:ring-dark-primary'
                                            : ''
                                        }`}
                                      >
                                        <span className="truncate">{sub}</span>
                                        <span className={THEME_CLASSES.countCell}>
                                          {subCount}
                                        </span>
                                      </button>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* 2. Collections Section (strictly BELOW Categories) */}
        <section
          aria-label="Collections"
          className="flex flex-col gap-1.5 pt-3 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60"
        >
          <div className="flex items-center justify-between pl-2 pr-1">
            <button
              type="button"
              onClick={() => {
                onNavigate({ page: 'collections', collectionId: null });
                if (inDrawer) onCloseMobileDrawer();
              }}
              className={`text-[12px] font-semibold uppercase tracking-wider hover:underline ${
                route.page === 'collections' && !activeCollectionId
                  ? 'text-light-primary dark:text-dark-primary'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
              }`}
            >
              Collections
            </button>
            <button
              type="button"
              onClick={() => {
                onCloseMobileDrawer();
                onCreateCollection();
              }}
              aria-label="New collection"
              title="Create collection"
              className="inline-flex items-center justify-center min-w-[36px] min-h-[36px] rounded text-light-primary dark:text-dark-primary hover:bg-light-primary-container/50 dark:hover:bg-dark-primary-container/50"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              onNavigate({ page: 'collections', collectionId: null });
              if (inDrawer) onCloseMobileDrawer();
            }}
            aria-current={route.page === 'collections' && !activeCollectionId ? 'page' : undefined}
            className={`w-full flex items-center justify-between gap-2 px-2.5 min-h-[40px] rounded-md text-[13px] font-semibold transition-colors ${
              route.page === 'collections' && !activeCollectionId
                ? 'bg-light-primary-container/80 dark:bg-dark-primary-container/70 text-light-on-primary-container dark:text-dark-on-primary-container'
                : 'text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container'
            }`}
          >
            <span className="flex items-center gap-2 min-w-0">
              <Bookmark className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="truncate">All collections</span>
            </span>
            <span className={THEME_CLASSES.countCell}>{collections.length}</span>
          </button>

          {collections.map((col) => {
            const isColActive =
              route.page === 'collections' && activeCollectionId === col.id;
            const validCount = new Set(
              col.cardIds.filter((id) => activeCardIdSet.has(id))
            ).size;
            return (
              <button
                key={col.id}
                type="button"
                onClick={() => {
                  onNavigate({ page: 'collections', collectionId: col.id });
                  if (inDrawer) onCloseMobileDrawer();
                }}
                aria-current={isColActive ? 'page' : undefined}
                className={`w-full flex items-center justify-between gap-2 pl-5 pr-2.5 min-h-[40px] text-left text-[13px] transition-colors border-l-[3px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary ${
                  isColActive
                    ? 'border-light-primary dark:border-dark-primary bg-light-primary-container/80 dark:bg-dark-primary-container/70 text-light-on-primary-container dark:text-dark-on-primary-container font-semibold rounded-r-md'
                    : 'border-transparent text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container rounded-r-md'
                }`}
              >
                <span className="truncate">{col.title}</span>
                <span className={THEME_CLASSES.countCell}>{validCount}</span>
              </button>
            );
          })}
        </section>

        {/* Scrollable New Releases (offline app) + Deleted (Trash) + Footer */}
        <div className="pt-3 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60 flex flex-col gap-2 shrink-0 pb-4 safe-bottom">
          {isOfflineMode && (
            <button
              type="button"
              onClick={() => {
                onNavigate({ page: 'updates' });
                if (inDrawer) onCloseMobileDrawer();
              }}
              aria-current={route.page === 'updates' ? 'page' : undefined}
              className={`w-full flex items-center justify-between gap-2 px-2.5 min-h-[42px] rounded-md text-[13px] font-semibold transition-colors ${
                route.page === 'updates'
                  ? 'bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container'
                  : 'text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container'
              }`}
            >
              <span className="flex items-center gap-2 min-w-0">
                <PackagePlus className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="truncate">New releases</span>
              </span>
              {pendingUpdatesCount > 0 && (
                <span
                  data-testid="sidebar-updates-badge"
                  className="inline-flex items-center justify-center min-w-[22px] h-5 px-1.5 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-[11px] font-bold font-mono tabular-nums"
                >
                  {pendingUpdatesCount}
                </span>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              onNavigate({ page: 'deleted' });
              if (inDrawer) onCloseMobileDrawer();
            }}
            aria-current={route.page === 'deleted' ? 'page' : undefined}
            className={`w-full flex items-center justify-between gap-2 px-2.5 min-h-[42px] rounded-md text-[13px] font-semibold transition-colors ${
              route.page === 'deleted'
                ? 'bg-light-error-container/70 dark:bg-dark-error-container/60 text-light-on-error-container dark:text-dark-on-error-container'
                : 'text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container'
            }`}
          >
            <span className="flex items-center gap-2 min-w-0">
              <Trash2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="truncate">Deleted</span>
            </span>
            <span className={THEME_CLASSES.countCell}>{deletedCount}</span>
          </button>

          {isOfflineMode ? (
            <div className="pt-2 border-t border-light-outline-variant/40 dark:border-dark-outline-variant/40 px-2">
              <p className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Offline library &bull; Saved on device
              </p>
            </div>
          ) : (
            <div className="pt-2 border-t border-light-outline-variant/40 dark:border-dark-outline-variant/40 flex flex-col gap-1.5">
              <p
                className="px-2 text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate"
                title={userEmail}
              >
                {userEmail}
              </p>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    onCloseMobileDrawer();
                    onLogout();
                  }}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 min-h-[40px] px-2 rounded border border-light-outline-variant dark:border-dark-outline-variant text-[12px] font-semibold text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container"
                >
                  <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                  {COPY.logout}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onCloseMobileDrawer();
                    onLogoutAllDevices();
                  }}
                  title={COPY.logoutAllDevices}
                  aria-label={COPY.logoutAllDevices}
                  className="inline-flex items-center justify-center gap-1 min-h-[40px] px-2.5 rounded border border-light-outline-variant dark:border-dark-outline-variant text-[12px] font-semibold text-light-error dark:text-dark-error hover:bg-light-error-container/30"
                >
                  <ShieldOff className="w-3.5 h-3.5" aria-hidden="true" />
                  All
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop / Tablet Sidebar */}
      {desktopOpen && (
        <aside
          aria-label="Library navigation"
          className="hidden md:flex flex-col w-56 lg:w-64 shrink-0 border-r border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-3.5 lg:p-4 sticky top-[61px] h-[calc(100vh-61px)]"
        >
          {renderContent(false)}
        </aside>
      )}

      {/* Mobile Hamburger Drawer */}
      <MobileDrawerWrapper
        open={isMobileDrawerOpen}
        onClose={onCloseMobileDrawer}
      >
        {renderContent(true)}
      </MobileDrawerWrapper>
    </>
  );
}

function MobileDrawerWrapper({
  open,
  onClose,
  children,
}: {
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const navRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 md:hidden flex overscroll-contain">
      <button
        type="button"
        aria-label="Close menu backdrop"
        onClick={onClose}
        className="fixed inset-0 bg-light-scrim/50 dark:bg-dark-scrim/60 cursor-default touch-none"
      />
      <nav
        ref={navRef}
        role="dialog"
        aria-modal="true"
        aria-label="Library menu"
        className="relative z-10 w-[82vw] max-w-[320px] h-full bg-light-surface-container-lowest dark:bg-dark-surface-container-low border-r border-light-outline-variant dark:border-dark-outline-variant shadow-2xl p-4 safe-top no-scrollbar flex flex-col"
      >
        {children}
      </nav>
    </div>
  );
}
