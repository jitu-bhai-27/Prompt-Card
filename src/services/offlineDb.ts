import type { InstalledReleaseRecord, LibraryState } from '../types';
import { normalizeCategories } from '../features/categories/categoryLogic';
import { normalizeOrder } from '../features/cards/cardLogic';
import { normalizeCollections } from '../features/collections/collectionLogic';
import { purgeExpiredTrash } from '../features/trash/trashLogic';

const DB_NAME = 'prompt-card-offline-db';
const DB_VERSION = 1;
const STORE_KV = 'kv';

const KEY_LIBRARY = 'library:v1';
const KEY_RELEASES = 'releases:installed:v1';
const KEY_DISMISSED = 'releases:dismissed:v1';
const KEY_INITIALIZED = 'library:initialized:v1';

const FALLBACK_PREFIX = 'prompt-card-offline:';

export interface OfflineMetaState {
  initialized: boolean;
  installedReleases: InstalledReleaseRecord[];
  dismissedReleaseIds: string[];
}

function emptyLibrary(): LibraryState {
  return {
    categories: [],
    cards: [],
    deletedCards: [],
    collections: [],
    lastBackupAt: null,
  };
}

function openDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_KV)) {
          db.createObjectStore(STORE_KV);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function kvGet<T>(key: string): Promise<T | undefined> {
  const db = await openDb();
  if (db) {
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(STORE_KV, 'readonly');
        const req = tx.objectStore(STORE_KV).get(key);
        req.onsuccess = () => {
          db.close();
          resolve(req.result as T | undefined);
        };
        req.onerror = () => {
          db.close();
          resolve(undefined);
        };
      } catch {
        db.close();
        resolve(undefined);
      }
    });
  }
  try {
    const raw = window.localStorage.getItem(`${FALLBACK_PREFIX}${key}`);
    return raw ? (JSON.parse(raw) as T) : undefined;
  } catch {
    return undefined;
  }
}

async function kvSet<T>(key: string, value: T): Promise<void> {
  const db = await openDb();
  if (db) {
    return new Promise((resolve, reject) => {
      try {
        const tx = db.transaction(STORE_KV, 'readwrite');
        const req = tx.objectStore(STORE_KV).put(value, key);
        tx.oncomplete = () => {
          db.close();
          resolve();
        };
        tx.onerror = () => {
          db.close();
          reject(tx.error ?? new Error('Failed to write offline database.'));
        };
        req.onerror = () => {
          // handled by tx.onerror
        };
      } catch (err) {
        db.close();
        reject(err instanceof Error ? err : new Error('Offline storage unavailable.'));
      }
    });
  }
  window.localStorage.setItem(`${FALLBACK_PREFIX}${key}`, JSON.stringify(value));
}

function sanitizeLibrary(raw: LibraryState | undefined): LibraryState {
  if (!raw || !Array.isArray(raw.cards)) return emptyLibrary();
  const categories = Array.isArray(raw.categories) ? normalizeCategories(raw.categories) : [];
  const cards = normalizeOrder(raw.cards.filter((c) => !c.deletedAt));
  const activeIds = new Set(cards.map((c) => c.id));
  const deletedCards = Array.isArray(raw.deletedCards)
    ? purgeExpiredTrash(raw.deletedCards).sort(
        (a, b) => Date.parse(b.deletedAt ?? '') - Date.parse(a.deletedAt ?? '')
      )
    : [];
  const collections = Array.isArray(raw.collections)
    ? normalizeCollections(raw.collections, activeIds)
    : [];

  return {
    categories,
    cards,
    deletedCards,
    collections,
    lastBackupAt: typeof raw.lastBackupAt === 'string' ? raw.lastBackupAt : null,
  };
}

export const offlineDb = {
  async loadLibrary(): Promise<LibraryState> {
    const raw = await kvGet<LibraryState>(KEY_LIBRARY);
    return sanitizeLibrary(raw);
  },

  async saveLibrary(state: LibraryState): Promise<void> {
    await kvSet<LibraryState>(KEY_LIBRARY, sanitizeLibrary(state));
  },

  async loadMeta(): Promise<OfflineMetaState> {
    const [initialized, installed, dismissed] = await Promise.all([
      kvGet<boolean>(KEY_INITIALIZED),
      kvGet<InstalledReleaseRecord[]>(KEY_RELEASES),
      kvGet<string[]>(KEY_DISMISSED),
    ]);
    return {
      initialized: Boolean(initialized),
      installedReleases: Array.isArray(installed) ? installed : [],
      dismissedReleaseIds: Array.isArray(dismissed) ? dismissed : [],
    };
  },

  async markInitialized(): Promise<void> {
    await kvSet<boolean>(KEY_INITIALIZED, true);
  },

  async saveInstalledReleases(records: InstalledReleaseRecord[]): Promise<void> {
    await kvSet<InstalledReleaseRecord[]>(KEY_RELEASES, records);
  },

  async saveDismissedReleaseIds(ids: string[]): Promise<void> {
    await kvSet<string[]>(KEY_DISMISSED, Array.from(new Set(ids)));
  },
};
