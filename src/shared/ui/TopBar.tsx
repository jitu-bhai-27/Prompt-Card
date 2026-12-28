import {
  Download,
  LogOut,
  Menu,
  Moon,
  PackagePlus,
  PanelLeft,
  Plus,
  Search,
  ShieldOff,
  Sun,
  Upload,
  X,
} from 'lucide-react';
import type { AppRoute, SaveStatus, ThemeMode } from '../../types';
import { COPY } from '../copy';
import { SaveStatusBadge } from './SaveStatusBadge';
import { PopoverMenu } from './PopoverMenu';

const LOGO_SRC = `${import.meta.env.BASE_URL}assets/aistudio/file_00000000f730921196ff346f76cc629f_0dad41b3.png`;

interface TopBarProps {
  route: AppRoute;
  totalCards: number;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onAddCard: () => void;
  onOpenImport: () => void;
  onOpenExport: () => void;
  onOpenMobileDrawer: () => void;
  onToggleDesktopSidebar: () => void;
  desktopSidebarOpen: boolean;
  saveStatus: SaveStatus;
  saveError: string | null;
  onRetrySave?: () => void;
  onLogout: () => void;
  onLogoutAllDevices: () => void;
  isOfflineMode?: boolean;
  pendingUpdatesCount?: number;
  onOpenUpdates?: () => void;
}

