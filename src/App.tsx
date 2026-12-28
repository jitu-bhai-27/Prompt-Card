import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  ActiveCategoryFilter,
  AppRoute,
  AuthSession,
  CardType,
  CategoryRecord,
  CollectionRecord,
  ImportMode,
  ImportPreviewRow,
  InstalledReleaseRecord,
  LibraryState,
  PromptCard,
  PromptPackRelease,
  SaveStatus,
  Side,
  SideFilter,
  ThemeMode,
  TypeFilter,
  UndoEntry,
  ViewMode,
} from './types';
import { IS_ANDROID_OFFLINE } from './config/appTarget';
import { libraryService } from './services/libraryService';
import { offlineDb } from './services/offlineDb';
import { releaseService } from './services/releaseService';
import {
  clearSessionMeta,
  loadSessionMeta,
  loadTheme,
  loadViewMode,
  saveSessionMeta,
  saveTheme,
  saveViewMode,
} from './services/preferences';
import {
  clearSecureLibraryCache,
  readSecureLibraryCache,
  writeSecureLibraryCache,
} from './services/secureCache';
import {
  createSessionMeta,
  isSessionMetaExpired,
  SESSION_CHECK_INTERVAL_MS,
  type SessionMeta,
} from './features/auth/sessionPolicy';
import { applyImport } from './services/backupLogic';
import { navigateToRoute, parseHashRoute } from './shared/router';
import { copyToClipboard, downloadTextFile } from './shared/utils/clipboard';
import { ErrorBoundary } from './shared/ui/ErrorBoundary';
import { TopBar } from './shared/ui/TopBar';
import { Sidebar } from './shared/ui/Sidebar';
import { Toast } from './shared/ui/Toast';
import { ConfirmDeleteModal } from './shared/ui/ConfirmDeleteModal';
import { AuthGate } from './features/auth/AuthGate';
import {
  combinePromptTexts,
  duplicateCardInList,
  generateId,
  moveCardsToTarget,
  moveItemInArray,
  normalizeOrder,
  reorderCardOntoCard,
} from './features/cards/cardLogic';
import { filterCards } from './features/cards/cardSearch';
import { CardsPage } from './features/cards/CardsPage';
import { SelectionBar } from './features/cards/SelectionBar';
import { CombinedPromptPanel } from './features/cards/CombinedPromptPanel';
import { CardModal } from './features/cards/CardModal';
import { MoveCardsModal } from './features/cards/MoveCardsModal';
import { BulkExportModal } from './features/cards/BulkExportModal';
import { BulkImportModal } from './features/cards/BulkImportModal';
import {
  ensureCategory,
  getCanonicalCategoryName,
  getCanonicalSubCategoryName,
  normalizeCategories,
  renameCategoryInState,
  renameSubCategoryInState,
  reorderCategoriesOnSide,
} from './features/categories/categoryLogic';
import { CategoryModal } from './features/categories/CategoryModal';
import {
  addCardsToCollectionsInState,
  createCollectionInState,
  removeCardFromCollectionInState,
  setCardCollectionsInState,
  updateCollectionInState,
} from './features/collections/collectionLogic';
import { CollectionModal } from './features/collections/CollectionModal';
import { SaveToCollectionModal } from './features/collections/SaveToCollectionModal';
import { CollectionsPage } from './features/collections/CollectionsPage';
import {
  deleteCategoryToTrash,
  deleteCollectionToTrash,
  deleteForeverFromTrash,
  deleteSubCategoryToTrash,
  emptyTrashInState,
  restoreCardsFromTrash,
  softDeleteCardsInState,
} from './features/trash/trashLogic';
import { DeletedPage } from './features/trash/DeletedPage';
import { UpdatesPage } from './features/releases/UpdatesPage';
import {
  getPendingReleaseCount,
  mergeReleasePack,
} from './features/releases/releaseLogic';
import { SAMPLE_IMPORT_BACKUP, SEED_DATA } from './lib/seedData';

const EMPTY_LIBRARY: LibraryState = {
  categories: [],
  cards: [],
  deletedCards: [],
  collections: [],
  lastBackupAt: null,
};

type ConfirmRequest =
  | { kind: 'soft-delete-cards'; cardIds: string[]; title: string; label?: string }
  | { kind: 'delete-collection'; collection: CollectionRecord }
  | { kind: 'delete-forever'; card: PromptCard }
  | { kind: 'empty-trash'; count: number }
  | { kind: 'logout-all' };

