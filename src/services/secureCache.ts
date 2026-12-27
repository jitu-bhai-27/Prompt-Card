import type { LibraryState } from '../types';
import { SESSION_MAX_AGE_MS } from '../features/auth/sessionPolicy';

const DB_NAME = 'prompt-card-secure-cache';
const DB_VERSION = 1;
const STORE_NAME = 'kv';
const KEY_ENTRY = 'session-crypto-key';
const DATA_ENTRY = 'library-encrypted';
const PREVIEW_STORAGE_KEY = 'prompt-cards:v1:preview';
const CACHE_SCHEMA_VERSION = 1;

interface EncryptedCacheRecord {
  version: number;
  userId: string;
  cachedAt: number;
  expiresAt: number;
  iv: Uint8Array<ArrayBuffer>;
  ciphertext: ArrayBuffer;
}

function isSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.indexedDB !== 'undefined' &&
    typeof window.crypto !== 'undefined' &&
    typeof window.crypto.subtle !== 'undefined'
  );
}

function openCacheDb(): Promise<IDBDatabase | null> {
  if (!isSupported()) return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

function idbGet<T>(db: IDBDatabase, key: string): Promise<T | null> {
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(key);
      req.onsuccess = () => resolve((req.result as T | undefined) ?? null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

function idbPut(db: IDBDatabase, key: string, value: unknown): Promise<boolean> {
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(value, key);
      req.onsuccess = () => resolve(true);
      req.onerror = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

function idbClear(db: IDBDatabase): Promise<void> {
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.clear();
      req.onsuccess = () => resolve();
      req.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

async function getOrCreateSessionKey(db: IDBDatabase): Promise<CryptoKey | null> {
  const existing = await idbGet<CryptoKey>(db, KEY_ENTRY);
  if (existing && existing.type === 'secret') {
    return existing;
  }
  try {
    // Non-extractable AES-GCM-256 key stored directly inside origin-isolated IndexedDB.
    const key = await window.crypto.subtle.generateKey(
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt', 'decrypt']
    );
    const saved = await idbPut(db, KEY_ENTRY, key);
    return saved ? key : null;
  } catch {
    return null;
  }
}

function isValidLibraryShape(value: unknown): value is LibraryState {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<LibraryState>;
  return (
    Array.isArray(candidate.categories) &&
    Array.isArray(candidate.cards) &&
    Array.isArray(candidate.deletedCards) &&
    Array.isArray(candidate.collections)
  );
}

/**
 * Encrypts and stores the signed-in user's library in IndexedDB.
 * Automatically bounded by the active session's 24-hour expiry timestamp.
 */
export async function writeSecureLibraryCache(
  userId: string,
  library: LibraryState,
  expiresAt: number
): Promise<void> {
  if (!userId || !isSupported()) return;
  const nowMs = Date.now();
  const boundedExpiry = Math.min(expiresAt, nowMs + SESSION_MAX_AGE_MS);
  if (boundedExpiry <= nowMs) return;

  const db = await openCacheDb();
  if (!db) return;
  try {
    const key = await getOrCreateSessionKey(db);
    if (!key) return;

    const iv = window.crypto.getRandomValues(new Uint8Array(12));
    const encoded = new TextEncoder().encode(JSON.stringify(library));
    const ciphertext = await window.crypto.subtle.encrypt(
      { name: 'AES-GCM', iv },
      key,
      encoded
    );

    const record: EncryptedCacheRecord = {
      version: CACHE_SCHEMA_VERSION,
      userId,
      cachedAt: nowMs,
      expiresAt: boundedExpiry,
      iv,
      ciphertext,
    };
    await idbPut(db, DATA_ENTRY, record);
  } catch {
    // Cache failures are non-fatal; live Supabase remains the source of truth.
  } finally {
    db.close();
  }
}

/**
 * Reads and decrypts the cached library ONLY if it belongs to `expectedUserId`,
 * has not expired, and passes AES-GCM integrity verification.
 * Automatically wipes the cache if invalid, expired, or tampered with.
 */
export async function readSecureLibraryCache(
  expectedUserId: string,
  nowMs = Date.now()
): Promise<{ library: LibraryState; cachedAt: number } | null> {
  if (!expectedUserId || !isSupported()) return null;

  const db = await openCacheDb();
  if (!db) return null;
  try {
    const record = await idbGet<EncryptedCacheRecord>(db, DATA_ENTRY);
    if (!record) return null;

    if (
      record.version !== CACHE_SCHEMA_VERSION ||
      record.userId !== expectedUserId ||
      !Number.isFinite(record.expiresAt) ||
      nowMs >= record.expiresAt
    ) {
      await idbClear(db);
      return null;
    }

    const key = await idbGet<CryptoKey>(db, KEY_ENTRY);
    if (!key || key.type !== 'secret') {
      await idbClear(db);
      return null;
    }

    const ivBytes = new Uint8Array(record.iv);
    const plainBuf = await window.crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: ivBytes },
      key,
      record.ciphertext
    );
    const decoded = new TextDecoder().decode(plainBuf);
    const parsed: unknown = JSON.parse(decoded);

    if (!isValidLibraryShape(parsed)) {
      await idbClear(db);
      return null;
    }

    return { library: parsed, cachedAt: record.cachedAt };
  } catch {
    // Tampered or unreadable record -> wipe immediately.
    await idbClear(db);
    return null;
  } finally {
    db.close();
  }
}

/**
 * Immediately destroys both the encrypted library cache and its non-extractable
 * encryption key (called on logout, logout all, 24h expiry, or account switch).
 */
export async function clearSecureLibraryCache(): Promise<void> {
  try {
    window.localStorage.removeItem(PREVIEW_STORAGE_KEY);
    window.localStorage.removeItem('prompt-cards:preview:v1');
  } catch {
    // ignore storage errors
  }

  if (!isSupported()) return;
  const db = await openCacheDb();
  if (!db) return;
  try {
    await idbClear(db);
  } finally {
    db.close();
  }
}