export function TopBar({
  route,
  totalCards,
  searchQuery,
  onSearchChange,
  theme,
  onToggleTheme,
  onAddCard,
  onOpenImport,
  onOpenExport,
  onOpenMobileDrawer,
  onToggleDesktopSidebar,
  desktopSidebarOpen,
  saveStatus,
  saveError,
  onRetrySave,
  onLogout,
  onLogoutAllDevices,
  isOfflineMode = false,
  pendingUpdatesCount = 0,
  onOpenUpdates,
}: TopBarProps) {
  const isCardsPage = route.page === 'cards';

  const subtitle =
    route.page === 'collections'
      ? 'Collections'
      : route.page === 'deleted'
        ? 'Deleted (30-day Trash)'
        : route.page === 'updates'
          ? 'New Releases'
          : isOfflineMode
            ? 'Offline prompt library'
            : COPY.appSubtitle;

  return (
    <header className="sticky top-0 z-30 bg-light-surface-container-lowest dark:bg-dark-surface-container-low border-b border-light-outline-variant dark:border-dark-outline-variant px-3 sm:px-4 lg:px-6 py-2 safe-top">
      {/* Row 1: Brand + Desktop Search + Actions */}
      <div className="flex items-center justify-between gap-1.5 sm:gap-2 md:gap-4">
        <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 flex-1 lg:flex-initial overflow-hidden">
          <button
            type="button"
            onClick={onOpenMobileDrawer}
            aria-label="Open categories drawer"
            className="md:hidden inline-flex items-center justify-center min-w-[44px] min-h-[44px] -ml-1.5 shrink-0 rounded text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
          >
            <Menu className="w-5 h-5" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onToggleDesktopSidebar}
            aria-label={desktopSidebarOpen ? 'Hide categories sidebar' : 'Show categories sidebar'}
            title={desktopSidebarOpen ? 'Hide categories sidebar' : 'Show categories sidebar'}
            className="hidden md:inline-flex items-center justify-center min-w-[44px] min-h-[44px] -ml-2 shrink-0 rounded text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
          >
            <PanelLeft className="w-5 h-5" aria-hidden="true" />
          </button>

          <img
            src={LOGO_SRC}
            alt="Prompt Card logo"
            className="w-8 h-8 sm:w-9 sm:h-9 rounded-md object-cover bg-[#0B0C10] shrink-0"
          />
          <div className="min-w-0 flex flex-col justify-center">
            <div className="flex items-center gap-2 min-w-0">
              <h1 className="font-headline text-[15px] sm:text-[16px] leading-5 sm:leading-6 font-bold tracking-[-0.01em] text-light-on-surface dark:text-dark-on-surface truncate">
                {COPY.appName}
              </h1>
              <span className="hidden md:inline-flex shrink-0">
                <SaveStatusBadge
                  status={saveStatus}
                  errorMessage={saveError}
                  onRetry={onRetrySave}
                />
              </span>
            </div>
            {saveStatus !== 'idle' && (
              <div className="md:hidden leading-none mt-0.5 truncate">
                <SaveStatusBadge
                  status={saveStatus}
                  errorMessage={saveError}
                  onRetry={onRetrySave}
                />
              </div>
            )}
            <p className="hidden lg:block whitespace-nowrap text-[12px] leading-4 font-semibold tracking-[0.02em] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {subtitle} &bull;{' '}
              <span className="font-mono tabular-nums">
                {totalCards} {totalCards === 1 ? 'card' : 'cards'}
              </span>
            </p>
          </div>
        </div>

        {/* Desktop search (shown on Cards page) */}
        {isCardsPage && (
          <div className="hidden lg:block flex-1 max-w-md min-w-[200px]">
            <label className="relative flex items-center">
              <span className="sr-only">Search cards</span>
              <Search
                aria-hidden="true"
                className="w-5 h-5 text-light-on-surface-variant dark:text-dark-on-surface-variant absolute left-3 pointer-events-none"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                disabled={totalCards === 0 && !searchQuery}
                placeholder={COPY.searchPlaceholder}
                className="w-full min-h-[44px] pl-10 pr-9 py-2 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant dark:placeholder:text-dark-on-surface-variant text-[14px] leading-5 disabled:opacity-60 disabled:cursor-not-allowed focus:border-light-primary dark:focus:border-dark-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  aria-label="Clear search"
                  className="absolute right-2 inline-flex items-center justify-center w-8 h-8 rounded text-light-on-surface-variant hover:bg-light-surface-container-high dark:text-dark-on-surface-variant dark:hover:bg-dark-surface-container-high"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              )}
            </label>
          </div>
        )}

        {/* Desktop/Tablet actions */}
        <div className="hidden md:flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onAddCard}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-[14px] leading-5 font-semibold hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2"
          >
            <Plus className="w-[18px] h-[18px]" aria-hidden="true" />
            <span>Add card</span>
          </button>

          <button
            type="button"
            onClick={onOpenImport}
            className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface text-[14px] font-semibold hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high"
          >
            <Upload className="w-[18px] h-[18px]" aria-hidden="true" />
            <span className="hidden lg:inline">Bulk import</span>
            <span className="lg:hidden">Import</span>
          </button>

          <button
            type="button"
            onClick={onOpenExport}
            className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface text-[14px] font-semibold hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high"
          >
            <Download className="w-[18px] h-[18px]" aria-hidden="true" />
            <span className="hidden lg:inline">Bulk export</span>
            <span className="lg:hidden">Export</span>
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high"
          >
            {theme === 'dark' ? (
              <Sun className="w-5 h-5" aria-hidden="true" />
            ) : (
              <Moon className="w-5 h-5" aria-hidden="true" />
            )}
          </button>
        </div>

        {/* Mobile compact actions */}
        <div className="flex md:hidden items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant"
          >
            {theme === 'dark' ? (
              <Sun className="w-5 h-5" aria-hidden="true" />
            ) : (
              <Moon className="w-5 h-5" aria-hidden="true" />
            )}
          </button>

          <PopoverMenu
            ariaLabel="More options"
            items={[
              {
                id: 'import',
                label: 'Bulk import',
                icon: <Upload className="w-4 h-4" aria-hidden="true" />,
                onSelect: onOpenImport,
              },
              {
                id: 'export',
                label: 'Bulk export',
                icon: <Download className="w-4 h-4" aria-hidden="true" />,
                onSelect: onOpenExport,
              },
              ...(isOfflineMode && onOpenUpdates
                ? [
                    {
                      id: 'updates',
                      label:
                        pendingUpdatesCount > 0
                          ? `New releases (${pendingUpdatesCount})`
                          : 'New releases',
                      icon: <PackagePlus className="w-4 h-4" aria-hidden="true" />,
                      dividerBefore: true,
                      onSelect: onOpenUpdates,
                    },
                  ]
                : [
                    {
                      id: 'logout',
                      label: COPY.logout,
                      icon: <LogOut className="w-4 h-4" aria-hidden="true" />,
                      dividerBefore: true,
                      onSelect: onLogout,
                    },
                    {
                      id: 'logout-all',
                      label: COPY.logoutAllDevices,
                      icon: <ShieldOff className="w-4 h-4" aria-hidden="true" />,
                      danger: true,
                      onSelect: onLogoutAllDevices,
                    },
                  ]),
            ]}
          />

          <button
            type="button"
            onClick={onAddCard}
            className="inline-flex items-center justify-center gap-1 min-h-[44px] px-3 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-[13px] font-semibold"
          >
            <Plus className="w-[17px] h-[17px]" aria-hidden="true" />
            <span>Add</span>
          </button>
        </div>
      </div>

      {/* Mobile/Tablet search (Cards page) */}
      {isCardsPage && (
        <div className="mt-2 lg:hidden">
          <label className="relative flex items-center">
            <span className="sr-only">Search cards</span>
            <Search
              aria-hidden="true"
              className="w-5 h-5 text-light-on-surface-variant dark:text-dark-on-surface-variant absolute left-3 pointer-events-none"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              disabled={totalCards === 0 && !searchQuery}
              placeholder={COPY.searchPlaceholder}
              className="w-full min-h-[44px] pl-10 pr-9 py-2 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant dark:placeholder:text-dark-on-surface-variant text-[14px] leading-5 disabled:opacity-60 focus:border-light-primary dark:focus:border-dark-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Clear search"
                className="absolute right-2 inline-flex items-center justify-center w-8 h-8 rounded text-light-on-surface-variant dark:text-dark-on-surface-variant"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </label>
        </div>
      )}
    </header>
  );
}
