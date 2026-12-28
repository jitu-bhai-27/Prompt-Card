import type {
  AuthSession,
  CategoryRecord,
  CollectionRecord,
  LibraryState,
  OtpStepResponse,
  PromptCard,
  Side,
} from '../types';
import {
  isSupabaseConfigured,
  SUPABASE_ANON_KEY,
  SUPABASE_URL,
  supabase,
} from './supabaseClient';
import { normalizeCategories } from '../features/categories/categoryLogic';
import { normalizeOrder } from '../features/cards/cardLogic';
import { normalizeCollections } from '../features/collections/collectionLogic';
import { purgeExpiredTrash } from '../features/trash/trashLogic';
import { loadLocalLastBackupAt, saveLocalLastBackupAt } from './preferences';
import { collectAllPages } from './pagination';
import { IS_ANDROID_OFFLINE } from '../config/appTarget';

const CHUNK_SIZE = 200;

function requireClient() {
  if (!supabase || !isSupabaseConfigured) {
    throw new Error('Supabase is not configured. Check VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.');
  }
  return supabase;
}

function chunkArray<T>(items: T[], size = CHUNK_SIZE): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    out.push(items.slice(i, i + size));
  }
  return out;
}

interface DbCategoryRow {
  side: Side;
  name: string;
  sort_order: number;
  sub_categories: string[] | null;
}

interface DbCardRow {
  id: string;
  label: string;
  prompt: string;
  effect: string;
  side: Side;
  type: PromptCard['type'];
  category: string;
  sub_category: string;
  sort_order: number;
  deleted_at: string | null;
}

interface DbCollectionRow {
  id: string;
  title: string;
  description: string;
  sort_order: number;
}

interface DbCollectionCardRow {
  collection_id: string;
  card_id: string;
}

function mapSession(
  raw: {
    user: { id: string; email?: string };
    access_token: string;
    refresh_token: string;
    expires_at?: number;
  } | null
): AuthSession | null {
  if (!raw || !raw.user?.id || !raw.user?.email) return null;
  return {
    userId: raw.user.id,
    email: raw.user.email,
    accessToken: raw.access_token,
    refreshToken: raw.refresh_token,
    expiresAt:
      typeof raw.expires_at === 'number' && Number.isFinite(raw.expires_at)
        ? raw.expires_at * 1000
        : undefined,
  };
}

/**
 * Single data service layer: UI components never call Supabase directly.
 */