export default function App() {
  const isSupabaseConfigured = !IS_ANDROID_OFFLINE && libraryService.isConfigured();
  const [route, setRoute] = useState<AppRoute>(() => {
    const parsed = parseHashRoute(window.location.hash);
    if (IS_ANDROID_OFFLINE && parsed.page === 'login') return { page: 'cards' };
    return parsed;
  });
  const [authLoading, setAuthLoading] = useState(isSupabaseConfigured);
  const [session, setSession] = useState<AuthSession | null>(null);
  const sessionMetaRef = useRef<SessionMeta | null>(null);
  const hasLoadedLibraryRef = useRef(false);

  const [library, setLibrary] = useState<LibraryState>(EMPTY_LIBRARY);
  const [libraryLoading, setLibraryLoading] = useState(IS_ANDROID_OFFLINE);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Offline Android optional releases state
  const [availableReleases, setAvailableReleases] = useState<PromptPackRelease[]>([]);
  const [releaseSourceMap, setReleaseSourceMap] = useState<Record<string, string>>({});
  const [installedReleases, setInstalledReleases] = useState<InstalledReleaseRecord[]>([]);
  const [dismissedReleaseIds, setDismissedReleaseIds] = useState<string[]>([]);
  const [releasesLoading, setReleasesLoading] = useState(false);
  const [releasesRemoteStatus, setReleasesRemoteStatus] = useState<'ok' | 'offline' | 'skipped'>('skipped');
  const [releasesStatusMsg, setReleasesStatusMsg] = useState<string | null>(null);
  const [releasesLastCheckedAt, setReleasesLastCheckedAt] = useState<string | null>(null);
  const [installingReleaseId, setInstallingReleaseId] = useState<string | null>(null);

  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle');
  const [saveError, setSaveError] = useState<string | null>(null);
  const lastFailedOpRef = useRef<(() => Promise<void>) | null>(null);

  const [theme, setTheme] = useState<ThemeMode>(() => loadTheme());
  const [viewMode, setViewMode] = useState<ViewMode>(() => loadViewMode());
  const [desktopSidebarOpen, setDesktopSidebarOpen] = useState(true);
  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [sideFilter, setSideFilter] = useState<SideFilter>('all');
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');
  const [activeCategoryFilter, setActiveCategoryFilter] =
    useState<ActiveCategoryFilter | null>(null);

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [editedCombinedText, setEditedCombinedText] = useState<string | null>(null);
  const [showBackupReminder, setShowBackupReminder] = useState(true);

  const [cardModal, setCardModal] = useState<{ mode: 'add' | 'edit'; card?: PromptCard } | null>(
    null
  );
  const [categoryModal, setCategoryModal] = useState<{
    focusSide?: Side;
    focusCategory?: string;
  } | null>(null);
  const [collectionModal, setCollectionModal] = useState<{
    mode: 'create' | 'edit';
    collection?: CollectionRecord;
    returnToAddCardIds?: string[];
  } | null>(null);
  const [addToColModal, setAddToColModal] = useState<{
    cardIds: string[];
    cardLabel?: string;
  } | null>(null);
  const [moveModalCardIds, setMoveModalCardIds] = useState<string[] | null>(null);
  const [isExportOpen, setIsExportOpen] = useState(false);
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [confirmRequest, setConfirmRequest] = useState<ConfirmRequest | null>(null);

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [undoEntry, setUndoEntry] = useState<UndoEntry | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  // Hash routing sync
  useEffect(() => {
    const onHash = () => {
      const parsed = parseHashRoute(window.location.hash);
      if (IS_ANDROID_OFFLINE && parsed.page === 'login') {
        setRoute({ page: 'cards' });
        navigateToRoute({ page: 'cards' }, true);
        return;
      }
      setRoute(parsed);
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  // Theme sync
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
    saveTheme(theme);
  }, [theme]);

  useEffect(() => {
    saveViewMode(viewMode);
  }, [viewMode]);

  const showToast = useCallback((message: string, undo?: UndoEntry) => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    setToastMessage(message);
    setUndoEntry(undo ?? null);
    toastTimerRef.current = window.setTimeout(
      () => {
        setToastMessage(null);
        setUndoEntry(null);
      },
      undo ? 8000 : 4000
    );
  }, []);

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    setToastMessage(null);
    setUndoEntry(null);
  }, []);

  const clearLocalSessionAndCache = useCallback(async () => {
    sessionMetaRef.current = null;
    hasLoadedLibraryRef.current = false;
    clearSessionMeta();
    await clearSecureLibraryCache();
    setSession(null);
    setLibrary(EMPTY_LIBRARY);
    setSelectedIds([]);
    setIsPreviewOpen(false);
    setEditedCombinedText(null);
    navigateToRoute({ page: 'login' }, true);
  }, []);

  const expireSessionIfNeeded = useCallback(
    async (userId: string, tokenExpiresAtMs?: number): Promise<boolean> => {
      const nowMs = Date.now();
      const tokenExpired =
        typeof tokenExpiresAtMs === 'number' &&
        Number.isFinite(tokenExpiresAtMs) &&
        nowMs >= tokenExpiresAtMs;

      if (tokenExpired) {
        try {
          await libraryService.signOut();
        } catch {
          // Always clear local token & cache even if offline
        }
        await clearLocalSessionAndCache();
        showToast('Login token expired. Please sign in again.');
        return true;
      }

      const meta = sessionMetaRef.current ?? loadSessionMeta();
      if (!meta || meta.userId !== userId) {
        const fresh = createSessionMeta(userId, nowMs, tokenExpiresAtMs);
        sessionMetaRef.current = fresh;
        saveSessionMeta(fresh);
        return false;
      }
      if (isSessionMetaExpired(meta, userId, nowMs)) {
        try {
          await libraryService.signOut();
        } catch {
          // Always clear client token & cache even if offline
        }
        await clearLocalSessionAndCache();
        showToast('Login token expired after 24 hours. Please sign in again.');
        return true;
      }
      sessionMetaRef.current = meta;
      return false;
    },
    [clearLocalSessionAndCache, showToast]
  );

  // Strict Supabase Auth lifecycle with 24-hour maximum session lifetime
  useEffect(() => {
    if (!isSupabaseConfigured) {
      setAuthLoading(false);
      return;
    }
    let active = true;
    const boot = async () => {
      try {
        const current = await libraryService.getSession();
        if (!active) return;
        if (current) {
          const expired = await expireSessionIfNeeded(current.userId, current.expiresAt);
          if (!expired && active) setSession(current);
        } else {
          sessionMetaRef.current = null;
          clearSessionMeta();
          await clearSecureLibraryCache();
          if (active) setSession(null);
        }
      } finally {
        if (active) setAuthLoading(false);
      }
    };
    void boot();

    const unsub = libraryService.onAuthStateChange((next) => {
      if (!active) return;
      if (!next) {
        void clearLocalSessionAndCache();
        return;
      }
      void (async () => {
        const prevMeta = sessionMetaRef.current ?? loadSessionMeta();
        if (prevMeta && prevMeta.userId !== next.userId) {
          await clearSecureLibraryCache();
          const fresh = createSessionMeta(next.userId, Date.now(), next.expiresAt);
          sessionMetaRef.current = fresh;
          saveSessionMeta(fresh);
          if (active) setSession(next);
          return;
        }
        const expired = await expireSessionIfNeeded(next.userId, next.expiresAt);
        if (!expired && active) setSession(next);
      })();
    });

    return () => {
      active = false;
      unsub();
    };
  }, [isSupabaseConfigured, clearLocalSessionAndCache, expireSessionIfNeeded]);

  // Enforce access token expiry (max 24h) proactively & on tab resume
  useEffect(() => {
    if (!session) return;
    const check = () => {
      void expireSessionIfNeeded(session.userId, session.expiresAt);
    };
    const onVisibility = () => {
      if (document.visibilityState !== 'visible') return;
      check();
    };
    const interval = window.setInterval(check, SESSION_CHECK_INTERVAL_MS);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [session, expireSessionIfNeeded]);

  const loadLibrary = useCallback(async () => {
    if (!session) return;
    setLoadError(null);

    let showedCache = false;
    const cached = await readSecureLibraryCache(session.userId);
    if (cached) {
      showedCache = true;
      hasLoadedLibraryRef.current = true;
      setLibrary(cached.library);
      setLibraryLoading(false);
    } else {
      setLibraryLoading(true);
    }

    try {
      const data = await libraryService.fetchLibrary();
      hasLoadedLibraryRef.current = true;
      setLibrary(data);
      const meta = sessionMetaRef.current ?? loadSessionMeta();
      if (meta && meta.userId === session.userId) {
        await writeSecureLibraryCache(session.userId, data, meta.expiresAt);
      }
    } catch (err) {
      if (showedCache) {
        showToast('Offline or server busy — showing your saved cache.');
      } else {
        setLoadError(
          err instanceof Error ? err.message : 'Could not load your library from Supabase.'
        );
      }
    } finally {
      setLibraryLoading(false);
    }
  }, [session, showToast]);

  const loadedUserIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (!session) {
      loadedUserIdRef.current = null;
      return;
    }
    if (route.page === 'login') {
      setRoute({ page: 'cards' });
      navigateToRoute({ page: 'cards' }, true);
    }
    if (loadedUserIdRef.current === session.userId) return;
    loadedUserIdRef.current = session.userId;
    void loadLibrary();
  }, [session, loadLibrary, route.page]);

  // Offline Android boot: load IndexedDB library, auto-seed base pack on first install ONLY, and check optional releases
  useEffect(() => {
    if (!IS_ANDROID_OFFLINE) return;
    let active = true;

    const bootOffline = async () => {
      setLibraryLoading(true);
      setLoadError(null);
      try {
        const [storedLib, meta] = await Promise.all([
          offlineDb.loadLibrary(),
          offlineDb.loadMeta(),
        ]);
        if (!active) return;

        let workingLib = storedLib;
        let workingInstalled = meta.installedReleases;

        if (!meta.initialized) {
          let basePackText: string | null = null;
          try {
            basePackText = await releaseService.fetchBundledBasePackText();
          } catch {
            basePackText = null;
          }
          if (basePackText) {
            const merged = mergeReleasePack(EMPTY_LIBRARY, basePackText);
            if (!merged.error) {
              workingLib = merged.nextState;
              const rec: InstalledReleaseRecord = {
                id: merged.packId || 'base-v1.0.0',
                version: merged.packVersion || '1.0.0',
                title: merged.packTitle || 'Prompt Card Default Library',
                importedAt: new Date().toISOString(),
                addedCount: merged.added,
                skippedCount: merged.skipped,
                source: 'bundled',
              };
              workingInstalled = [rec];
              await offlineDb.saveInstalledReleases(workingInstalled);
            } else {
              workingLib = SEED_DATA;
            }
          } else {
            workingLib = SEED_DATA;
          }
          await offlineDb.saveLibrary(workingLib);
          await offlineDb.markInitialized();
        }

        if (!active) return;
        hasLoadedLibraryRef.current = true;
        setLibrary(workingLib);
        setInstalledReleases(workingInstalled);
        setDismissedReleaseIds(meta.dismissedReleaseIds);
        if (route.page === 'login') {
          setRoute({ page: 'cards' });
          navigateToRoute({ page: 'cards' }, true);
        }

        // Load bundled releases list immediately (optional; never forced)
        const bundledRes = await releaseService.loadAvailableReleases(false);
        if (!active) return;
        setAvailableReleases(bundledRes.releases);
        setReleaseSourceMap(bundledRes.manifestSourceMap);
        setReleasesLastCheckedAt(bundledRes.lastCheckedAt);
      } catch (err) {
        if (active) {
          setLoadError(
            err instanceof Error ? err.message : 'Could not open offline storage on this device.'
          );
        }
      } finally {
        if (active) setLibraryLoading(false);
      }
    };

    void bootOffline();
    return () => {
      active = false;
    };
  }, []);

  // Persist every local edit directly to IndexedDB in Android offline mode
  useEffect(() => {
    if (!IS_ANDROID_OFFLINE || !hasLoadedLibraryRef.current) return;
    const timer = window.setTimeout(() => {
      void offlineDb.saveLibrary(library).catch(() => {
        showToast('Could not save changes to device storage.');
      });
    }, 80);
    return () => window.clearTimeout(timer);
  }, [library, showToast]);

  // Keep encrypted browser cache synced with local edits while signed in (website mode)
  useEffect(() => {
    if (IS_ANDROID_OFFLINE || !session || !hasLoadedLibraryRef.current) return;
    const meta = sessionMetaRef.current ?? loadSessionMeta();
    if (!meta || meta.userId !== session.userId) return;
    if (isSessionMetaExpired(meta, session.userId)) return;

    const timer = window.setTimeout(() => {
      void writeSecureLibraryCache(session.userId, library, meta.expiresAt);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [library, session]);

  const runMutation = useCallback(
    async (op: () => Promise<void>): Promise<boolean> => {
      setSaveStatus('saving');
      setSaveError(null);
      lastFailedOpRef.current = op;
      try {
        await op();
        setSaveStatus('saved');
        lastFailedOpRef.current = null;
        return true;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Could not save changes.';
        setSaveStatus('error');
        setSaveError(msg);
        showToast(`Save failed: ${msg}`);
        return false;
      }
    },
    [showToast]
  );

  const handleRetrySave = useCallback(() => {
    const op = lastFailedOpRef.current;
    if (op) void runMutation(op);
  }, [runMutation]);

  const handleNavigate = useCallback((nextRoute: AppRoute) => {
    setRoute(nextRoute);
    navigateToRoute(nextRoute);
    setSelectedIds([]);
    setEditedCombinedText(null);
    setIsPreviewOpen(false);
  }, []);

  const activeCards = useMemo(
    () => library.cards.filter((c) => !c.deletedAt),
    [library.cards]
  );

  const visibleCards = useMemo(
    () =>
      filterCards(activeCards, {
        search: searchQuery,
        side: sideFilter,
        type: typeFilter,
        categoryFilter: activeCategoryFilter,
      }),
    [activeCards, searchQuery, sideFilter, typeFilter, activeCategoryFilter]
  );

  const selectedCards = useMemo(() => {
    const byId = new Map(library.cards.map((c) => [c.id, c]));
    return selectedIds
      .map((id) => byId.get(id))
      .filter((c): c is PromptCard => Boolean(c));
  }, [library.cards, selectedIds]);

  const generatedCombinedText = useMemo(
    () => combinePromptTexts(selectedCards),
    [selectedCards]
  );
  const effectiveCombinedText =
    editedCombinedText !== null ? editedCombinedText : generatedCombinedText;

  // Toggle selection
  const toggleSelect = useCallback((id: string) => {
    setEditedCombinedText(null);
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }, []);

  const handleToggleSelectAllVisible = useCallback(() => {
    const visibleIds = visibleCards.map((c) => c.id);
    setEditedCombinedText(null);
    setSelectedIds((prev) => {
      const prevSet = new Set(prev);
      const allSelected = visibleIds.length > 0 && visibleIds.every((id) => prevSet.has(id));
      return allSelected ? [] : visibleIds;
    });
  }, [visibleCards]);

  // Card Save (add / edit)
  const handleSaveCard = async (data: {
    id?: string;
    label: string;
    prompt: string;
    effect: string;
    side: Side;
    type: CardType;
    category: string;
    subCategory: string;
  }): Promise<boolean> => {
    const prevLib = library;
    const categories = ensureCategory(prevLib.categories, data.side, data.category, data.subCategory);
    const catName = getCanonicalCategoryName(categories, data.side, data.category);
    const subName = getCanonicalSubCategoryName(categories, data.side, catName, data.subCategory);

    let savedCard: PromptCard;
    let nextCards: PromptCard[];

    if (data.id) {
      const existing = prevLib.cards.find((c) => c.id === data.id);
      savedCard = {
        id: data.id,
        label: data.label,
        prompt: data.prompt,
        effect: data.effect,
        side: data.side,
        type: data.type,
        category: catName,
        subCategory: subName,
        order: existing?.order ?? prevLib.cards.length,
        deletedAt: null,
      };
      nextCards = prevLib.cards.map((c) => (c.id === data.id ? savedCard : c));
    } else {
      savedCard = {
        id: generateId('card'),
        label: data.label,
        prompt: data.prompt,
        effect: data.effect,
        side: data.side,
        type: data.type,
        category: catName,
        subCategory: subName,
        order: prevLib.cards.length,
        deletedAt: null,
      };
      nextCards = normalizeOrder([...prevLib.cards, savedCard]);
    }

    const ok = await runMutation(async () => {
      await libraryService.syncCategories(categories, prevLib.categories);
      await libraryService.upsertCard(savedCard);
    });
    if (!ok) return false;

    setLibrary((prev) => ({
      ...prev,
      categories: normalizeCategories(categories),
      cards: nextCards,
    }));
    setCardModal(null);
    showToast(data.id ? 'Card updated.' : 'Card added.');
    return true;
  };

  // Duplicate card
  const handleDuplicateCard = async (cardId: string) => {
    const { cards: nextCards, newCard } = duplicateCardInList(library.cards, cardId);
    if (!newCard) return;
    const prevCards = library.cards;
    setLibrary((prev) => ({ ...prev, cards: nextCards }));
    const ok = await runMutation(async () => {
      await libraryService.upsertCards(nextCards);
    });
    if (!ok) setLibrary((prev) => ({ ...prev, cards: prevCards }));
    else showToast(`Duplicated "${newCard.label}".`);
  };

  // Drag-drop reorder card
  const handleDragDropCard = async (draggedId: string, targetId: string) => {
    const prevCards = library.cards;
    const nextCards = reorderCardOntoCard(prevCards, draggedId, targetId);
    if (nextCards === prevCards) return;
    setLibrary((prev) => ({ ...prev, cards: nextCards }));
    const ok = await runMutation(async () => {
      await libraryService.upsertCards(nextCards);
    });
    if (!ok) setLibrary((prev) => ({ ...prev, cards: prevCards }));
  };

  const handleDropCardOnCategory = async (
    cardId: string,
    side: Side,
    category: string,
    subCategory: string
  ) => {
    const prevLib = library;
    const nextLib = moveCardsToTarget(prevLib, [cardId], side, category, subCategory);
    setLibrary(nextLib);
    const updated = nextLib.cards.find((c) => c.id === cardId);
    const ok = await runMutation(async () => {
      await libraryService.syncCategories(nextLib.categories, prevLib.categories);
      if (updated) await libraryService.upsertCard(updated);
    });
    if (!ok) setLibrary(prevLib);
    else showToast(`Moved card to ${category} › ${subCategory}.`);
  };

  // Move cards via modal
  const handleMoveCards = async (side: Side, category: string, subCategory: string) => {
    if (!moveModalCardIds || moveModalCardIds.length === 0) return;
    const prevLib = library;
    const nextLib = moveCardsToTarget(prevLib, moveModalCardIds, side, category, subCategory);
    const moved = nextLib.cards.filter((c) => moveModalCardIds.includes(c.id));
    setLibrary(nextLib);
    setMoveModalCardIds(null);
    const ok = await runMutation(async () => {
      await libraryService.syncCategories(nextLib.categories, prevLib.categories);
      await libraryService.upsertCards(moved);
    });
    if (!ok) setLibrary(prevLib);
    else showToast(`Moved ${moved.length} ${moved.length === 1 ? 'card' : 'cards'}.`);
  };

  // Bulk change type
  const handleChangeTypeSelected = async (nextType: CardType) => {
    if (selectedIds.length === 0) return;
    const idSet = new Set(selectedIds);
    const prevCards = library.cards;
    const nextCards = prevCards.map((c) => (idSet.has(c.id) ? { ...c, type: nextType } : c));
    const changed = nextCards.filter((c) => idSet.has(c.id));
    setLibrary((prev) => ({ ...prev, cards: nextCards }));
    const ok = await runMutation(async () => {
      await libraryService.upsertCards(changed);
    });
    if (!ok) setLibrary((prev) => ({ ...prev, cards: prevCards }));
    else showToast(`Updated type for ${changed.length} cards.`);
  };

  // Soft delete cards -> Trash (with Undo toast)
  const executeSoftDeleteCards = async (cardIds: string[]) => {
    const prevLib = library;
    const nowIso = new Date().toISOString();
    const { nextState, movedCards } = softDeleteCardsInState(prevLib, cardIds, nowIso);
    if (movedCards.length === 0) return;
    setLibrary(nextState);
    setSelectedIds((prev) => prev.filter((id) => !cardIds.includes(id)));

    const ok = await runMutation(async () => {
      await libraryService.softDeleteCards(cardIds, nowIso);
    });
    if (!ok) {
      setLibrary(prevLib);
      return;
    }

    showToast(
      `Moved ${movedCards.length} ${movedCards.length === 1 ? 'card' : 'cards'} to Deleted (30 days).`,
      {
        message: 'Restore',
        undo: async () => {
          const { nextState: restoredState, restoredCards } = restoreCardsFromTrash(
            nextState,
            movedCards.map((c) => c.id)
          );
          setLibrary(restoredState);
          await runMutation(async () => {
            await libraryService.syncCategories(restoredState.categories, nextState.categories);
            await libraryService.upsertCards(restoredCards);
          });
        },
      }
    );
  };

  // Categories mutations
  const handleAddCategory = async (side: Side, name: string, subCategory: string) => {
    const prevCats = library.categories;
    const nextCats = ensureCategory(prevCats, side, name, subCategory);
    setLibrary((prev) => ({ ...prev, categories: nextCats }));
    const ok = await runMutation(async () => {
      await libraryService.syncCategories(nextCats, prevCats);
    });
    if (!ok) setLibrary((prev) => ({ ...prev, categories: prevCats }));
  };

  const handleRenameCategory = async (side: Side, oldName: string, newName: string) => {
    const prevLib = library;
    const nextLib = renameCategoryInState(prevLib, side, oldName, newName);
    const changedCards = nextLib.cards.filter(
      (c, i) => prevLib.cards[i]?.category !== c.category
    );
    setLibrary(nextLib);
    const ok = await runMutation(async () => {
      await libraryService.syncCategories(nextLib.categories, prevLib.categories);
      await libraryService.upsertCards(changedCards);
    });
    if (!ok) setLibrary(prevLib);
  };

  const handleReorderCategory = async (side: Side, draggedName: string, targetName: string) => {
    const prevCats = library.categories;
    const nextCats = reorderCategoriesOnSide(prevCats, side, draggedName, targetName);
    setLibrary((prev) => ({ ...prev, categories: nextCats }));
    const ok = await runMutation(async () => {
      await libraryService.syncCategories(nextCats, prevCats);
    });
    if (!ok) setLibrary((prev) => ({ ...prev, categories: prevCats }));
  };

  const handleDeleteCategory = async (side: Side, name: string) => {
    const prevLib = library;
    const nowIso = new Date().toISOString();
    const { nextState, movedCards } = deleteCategoryToTrash(prevLib, side, name, nowIso);
    setLibrary(nextState);
    if (
      activeCategoryFilter?.side === side &&
      activeCategoryFilter.category === name
    ) {
      setActiveCategoryFilter(null);
    }
    const ok = await runMutation(async () => {
      if (movedCards.length > 0) {
        await libraryService.softDeleteCards(
          movedCards.map((c) => c.id),
          nowIso
        );
      }
      await libraryService.syncCategories(nextState.categories, prevLib.categories);
    });
    if (!ok) setLibrary(prevLib);
    else showToast(`Deleted "${name}". ${movedCards.length} cards moved to Deleted.`);
  };

  const handleAddSubCategory = async (side: Side, category: string, subName: string) => {
    const prevCats = library.categories;
    const nextCats = ensureCategory(prevCats, side, category, subName);
    setLibrary((prev) => ({ ...prev, categories: nextCats }));
    const ok = await runMutation(async () => {
      await libraryService.syncCategories(nextCats, prevCats);
    });
    if (!ok) setLibrary((prev) => ({ ...prev, categories: prevCats }));
  };

  const handleRenameSubCategory = async (
    side: Side,
    category: string,
    oldSub: string,
    newSub: string
  ) => {
    const prevLib = library;
    const nextLib = renameSubCategoryInState(prevLib, side, category, oldSub, newSub);
    const changedCards = nextLib.cards.filter(
      (c, i) => prevLib.cards[i]?.subCategory !== c.subCategory
    );
    setLibrary(nextLib);
    const ok = await runMutation(async () => {
      await libraryService.syncCategories(nextLib.categories, prevLib.categories);
      await libraryService.upsertCards(changedCards);
    });
    if (!ok) setLibrary(prevLib);
  };

  const handleDeleteSubCategory = async (side: Side, category: string, subName: string) => {
    const prevLib = library;
    const nowIso = new Date().toISOString();
    const { nextState, movedCards } = deleteSubCategoryToTrash(
      prevLib,
      side,
      category,
      subName,
      nowIso
    );
    setLibrary(nextState);
    if (
      activeCategoryFilter?.side === side &&
      activeCategoryFilter.category === category &&
      activeCategoryFilter.subCategory === subName
    ) {
      setActiveCategoryFilter(null);
    }
    const ok = await runMutation(async () => {
      if (movedCards.length > 0) {
        await libraryService.softDeleteCards(
          movedCards.map((c) => c.id),
          nowIso
        );
      }
      await libraryService.syncCategories(nextState.categories, prevLib.categories);
    });
    if (!ok) setLibrary(prevLib);
    else showToast(`Deleted "${subName}". ${movedCards.length} cards moved to Deleted.`);
  };

  // Collection mutations
  const handleSaveCollection = async (title: string, description: string) => {
    if (!collectionModal) return;
    const prevLib = library;
    if (collectionModal.mode === 'create') {
      const { nextState, created } = createCollectionInState(prevLib, title, description);
      setLibrary(nextState);
      const returnIds = collectionModal.returnToAddCardIds;
      setCollectionModal(null);
      const ok = await runMutation(async () => {
        await libraryService.upsertCollection(created);
      });
      if (!ok) {
        setLibrary(prevLib);
        return;
      }
      showToast(`Created collection "${created.title}".`);
      if (returnIds && returnIds.length > 0) {
        setAddToColModal({ cardIds: returnIds });
      }
    } else if (collectionModal.collection) {
      const nextState = updateCollectionInState(
        prevLib,
        collectionModal.collection.id,
        title,
        description
      );
      const updated = nextState.collections.find(
        (c) => c.id === collectionModal.collection!.id
      );
      setLibrary(nextState);
      setCollectionModal(null);
      const ok = await runMutation(async () => {
        if (updated) await libraryService.upsertCollection(updated);
      });
      if (!ok) setLibrary(prevLib);
      else showToast('Collection updated.');
    }
  };

  const handleDeleteCollection = async (collection: CollectionRecord) => {
    const prevLib = library;
    const nowIso = new Date().toISOString();
    const deleteCards = collection.cardIds.length > 0;
    const { nextState, movedCards } = deleteCollectionToTrash(
      prevLib,
      collection.id,
      deleteCards,
      nowIso
    );
    setLibrary(nextState);
    if (route.page === 'collections' && route.collectionId === collection.id) {
      handleNavigate({ page: 'collections', collectionId: null });
    }
    const ok = await runMutation(async () => {
      if (movedCards.length > 0) {
        await libraryService.softDeleteCards(
          movedCards.map((c) => c.id),
          nowIso
        );
      }
      await libraryService.deleteCollection(collection.id);
    });
    if (!ok) setLibrary(prevLib);
    else {
      showToast(
        movedCards.length > 0
          ? `Deleted "${collection.title}". ${movedCards.length} cards moved to Deleted.`
          : `Deleted "${collection.title}".`
      );
    }
  };

  const handleSetCardCollections = async (cardId: string, collectionIds: string[]) => {
    const prevLib = library;
    const nextLib = setCardCollectionsInState(prevLib, cardId, collectionIds);
    setLibrary(nextLib);
    setAddToColModal(null);
    const ok = await runMutation(async () => {
      await libraryService.setCardCollections(cardId, collectionIds);
    });
    if (!ok) setLibrary(prevLib);
    else showToast('Updated collections for card.');
  };

  const handleAddCardsToCollections = async (cardIds: string[], collectionIds: string[]) => {
    const prevLib = library;
    const nextLib = addCardsToCollectionsInState(prevLib, cardIds, collectionIds);
    setLibrary(nextLib);
    setAddToColModal(null);
    const ok = await runMutation(async () => {
      await libraryService.addCardsToCollections(cardIds, collectionIds);
    });
    if (!ok) setLibrary(prevLib);
    else showToast(`Added ${cardIds.length} cards to ${collectionIds.length} collections.`);
  };

  const handleRemoveFromCollection = async (cardId: string, collectionId: string) => {
    const prevLib = library;
    const nextLib = removeCardFromCollectionInState(prevLib, cardId, collectionId);
    setLibrary(nextLib);
    setSelectedIds((prev) => prev.filter((id) => id !== cardId));
    const ok = await runMutation(async () => {
      await libraryService.removeCardFromCollection(cardId, collectionId);
    });
    if (!ok) setLibrary(prevLib);
    else showToast('Removed card from collection.');
  };

  // Trash actions
  const handleRestoreCard = async (cardId: string) => {
    const prevLib = library;
    const { nextState, restoredCards, recreatedCategories } = restoreCardsFromTrash(
      prevLib,
      [cardId]
    );
    if (restoredCards.length === 0) return;
    setLibrary(nextState);
    const ok = await runMutation(async () => {
      if (recreatedCategories) {
        await libraryService.syncCategories(nextState.categories, prevLib.categories);
      }
      await libraryService.upsertCards(restoredCards);
    });
    if (!ok) setLibrary(prevLib);
    else {
      showToast(
        recreatedCategories
          ? 'Card restored and missing category recreated.'
          : 'Card restored.'
      );
    }
  };

  const handleDeleteForever = async (card: PromptCard) => {
    const prevLib = library;
    setLibrary(deleteForeverFromTrash(prevLib, [card.id]));
    const ok = await runMutation(async () => {
      await libraryService.deleteCardsForever([card.id]);
    });
    if (!ok) setLibrary(prevLib);
    else showToast(`Permanently deleted "${card.label}".`);
  };

  const handleEmptyTrash = async () => {
    const prevLib = library;
    setLibrary(emptyTrashInState(prevLib));
    const ok = await runMutation(async () => {
      await libraryService.emptyTrash();
    });
    if (!ok) setLibrary(prevLib);
    else showToast('Trash emptied permanently.');
  };

  // Bulk import & export
  const handleImport = async (
    rows: ImportPreviewRow[],
    importedCategories: CategoryRecord[],
    importedCollections: CollectionRecord[],
    mode: ImportMode
  ) => {
    const prevLib = library;
    const { nextState, added, updated, skipped, collectionsImported } = applyImport(
      prevLib,
      rows,
      importedCategories,
      importedCollections,
      mode
    );
    setLibrary(nextState);
    setIsImportOpen(false);
    if (IS_ANDROID_OFFLINE) {
      await offlineDb.saveLibrary(nextState);
      setSaveStatus('saved');
      showToast(
        `Imported: ${added} added, ${updated} updated, ${skipped} skipped, ${collectionsImported} collections.`
      );
      return;
    }
    const ok = await runMutation(async () => {
      await libraryService.syncFullLibrary(nextState, prevLib, mode === 'replace');
    });
    if (!ok) {
      setLibrary(prevLib);
      return;
    }
    showToast(
      `Imported: ${added} added, ${updated} updated, ${skipped} skipped, ${collectionsImported} collections.`
    );
  };

  // Optional JSON prompt pack release handlers (Android offline mode)
  const pendingUpdatesCount = useMemo(
    () =>
      IS_ANDROID_OFFLINE
        ? getPendingReleaseCount(availableReleases, installedReleases, dismissedReleaseIds)
        : 0,
    [availableReleases, installedReleases, dismissedReleaseIds]
  );

  const handleCheckForReleases = useCallback(async () => {
    setReleasesLoading(true);
    setReleasesStatusMsg(null);
    try {
      const res = await releaseService.loadAvailableReleases(true);
      setAvailableReleases(res.releases);
      setReleaseSourceMap(res.manifestSourceMap);
      setReleasesRemoteStatus(res.remoteStatus);
      setReleasesLastCheckedAt(res.lastCheckedAt);
      if (res.remoteStatus === 'ok') {
        const pending = getPendingReleaseCount(
          res.releases,
          installedReleases,
          dismissedReleaseIds
        );
        setReleasesStatusMsg(
          pending > 0
            ? `Found ${pending} optional ${pending === 1 ? 'pack' : 'packs'} ready to add.`
            : 'Checked successfully — you have the latest release list.'
        );
      } else if (res.error) {
        setReleasesStatusMsg(res.error);
      }
    } finally {
      setReleasesLoading(false);
    }
  }, [installedReleases, dismissedReleaseIds]);

  const handleInstallRelease = useCallback(
    async (release: PromptPackRelease) => {
      setInstallingReleaseId(release.id);
      try {
        const sourceUrl = releaseSourceMap[release.id] || './packs/releases.json';
        const rawJson = await releaseService.fetchPackJson(release, sourceUrl);
        const merged = mergeReleasePack(library, rawJson);
        if (merged.error) {
          showToast(`Could not add pack: ${merged.error}`);
          return;
        }
        await offlineDb.saveLibrary(merged.nextState);
        setLibrary(merged.nextState);

        const rec: InstalledReleaseRecord = {
          id: release.id,
          version: release.version,
          title: release.title,
          importedAt: new Date().toISOString(),
          addedCount: merged.added,
          skippedCount: merged.skipped,
          source: release.bundled ? 'bundled' : 'online',
        };
        const nextInstalled = [
          rec,
          ...installedReleases.filter((item) => item.id !== release.id),
        ];
        setInstalledReleases(nextInstalled);
        await offlineDb.saveInstalledReleases(nextInstalled);

        const nextDismissed = dismissedReleaseIds.filter((id) => id !== release.id);
        if (nextDismissed.length !== dismissedReleaseIds.length) {
          setDismissedReleaseIds(nextDismissed);
          await offlineDb.saveDismissedReleaseIds(nextDismissed);
        }

        showToast(
          merged.added > 0
            ? `Added ${merged.added} new ${merged.added === 1 ? 'card' : 'cards'} from ${release.title}.`
            : `${release.title} is already in your library (${merged.skipped} skipped).`
        );
      } catch (err) {
        showToast(
          err instanceof Error
            ? `Could not download pack: ${err.message}`
            : 'Could not download pack. Check internet or import JSON file offline.'
        );
      } finally {
        setInstallingReleaseId(null);
      }
    },
    [library, releaseSourceMap, installedReleases, dismissedReleaseIds, showToast]
  );

  const handleDismissRelease = useCallback(
    async (releaseId: string) => {
      const next = Array.from(new Set([...dismissedReleaseIds, releaseId]));
      setDismissedReleaseIds(next);
      await offlineDb.saveDismissedReleaseIds(next);
      showToast('Pack skipped. You can restore it anytime under New Releases.');
    },
    [dismissedReleaseIds, showToast]
  );

  const handleRestoreDismissedReleases = useCallback(async () => {
    setDismissedReleaseIds([]);
    await offlineDb.saveDismissedReleaseIds([]);
  }, []);

  const handleImportReleaseFile = useCallback(
    async (file: File) => {
      try {
        const text = await file.text();
        const merged = mergeReleasePack(library, text);
        if (merged.error) {
          showToast(`Invalid JSON file: ${merged.error}`);
          return;
        }
        await offlineDb.saveLibrary(merged.nextState);
        setLibrary(merged.nextState);

        const rec: InstalledReleaseRecord = {
          id: merged.packId || `file-${Date.now()}`,
          version: merged.packVersion || 'custom',
          title: merged.packTitle || file.name,
          importedAt: new Date().toISOString(),
          addedCount: merged.added,
          skippedCount: merged.skipped,
          source: 'file',
        };
        const nextInstalled = [rec, ...installedReleases.filter((item) => item.id !== rec.id)];
        setInstalledReleases(nextInstalled);
        await offlineDb.saveInstalledReleases(nextInstalled);

        showToast(
          `Imported ${merged.added} new ${merged.added === 1 ? 'card' : 'cards'} (${merged.skipped} already existed).`
        );
      } catch {
        showToast('Could not read the selected JSON file.');
      }
    },
    [library, installedReleases, showToast]
  );

  const markBackupDone = async () => {
    const iso = new Date().toISOString();
    setLibrary((prev) => ({ ...prev, lastBackupAt: iso }));
    setShowBackupReminder(false);
    try {
      await libraryService.recordBackupTimestamp(iso);
    } catch {
      // Local backup timestamp already saved
    }
  };

  const handleCopyCombined = async (text = effectiveCombinedText) => {
    const ok = await copyToClipboard(text);
    showToast(ok ? 'Combined prompt copied.' : 'Could not copy prompt.');
  };

  const handleDownloadMd = (text = effectiveCombinedText) => {
    downloadTextFile('combined-prompt.md', text, 'text/markdown');
    showToast('Downloaded combined-prompt.md');
  };

  const handleLogout = async () => {
    try {
      await libraryService.signOut();
    } catch {
      // Clear local session & encrypted cache even if network fails
    }
    await clearLocalSessionAndCache();
  };

  const handleLogoutAllDevices = async () => {
    try {
      await libraryService.signOutAllDevices();
    } catch {
      // Local session cleared in service fallback
    }
    await clearLocalSessionAndCache();
    showToast('Logged out from all devices.');
  };

  const activeCardIdSet = useMemo(
    () => new Set(activeCards.map((c) => c.id)),
    [activeCards]
  );
  const collectionCardIds =
    route.page === 'collections' && route.collectionId
      ? Array.from(
          new Set(
            (
              library.collections.find((c) => c.id === route.collectionId)?.cardIds ?? []
            ).filter((id) => activeCardIdSet.has(id))
          )
        )
      : [];
  const contextVisibleCount =
    route.page === 'collections' && route.collectionId
      ? collectionCardIds.length
      : visibleCards.length;

  const appShell = (
        <div className="min-h-screen bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface flex flex-col">
          <TopBar
            route={route}
            totalCards={activeCards.length}
            searchQuery={searchQuery}
            onSearchChange={(q) => setSearchQuery(q)}
            theme={theme}
            onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
            onAddCard={() => setCardModal({ mode: 'add' })}
            onOpenImport={() => setIsImportOpen(true)}
            onOpenExport={() => setIsExportOpen(true)}
            onOpenMobileDrawer={() => setIsMobileDrawerOpen(true)}
            onToggleDesktopSidebar={() => setDesktopSidebarOpen((v) => !v)}
            desktopSidebarOpen={desktopSidebarOpen}
            saveStatus={saveStatus}
            saveError={saveError}
            onRetrySave={handleRetrySave}
            onLogout={() => void handleLogout()}
            onLogoutAllDevices={() => setConfirmRequest({ kind: 'logout-all' })}
            isOfflineMode={IS_ANDROID_OFFLINE}
            pendingUpdatesCount={pendingUpdatesCount}
            onOpenUpdates={() => handleNavigate({ page: 'updates' })}
          />

          <div className="flex flex-1 min-h-0">
            <Sidebar
              route={route}
              categories={library.categories}
              collections={library.collections}
              cards={library.cards}
              deletedCount={library.deletedCards.length}
              activeFilter={activeCategoryFilter}
              userEmail={session?.email ?? ''}
              onNavigate={handleNavigate}
              onSelectFilter={(filter) => {
                setActiveCategoryFilter(filter);
                setSelectedIds([]);
              }}
              onCreateCollection={() => setCollectionModal({ mode: 'create' })}
              onOpenManageCategories={(focusSide, focusCategory) =>
                setCategoryModal({ focusSide, focusCategory })
              }
              onDropCardOnCategory={(id, side, cat, sub) =>
                void handleDropCardOnCategory(id, side, cat, sub)
              }
              onReorderCategory={(side, dragged, target) =>
                void handleReorderCategory(side, dragged, target)
              }
              onLogout={() => void handleLogout()}
              onLogoutAllDevices={() => setConfirmRequest({ kind: 'logout-all' })}
              isMobileDrawerOpen={isMobileDrawerOpen}
              onCloseMobileDrawer={() => setIsMobileDrawerOpen(false)}
              desktopOpen={desktopSidebarOpen}
              isOfflineMode={IS_ANDROID_OFFLINE}
              pendingUpdatesCount={pendingUpdatesCount}
            />

            <main
              className={`flex-1 min-w-0 p-3 sm:p-4 lg:p-6 safe-x ${
                selectedIds.length > 0 ? 'pb-28' : 'pb-12'
              }`}
            >
              {route.page === 'cards' && (
                <CardsPage
                  loading={libraryLoading}
                  loadError={loadError}
                  onRetryLoad={() => void loadLibrary()}
                  totalCards={activeCards.length}
                  visibleCards={visibleCards}
                  selectedIds={selectedIds}
                  searchQuery={searchQuery}
                  sideFilter={sideFilter}
                  typeFilter={typeFilter}
                  activeCategoryFilter={activeCategoryFilter}
                  viewMode={viewMode}
                  lastBackupAt={library.lastBackupAt}
                  showBackupReminder={showBackupReminder}
                  onDismissBackupReminder={() => setShowBackupReminder(false)}
                  onOpenExport={() => setIsExportOpen(true)}
                  onOpenImport={() => setIsImportOpen(true)}
                  onAddCard={() => setCardModal({ mode: 'add' })}
                  onTypeFilterChange={(t) => {
                    setTypeFilter(t);
                    setSelectedIds([]);
                  }}
                  onViewModeChange={setViewMode}
                  onClearFilters={() => {
                    setSearchQuery('');
                    setSideFilter('all');
                    setTypeFilter('all');
                    setActiveCategoryFilter(null);
                  }}
                  onToggleSelectAllVisible={handleToggleSelectAllVisible}
                  onToggleSelect={toggleSelect}
                  onEditCard={(card) => setCardModal({ mode: 'edit', card })}
                  onDuplicateCard={(id) => void handleDuplicateCard(id)}
                  onMoveCard={(card) => setMoveModalCardIds([card.id])}
                  onAddToCollection={(card) =>
                    setAddToColModal({ cardIds: [card.id], cardLabel: card.label })
                  }
                  onDeleteCard={(id) => {
                    const card = library.cards.find((c) => c.id === id);
                    setConfirmRequest({
                      kind: 'soft-delete-cards',
                      cardIds: [id],
                      title: 'Delete card?',
                      label: card?.label,
                    });
                  }}
                  onDragDropCard={(dragged, target) =>
                    void handleDragDropCard(dragged, target)
                  }
                />
              )}

              {route.page === 'collections' && (
                <CollectionsPage
                  collections={library.collections}
                  activeCollectionId={route.collectionId}
                  cards={library.cards}
                  selectedIds={selectedIds}
                  viewMode={viewMode}
                  onOpenCollection={(id) =>
                    handleNavigate({ page: 'collections', collectionId: id })
                  }
                  onCreateCollection={() => setCollectionModal({ mode: 'create' })}
                  onEditCollection={(collection) =>
                    setCollectionModal({ mode: 'edit', collection })
                  }
                  onDeleteCollection={(collection) =>
                    setConfirmRequest({ kind: 'delete-collection', collection })
                  }
                  onToggleSelect={toggleSelect}
                  onRemoveFromCollection={(cardId, collectionId) =>
                    void handleRemoveFromCollection(cardId, collectionId)
                  }
                  onGoToCards={() => handleNavigate({ page: 'cards' })}
                />
              )}

              {route.page === 'deleted' && (
                <DeletedPage
                  deletedCards={library.deletedCards}
                  onRestore={(cardId) => void handleRestoreCard(cardId)}
                  onDeleteForever={(card) =>
                    setConfirmRequest({ kind: 'delete-forever', card })
                  }
                  onEmptyAll={() =>
                    setConfirmRequest({
                      kind: 'empty-trash',
                      count: library.deletedCards.length,
                    })
                  }
                  onGoToCards={() => handleNavigate({ page: 'cards' })}
                />
              )}

              {IS_ANDROID_OFFLINE && route.page === 'updates' && (
                <UpdatesPage
                  releases={availableReleases}
                  installedReleases={installedReleases}
                  dismissedIds={dismissedReleaseIds}
                  loading={releasesLoading}
                  remoteStatus={releasesRemoteStatus}
                  statusMessage={releasesStatusMsg}
                  lastCheckedAt={releasesLastCheckedAt}
                  installingReleaseId={installingReleaseId}
                  totalCards={activeCards.length}
                  onCheckForUpdates={() => void handleCheckForReleases()}
                  onInstallRelease={(rel) => void handleInstallRelease(rel)}
                  onDismissRelease={(id) => void handleDismissRelease(id)}
                  onRestoreDismissed={() => void handleRestoreDismissedReleases()}
                  onImportJsonFile={(file) => void handleImportReleaseFile(file)}
                  onGoToCards={() => handleNavigate({ page: 'cards' })}
                />
              )}
            </main>

            {isPreviewOpen && selectedIds.length > 0 && (
              <CombinedPromptPanel
                selectedCards={selectedCards}
                combinedText={effectiveCombinedText}
                isEdited={editedCombinedText !== null}
                onChangeText={setEditedCombinedText}
                onResetText={() => setEditedCombinedText(null)}
                onReorder={(from, to) => {
                  setEditedCombinedText(null);
                  setSelectedIds((prev) => moveItemInArray(prev, from, to));
                }}
                onCopy={(text) => void handleCopyCombined(text)}
                onDownloadMd={handleDownloadMd}
                onClose={() => setIsPreviewOpen(false)}
              />
            )}
          </div>

          {route.page !== 'deleted' && route.page !== 'updates' && (
            <SelectionBar
              selectedCount={selectedIds.length}
              visibleCount={contextVisibleCount}
              inCollectionView={route.page === 'collections' && Boolean(route.collectionId)}
              onSelectAllVisible={
                route.page === 'collections' && route.collectionId
                  ? () => setSelectedIds([...collectionCardIds])
                  : handleToggleSelectAllVisible
              }
              onClearSelection={() => {
                setSelectedIds([]);
                setEditedCombinedText(null);
                setIsPreviewOpen(false);
              }}
              onOpenPreview={() => setIsPreviewOpen(true)}
              onCopyCombined={() => void handleCopyCombined()}
              onExportMd={() => handleDownloadMd()}
              onOpenMoveSelected={() => setMoveModalCardIds([...selectedIds])}
              onAddSelectedToCollection={() => setAddToColModal({ cardIds: [...selectedIds] })}
              onChangeTypeSelected={(t) => void handleChangeTypeSelected(t)}
              onDeleteSelected={() =>
                setConfirmRequest({
                  kind: 'soft-delete-cards',
                  cardIds: [...selectedIds],
                  title:
                    selectedIds.length === 1
                      ? 'Delete card?'
                      : `Delete ${selectedIds.length} cards?`,
                })
              }
            />
          )}

          {/* Modals */}
          {cardModal && (
            <CardModal
              mode={cardModal.mode}
              initialCard={cardModal.card}
              categories={library.categories}
              defaultSide={sideFilter === 'backend' ? 'backend' : 'frontend'}
              onSave={handleSaveCard}
              onClose={() => setCardModal(null)}
            />
          )}

          {categoryModal && (
            <CategoryModal
              categories={library.categories}
              cards={library.cards}
              initialSide={categoryModal.focusSide}
              initialCategory={categoryModal.focusCategory}
              onAddCategory={handleAddCategory}
              onRenameCategory={handleRenameCategory}
              onDeleteCategory={handleDeleteCategory}
              onReorderCategory={handleReorderCategory}
              onAddSubCategory={handleAddSubCategory}
              onRenameSubCategory={handleRenameSubCategory}
              onDeleteSubCategory={handleDeleteSubCategory}
              onClose={() => setCategoryModal(null)}
            />
          )}

          {collectionModal && (
            <CollectionModal
              mode={collectionModal.mode}
              initialCollection={collectionModal.collection}
              onSave={handleSaveCollection}
              onClose={() => setCollectionModal(null)}
            />
          )}

          {addToColModal && (
            <SaveToCollectionModal
              cardIds={addToColModal.cardIds}
              cardLabel={addToColModal.cardLabel}
              collections={library.collections}
              onSaveSingle={handleSetCardCollections}
              onSaveMultiple={handleAddCardsToCollections}
              onRequestCreateCollection={() => {
                const returnIds = addToColModal.cardIds;
                setAddToColModal(null);
                setCollectionModal({ mode: 'create', returnToAddCardIds: returnIds });
              }}
              onClose={() => setAddToColModal(null)}
            />
          )}

          {moveModalCardIds && (
            <MoveCardsModal
              count={moveModalCardIds.length}
              categories={library.categories}
              initialSide={
                library.cards.find((c) => c.id === moveModalCardIds[0])?.side ?? 'frontend'
              }
              initialCategory={library.cards.find((c) => c.id === moveModalCardIds[0])?.category}
              initialSubCategory={
                library.cards.find((c) => c.id === moveModalCardIds[0])?.subCategory
              }
              onMove={handleMoveCards}
              onClose={() => setMoveModalCardIds(null)}
            />
          )}

          {isExportOpen && (
            <BulkExportModal
              categories={library.categories}
              cards={library.cards}
              collections={library.collections}
              selectedIds={selectedIds}
              lastBackupAt={library.lastBackupAt}
              onCopyJson={async (json) => {
                const ok = await copyToClipboard(json);
                if (ok) await markBackupDone();
                showToast(ok ? 'Backup JSON copied.' : 'Could not copy JSON.');
              }}
              onDownloadJson={async (filename, json) => {
                downloadTextFile(filename, json, 'application/json');
                await markBackupDone();
                showToast(`Downloaded ${filename}`);
              }}
              onClose={() => setIsExportOpen(false)}
            />
          )}

          {isImportOpen && (
            <BulkImportModal
              existingCards={library.cards}
              onCopySample={async () => {
                const ok = await copyToClipboard(
                  JSON.stringify(SAMPLE_IMPORT_BACKUP, null, 2)
                );
                showToast(ok ? 'Sample backup JSON copied.' : 'Could not copy sample.');
              }}
              onImport={handleImport}
              onClose={() => setIsImportOpen(false)}
            />
          )}

          {confirmRequest?.kind === 'soft-delete-cards' && (
            <ConfirmDeleteModal
              title={confirmRequest.title}
              message={
                confirmRequest.label ? (
                  <>
                    Move <strong>{confirmRequest.label}</strong> to Deleted?
                  </>
                ) : (
                  <>
                    Move <strong>{confirmRequest.cardIds.length} cards</strong> to Deleted?
                  </>
                )
              }
              note="Deleted cards stay in the Deleted page for 30 days and can be restored anytime."
              confirmLabel="Move to Deleted"
              onCancel={() => setConfirmRequest(null)}
              onConfirm={async () => {
                const ids = confirmRequest.cardIds;
                setConfirmRequest(null);
                await executeSoftDeleteCards(ids);
              }}
            />
          )}

          {confirmRequest?.kind === 'delete-collection' && (
            <ConfirmDeleteModal
              title="Delete collection?"
              message={
                <>
                  Delete collection <strong>{confirmRequest.collection.title}</strong>?
                </>
              }
              note={
                confirmRequest.collection.cardIds.length > 0
                  ? `Contains ${confirmRequest.collection.cardIds.length} cards.`
                  : 'This collection is empty.'
              }
              warningTitle={
                confirmRequest.collection.cardIds.length > 0
                  ? 'Warning: Move cards to Deleted'
                  : undefined
              }
              warningMessage={
                confirmRequest.collection.cardIds.length > 0 ? (
                  <>
                    Deleting <strong>{confirmRequest.collection.title}</strong> will also move{' '}
                    <strong>all {confirmRequest.collection.cardIds.length} saved cards</strong>{' '}
                    to the <strong>Deleted</strong> page (recoverable for 30 days).
                  </>
                ) : undefined
              }
              warningConfirmLabel="Delete collection & move cards"
              onCancel={() => setConfirmRequest(null)}
              onConfirm={async () => {
                const col = confirmRequest.collection;
                setConfirmRequest(null);
                await handleDeleteCollection(col);
              }}
            />
          )}

          {confirmRequest?.kind === 'delete-forever' && (
            <ConfirmDeleteModal
              title="Delete card forever?"
              message={
                <>
                  Permanently delete <strong>{confirmRequest.card.label}</strong>?
                </>
              }
              note="This cannot be undone."
              confirmLabel="Delete forever"
              onCancel={() => setConfirmRequest(null)}
              onConfirm={async () => {
                const card = confirmRequest.card;
                setConfirmRequest(null);
                await handleDeleteForever(card);
              }}
            />
          )}

          {confirmRequest?.kind === 'empty-trash' && (
            <ConfirmDeleteModal
              title="Empty all deleted cards?"
              message={
                <>
                  Permanently delete all <strong>{confirmRequest.count}</strong> cards in Trash?
                </>
              }
              note="This cannot be undone."
              confirmLabel="Empty all forever"
              onCancel={() => setConfirmRequest(null)}
              onConfirm={async () => {
                setConfirmRequest(null);
                await handleEmptyTrash();
              }}
            />
          )}

          {confirmRequest?.kind === 'logout-all' && (
            <ConfirmDeleteModal
              title="Logout all devices?"
              message="This will end your session on every phone, tablet, and browser where you are signed in."
              confirmLabel="Logout all devices"
              onCancel={() => setConfirmRequest(null)}
              onConfirm={async () => {
                setConfirmRequest(null);
                await handleLogoutAllDevices();
              }}
            />
          )}

          {toastMessage && (
            <Toast
              message={toastMessage}
              actionLabel={undoEntry?.message}
              onAction={
                undoEntry
                  ? () => {
                      const fn = undoEntry.undo;
                      dismissToast();
                      void fn();
                    }
                  : undefined
              }
              onDismiss={dismissToast}
              hasSelectionBar={
                selectedIds.length > 0 && route.page !== 'deleted' && route.page !== 'updates'
              }
            />
          )}
        </div>
  );

  return (
    <ErrorBoundary fallbackTitle="Prompt Card encountered an error">
      {IS_ANDROID_OFFLINE ? (
        appShell
      ) : (
        <AuthGate
          loading={authLoading}
          session={session}
          onAuthenticated={() => {
            void (async () => {
              const s = await libraryService.getSession();
              if (!s) return;
              await clearSecureLibraryCache();
              const fresh = createSessionMeta(s.userId, Date.now(), s.expiresAt);
              sessionMetaRef.current = fresh;
              saveSessionMeta(fresh);
              setSession(s);
              navigateToRoute({ page: 'cards' }, true);
            })();
          }}
        >
          {appShell}
        </AuthGate>
      )}
    </ErrorBoundary>
  );
}
