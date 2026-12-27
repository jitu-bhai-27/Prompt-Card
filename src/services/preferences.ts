import type { BackupData, CategoryRecord, CollectionRecord, PromptCard, ThemeMode, ViewMode } from '../types';
import type { SessionMeta } from '../features/auth/sessionPolicy';
import { normalizeCategories } from '../features/categories/categoryLogic';
import { normalizeOrder } from '../features/cards/cardLogic';
import { normalizeCollections } from '../features/collections/collectionLogic';

const STORAGE_KEY_LEGACY_DATA = 'prompt-cards:v1:data';
const STORAGE_KEY_THEME = 'prompt-cards:v1:theme';
const STORAGE_KEY_VIEW = 'prompt-cards:v1:view';
const STORAGE_KEY_BACKUP_AT = 'prompt-cards:v1:lastBackupAt';
const STORAGE_KEY_SESSION_META = 'prompt-cards:v1:sessionMeta';

export function loadTheme(): ThemeMode {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY_THEME);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // ignore
  }
  return 'light';
}

export function saveTheme(theme: ThemeMode): void {
  try {
    window.localStorage.setItem(STORAGE_KEY_THEME, theme);
  } catch {
    // ignore
  }
}

export function loadViewMode(): ViewMode {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY_VIEW);
    if (saved === 'grid' || saved === 'list') return saved;
  } catch {
    // ignore
  }
  return 'grid';
}

export function saveViewMode(view: ViewMode): void {
  try {
    window.localStorage.setItem(STORAGE_KEY_VIEW, view);
  } catch {
    // ignore
  }
}

export function loadLocalLastBackupAt(): string | null {
  try {
    return window.localStorage.getItem(STORAGE_KEY_BACKUP_AT);
  } catch {
    return null;
  }
}

export function saveLocalLastBackupAt(iso: string): void {
  try {
    window.localStorage.setItem(STORAGE_KEY_BACKUP_AT, iso);
  } catch {
    // ignore
  }
}

export function loadSessionMeta(): SessionMeta | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_SESSION_META);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SessionMeta>;
    if (
      typeof parsed?.userId === 'string' &&
      typeof parsed.loginAt === 'number' &&
      typeof parsed.expiresAt === 'number'
    ) {
      return {
        userId: parsed.userId,
        loginAt: parsed.loginAt,
        expiresAt: parsed.expiresAt,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function saveSessionMeta(meta: SessionMeta): void {
  try {
    window.localStorage.setItem(STORAGE_KEY_SESSION_META, JSON.stringify(meta));
  } catch {
    // ignore
  }
}

export function clearSessionMeta(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY_SESSION_META);
  } catch {
    // ignore
  }
}

/**
 * Reads any legacy browser-only Prompt Cards backup saved in localStorage
 * so the user can export it to JSON before connecting or importing into Supabase.
 */
export function readLegacyLocalBackup(): {
  hasData: boolean;
  cardCount: number;
  categoryCount: number;
  collectionCount: number;
  backup: BackupData | null;
} {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_LEGACY_DATA);
    if (!raw) {
      return { hasData: false, cardCount: 0, categoryCount: 0, collectionCount: 0, backup: null };
    }
    const parsed = JSON.parse(raw) as {
      categories?: CategoryRecord[];
      cards?: PromptCard[];
      collections?: CollectionRecord[];
    };
    if (!parsed || !Array.isArray(parsed.cards)) {
      return { hasData: false, cardCount: 0, categoryCount: 0, collectionCount: 0, backup: null };
    }
    const categories = Array.isArray(parsed.categories)
      ? normalizeCategories(parsed.categories)
      : [];
    const cards = normalizeOrder(parsed.cards);
    const validIds = new Set(cards.map((c) => c.id));
    const collections = Array.isArray(parsed.collections)
      ? normalizeCollections(parsed.collections, validIds)
      : [];

    return {
      hasData: cards.length > 0 || categories.length > 0 || collections.length > 0,
      cardCount: cards.length,
      categoryCount: categories.length,
      collectionCount: collections.length,
      backup: {
        version: 1,
        exportedAt: new Date().toISOString(),
        categories,
        cards,
        collections,
      },
    };
  } catch {
    return { hasData: false, cardCount: 0, categoryCount: 0, collectionCount: 0, backup: null };
  }
}