export const libraryService = {
  isConfigured(): boolean {
    if (IS_ANDROID_OFFLINE) return false;
    return isSupabaseConfigured;
  },

  async getSession(): Promise<AuthSession | null> {
    if (!supabase) return null;
    const { data, error } = await supabase.auth.getSession();
    if (error) return null;
    return mapSession(data.session);
  },

  onAuthStateChange(cb: (session: AuthSession | null) => void): () => void {
    if (!supabase) return () => {};
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      cb(mapSession(session));
    });
    return () => data.subscription.unsubscribe();
  },

  async callAuthOtp(
    action: 'send' | 'verify',
    email: string,
    token?: string
  ): Promise<OtpStepResponse> {
    if (!isSupabaseConfigured) {
      return { ok: false, error: 'Supabase is not configured yet.' };
    }
    const endpoint = `${SUPABASE_URL.replace(/\/$/, '')}/functions/v1/auth-otp`;
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: SUPABASE_ANON_KEY,
        },
        body: JSON.stringify({
          action,
          email: email.trim().toLowerCase(),
          token: token ? token.trim() : undefined,
        }),
      });
      const data = (await response.json()) as OtpStepResponse;
      if (!response.ok) {
        return {
          ok: false,
          error: data.error || 'Authentication failed. Please try again.',
          lockedSeconds: data.lockedSeconds,
          resendWaitSeconds: data.resendWaitSeconds,
        };
      }
      if (action === 'verify' && data.session) {
        const client = requireClient();
        const { error: setErr } = await client.auth.setSession({
          access_token: data.session.access_token,
          refresh_token: data.session.refresh_token,
        });
        if (setErr) {
          return { ok: false, error: 'Could not start session. Please try again.' };
        }
      }
      return data;
    } catch {
      return { ok: false, error: 'Network error. Please check your connection and retry.' };
    }
  },

  async signOut(): Promise<void> {
    if (!supabase) return;
    await supabase.auth.signOut({ scope: 'local' });
  },

  async signOutAllDevices(): Promise<void> {
    if (!supabase) return;
    const { error } = await supabase.auth.signOut({ scope: 'global' });
    if (error) {
      // Fallback: ensure local session is cleared too
      await supabase.auth.signOut({ scope: 'local' });
      throw error;
    }
  },

  async fetchLibrary(): Promise<LibraryState> {
    const client = requireClient();

    const [catRows, cardRows, colRows, joinRows, metaRes] = await Promise.all([
      collectAllPages<DbCategoryRow>(async (from, to) => {
        const { data, error } = await client
          .from('categories')
          .select('side, name, sort_order, sub_categories')
          .order('sort_order', { ascending: true })
          .order('side', { ascending: true })
          .order('name', { ascending: true })
          .range(from, to);
        if (error) throw new Error(error.message);
        return (data ?? []) as DbCategoryRow[];
      }),
      collectAllPages<DbCardRow>(async (from, to) => {
        const { data, error } = await client
          .from('cards')
          .select('id, label, prompt, effect, side, type, category, sub_category, sort_order, deleted_at')
          .order('sort_order', { ascending: true })
          .order('id', { ascending: true })
          .range(from, to);
        if (error) throw new Error(error.message);
        return (data ?? []) as DbCardRow[];
      }),
      collectAllPages<DbCollectionRow>(async (from, to) => {
        const { data, error } = await client
          .from('collections')
          .select('id, title, description, sort_order')
          .order('sort_order', { ascending: true })
          .order('id', { ascending: true })
          .range(from, to);
        if (error) throw new Error(error.message);
        return (data ?? []) as DbCollectionRow[];
      }),
      collectAllPages<DbCollectionCardRow>(async (from, to) => {
        const { data, error } = await client
          .from('collection_cards')
          .select('collection_id, card_id')
          .order('collection_id', { ascending: true })
          .order('card_id', { ascending: true })
          .range(from, to);
        if (error) throw new Error(error.message);
        return (data ?? []) as DbCollectionCardRow[];
      }),
      client.from('library_meta').select('key, value').eq('key', 'last_backup_at').maybeSingle(),
    ]);

    const categories: CategoryRecord[] = normalizeCategories(
      catRows.map((row) => ({
        side: row.side,
        name: row.name,
        order: row.sort_order,
        subCategories: Array.isArray(row.sub_categories) ? row.sub_categories : [],
      }))
    );

    const allCards: PromptCard[] = cardRows.map((row) => ({
      id: row.id,
      label: row.label,
      prompt: row.prompt,
      effect: row.effect ?? '',
      side: row.side,
      type: row.type,
      category: row.category,
      subCategory: row.sub_category,
      order: row.sort_order,
      deletedAt: row.deleted_at,
    }));

    const activeCards = normalizeOrder(allCards.filter((c) => !c.deletedAt));
    const deletedCards = purgeExpiredTrash(allCards.filter((c) => Boolean(c.deletedAt))).sort(
      (a, b) => Date.parse(b.deletedAt ?? '') - Date.parse(a.deletedAt ?? '')
    );

    const activeIds = new Set(activeCards.map((c) => c.id));
    const colCardMap = new Map<string, string[]>();
    for (const row of joinRows) {
      if (!activeIds.has(row.card_id)) continue;
      const list = colCardMap.get(row.collection_id) ?? [];
      list.push(row.card_id);
      colCardMap.set(row.collection_id, list);
    }

    const collections: CollectionRecord[] = normalizeCollections(
      colRows.map((row) => ({
        id: row.id,
        title: row.title,
        description: row.description ?? '',
        cardIds: colCardMap.get(row.id) ?? [],
        order: row.sort_order,
      })),
      activeIds
    );

    const remoteBackupAt =
      metaRes.data && typeof metaRes.data.value === 'string' && metaRes.data.value.trim()
        ? metaRes.data.value.trim()
        : null;

    return {
      categories,
      cards: activeCards,
      deletedCards,
      collections,
      lastBackupAt: remoteBackupAt ?? loadLocalLastBackupAt(),
    };
  },

  async upsertCard(card: PromptCard): Promise<void> {
    if (IS_ANDROID_OFFLINE) return;
    const client = requireClient();
    const { error } = await client.from('cards').upsert({
      id: card.id,
      label: card.label,
      prompt: card.prompt,
      effect: card.effect,
      side: card.side,
      type: card.type,
      category: card.category,
      sub_category: card.subCategory,
      sort_order: card.order,
      deleted_at: card.deletedAt ?? null,
      updated_at: new Date().toISOString(),
    });
    if (error) throw new Error(error.message);
  },

  async upsertCards(cards: PromptCard[]): Promise<void> {
    if (IS_ANDROID_OFFLINE) return;
    if (cards.length === 0) return;
    const client = requireClient();
    const nowIso = new Date().toISOString();
    for (const chunk of chunkArray(cards)) {
      const { error } = await client.from('cards').upsert(
        chunk.map((card) => ({
          id: card.id,
          label: card.label,
          prompt: card.prompt,
          effect: card.effect,
          side: card.side,
          type: card.type,
          category: card.category,
          sub_category: card.subCategory,
          sort_order: card.order,
          deleted_at: card.deletedAt ?? null,
          updated_at: nowIso,
        }))
      );
      if (error) throw new Error(error.message);
    }
  },

  async softDeleteCards(cardIds: string[], deletedAtIso: string): Promise<void> {
    if (IS_ANDROID_OFFLINE) return;
    if (cardIds.length === 0) return;
    const client = requireClient();
    for (const chunk of chunkArray(cardIds)) {
      const { error: cardErr } = await client
        .from('cards')
        .update({ deleted_at: deletedAtIso, updated_at: deletedAtIso })
        .in('id', chunk);
      if (cardErr) throw new Error(cardErr.message);
      const { error: joinErr } = await client
        .from('collection_cards')
        .delete()
        .in('card_id', chunk);
      if (joinErr) throw new Error(joinErr.message);
    }
  },

  async deleteCardsForever(cardIds: string[]): Promise<void> {
    if (IS_ANDROID_OFFLINE) return;
    if (cardIds.length === 0) return;
    const client = requireClient();
    for (const chunk of chunkArray(cardIds)) {
      const { error } = await client.from('cards').delete().in('id', chunk);
      if (error) throw new Error(error.message);
    }
  },

  async emptyTrash(): Promise<void> {
    if (IS_ANDROID_OFFLINE) return;
    const client = requireClient();
    const { error } = await client.from('cards').delete().not('deleted_at', 'is', null);
    if (error) throw new Error(error.message);
  },

  async syncCategories(categories: CategoryRecord[], previous: CategoryRecord[]): Promise<void> {
    if (IS_ANDROID_OFFLINE) return;
    const client = requireClient();
    const nowIso = new Date().toISOString();

    const nextKeys = new Set(categories.map((c) => `${c.side}::${c.name}`));
    const removed = previous.filter((c) => !nextKeys.has(`${c.side}::${c.name}`));

    for (const rem of removed) {
      const { error } = await client
        .from('categories')
        .delete()
        .eq('side', rem.side)
        .eq('name', rem.name);
      if (error) throw new Error(error.message);
    }

    if (categories.length > 0) {
      const { error } = await client.from('categories').upsert(
        categories.map((cat) => ({
          side: cat.side,
          name: cat.name,
          sort_order: cat.order,
          sub_categories: cat.subCategories,
          updated_at: nowIso,
        }))
      );
      if (error) throw new Error(error.message);
    }
  },

  async upsertCollection(collection: CollectionRecord): Promise<void> {
    if (IS_ANDROID_OFFLINE) return;
    const client = requireClient();
    const { error } = await client.from('collections').upsert({
      id: collection.id,
      title: collection.title,
      description: collection.description,
      sort_order: collection.order,
      updated_at: new Date().toISOString(),
    });
    if (error) throw new Error(error.message);
  },

  async deleteCollection(collectionId: string): Promise<void> {
    if (IS_ANDROID_OFFLINE) return;
    const client = requireClient();
    const { error } = await client.from('collections').delete().eq('id', collectionId);
    if (error) throw new Error(error.message);
  },

  async setCardCollections(cardId: string, collectionIds: string[]): Promise<void> {
    if (IS_ANDROID_OFFLINE) return;
    const client = requireClient();
    const { error: delErr } = await client
      .from('collection_cards')
      .delete()
      .eq('card_id', cardId);
    if (delErr) throw new Error(delErr.message);

    if (collectionIds.length > 0) {
      const { error: insErr } = await client.from('collection_cards').insert(
        collectionIds.map((colId) => ({ collection_id: colId, card_id: cardId }))
      );
      if (insErr) throw new Error(insErr.message);
    }
  },

  async addCardsToCollections(cardIds: string[], collectionIds: string[]): Promise<void> {
    if (IS_ANDROID_OFFLINE) return;
    if (cardIds.length === 0 || collectionIds.length === 0) return;
    const client = requireClient();
    const rows: { collection_id: string; card_id: string }[] = [];
    for (const colId of collectionIds) {
      for (const cardId of cardIds) {
        rows.push({ collection_id: colId, card_id: cardId });
      }
    }
    for (const chunk of chunkArray(rows)) {
      const { error } = await client
        .from('collection_cards')
        .upsert(chunk, { onConflict: 'collection_id,card_id' });
      if (error) throw new Error(error.message);
    }
  },

  async removeCardFromCollection(cardId: string, collectionId: string): Promise<void> {
    if (IS_ANDROID_OFFLINE) return;
    const client = requireClient();
    const { error } = await client
      .from('collection_cards')
      .delete()
      .eq('collection_id', collectionId)
      .eq('card_id', cardId);
    if (error) throw new Error(error.message);
  },

  /**
   * Persists a full library state after bulk import (merge or replace).
   */
  async syncFullLibrary(nextState: LibraryState, previousState: LibraryState, replaceAll: boolean): Promise<void> {
    if (IS_ANDROID_OFFLINE) return;
    const client = requireClient();

    if (replaceAll) {
      const keepIds = new Set(nextState.cards.map((c) => c.id));
      const deletedActiveIds = previousState.cards
        .filter((c) => !keepIds.has(c.id))
        .map((c) => c.id);
      if (deletedActiveIds.length > 0) {
        await this.softDeleteCards(deletedActiveIds, new Date().toISOString());
      }
      const nextColIds = new Set(nextState.collections.map((c) => c.id));
      for (const oldCol of previousState.collections) {
        if (!nextColIds.has(oldCol.id)) {
          await this.deleteCollection(oldCol.id);
        }
      }
    }

    await this.syncCategories(nextState.categories, previousState.categories);
    await this.upsertCards(nextState.cards);

    if (nextState.collections.length > 0) {
      const { error: colErr } = await client.from('collections').upsert(
        nextState.collections.map((col, idx) => ({
          id: col.id,
          title: col.title,
          description: col.description,
          sort_order: idx,
          updated_at: new Date().toISOString(),
        }))
      );
      if (colErr) throw new Error(colErr.message);

      // Refresh collection_cards memberships
      const colIds = nextState.collections.map((c) => c.id);
      const { error: clearErr } = await client
        .from('collection_cards')
        .delete()
        .in('collection_id', colIds);
      if (clearErr) throw new Error(clearErr.message);

      const joinRows: { collection_id: string; card_id: string }[] = [];
      for (const col of nextState.collections) {
        for (const cardId of col.cardIds) {
          joinRows.push({ collection_id: col.id, card_id: cardId });
        }
      }
      for (const chunk of chunkArray(joinRows)) {
        const { error: insErr } = await client.from('collection_cards').insert(chunk);
        if (insErr) throw new Error(insErr.message);
      }
    }
  },

  async recordBackupTimestamp(iso: string): Promise<void> {
    saveLocalLastBackupAt(iso);
    if (IS_ANDROID_OFFLINE || !supabase) return;
    const { error } = await supabase.from('library_meta').upsert({
      key: 'last_backup_at',
      value: iso,
      updated_at: iso,
    });
    if (error) {
      // Keep local backup timestamp even if remote metadata update fails
      throw new Error(error.message);
    }
  },
};
