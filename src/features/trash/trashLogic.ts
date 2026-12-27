import type { LibraryState, PromptCard, Side } from '../../types';
import { ensureCategory, normalizeCategories } from '../categories/categoryLogic';
import { normalizeOrder } from '../cards/cardLogic';
import { pruneCardsFromCollections } from '../collections/collectionLogic';

export const TRASH_RETENTION_DAYS = 30;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

export function getDaysRemaining(deletedAt: string | null | undefined, nowMs = Date.now()): number {
  if (!deletedAt) return TRASH_RETENTION_DAYS;
  const deletedMs = Date.parse(deletedAt);
  if (!Number.isFinite(deletedMs)) return TRASH_RETENTION_DAYS;
  const expiresMs = deletedMs + TRASH_RETENTION_DAYS * MS_PER_DAY;
  const remainingMs = expiresMs - nowMs;
  if (remainingMs <= 0) return 0;
  return Math.ceil(remainingMs / MS_PER_DAY);
}

/**
 * Moves selected active cards into Trash (deletedCards) and removes them from
 * all collections so collection counts stay accurate.
 */
export function softDeleteCardsInState(
  state: LibraryState,
  cardIds: string[],
  nowIso = new Date().toISOString()
): { nextState: LibraryState; movedCards: PromptCard[] } {
  const removeSet = new Set(cardIds);
  const movedCards: PromptCard[] = [];
  const remainingCards: PromptCard[] = [];

  for (const card of state.cards) {
    if (removeSet.has(card.id)) {
      movedCards.push({ ...card, deletedAt: nowIso });
    } else {
      remainingCards.push(card);
    }
  }

  if (movedCards.length === 0) {
    return { nextState: state, movedCards: [] };
  }

  const remainingIds = new Set(remainingCards.map((c) => c.id));
  return {
    nextState: {
      ...state,
      cards: normalizeOrder(remainingCards),
      deletedCards: [...movedCards, ...state.deletedCards],
      collections: pruneCardsFromCollections(state.collections, remainingIds, 'keep'),
    },
    movedCards,
  };
}

/**
 * Soft-deletes a category and moves every card inside it into Trash.
 */
export function deleteCategoryToTrash(
  state: LibraryState,
  side: Side,
  categoryName: string,
  nowIso = new Date().toISOString()
): { nextState: LibraryState; movedCards: PromptCard[] } {
  const cardIds = state.cards
    .filter((c) => c.side === side && c.category === categoryName)
    .map((c) => c.id);
  const { nextState, movedCards } = softDeleteCardsInState(state, cardIds, nowIso);
  return {
    nextState: {
      ...nextState,
      categories: normalizeCategories(
        nextState.categories.filter((c) => !(c.side === side && c.name === categoryName))
      ),
    },
    movedCards,
  };
}

/**
 * Soft-deletes a sub-category and moves every card inside it into Trash.
 */
export function deleteSubCategoryToTrash(
  state: LibraryState,
  side: Side,
  categoryName: string,
  subName: string,
  nowIso = new Date().toISOString()
): { nextState: LibraryState; movedCards: PromptCard[] } {
  const cardIds = state.cards
    .filter(
      (c) =>
        c.side === side &&
        c.category === categoryName &&
        c.subCategory === subName
    )
    .map((c) => c.id);
  const { nextState, movedCards } = softDeleteCardsInState(state, cardIds, nowIso);
  return {
    nextState: {
      ...nextState,
      categories: normalizeCategories(
        nextState.categories.map((c) =>
          c.side === side && c.name === categoryName
            ? { ...c, subCategories: c.subCategories.filter((s) => s !== subName) }
            : c
        )
      ),
    },
    movedCards,
  };
}

/**
 * Deletes a collection. If deleteSavedCards is true, moves its cards into Trash.
 */
export function deleteCollectionToTrash(
  state: LibraryState,
  collectionId: string,
  deleteSavedCards: boolean,
  nowIso = new Date().toISOString()
): { nextState: LibraryState; movedCards: PromptCard[] } {
  const target = state.collections.find((c) => c.id === collectionId);
  if (!target) return { nextState: state, movedCards: [] };

  const remainingCollections = state.collections
    .filter((c) => c.id !== collectionId)
    .map((c, idx) => ({ ...c, order: idx }));

  if (!deleteSavedCards || target.cardIds.length === 0) {
    return {
      nextState: {
        ...state,
        collections: remainingCollections,
      },
      movedCards: [],
    };
  }

  const withRemovedCol: LibraryState = {
    ...state,
    collections: remainingCollections,
  };
  return softDeleteCardsInState(withRemovedCol, target.cardIds, nowIso);
}

/**
 * Restores a card from Trash back into active cards.
 * Automatically recreates its missing category or sub-category.
 */
export function restoreCardsFromTrash(
  state: LibraryState,
  cardIds: string[]
): { nextState: LibraryState; restoredCards: PromptCard[]; recreatedCategories: boolean } {
  const idSet = new Set(cardIds);
  const toRestore = state.deletedCards.filter((c) => idSet.has(c.id));
  if (toRestore.length === 0) {
    return { nextState: state, restoredCards: [], recreatedCategories: false };
  }

  let nextCategories = state.categories;
  const beforeCatSnapshot = JSON.stringify(state.categories);

  const restoredCards: PromptCard[] = toRestore.map((card, idx) => {
    const safeSub = card.subCategory?.trim() || 'General';
    nextCategories = ensureCategory(nextCategories, card.side, card.category, safeSub);
    return {
      ...card,
      subCategory: safeSub,
      deletedAt: null,
      order: state.cards.length + idx,
    };
  });

  const recreatedCategories = JSON.stringify(nextCategories) !== beforeCatSnapshot;

  return {
    nextState: {
      ...state,
      categories: normalizeCategories(nextCategories),
      cards: normalizeOrder([...state.cards, ...restoredCards]),
      deletedCards: state.deletedCards.filter((c) => !idSet.has(c.id)),
    },
    restoredCards,
    recreatedCategories,
  };
}

export function deleteForeverFromTrash(state: LibraryState, cardIds: string[]): LibraryState {
  const idSet = new Set(cardIds);
  return {
    ...state,
    deletedCards: state.deletedCards.filter((c) => !idSet.has(c.id)),
  };
}

export function emptyTrashInState(state: LibraryState): LibraryState {
  return {
    ...state,
    deletedCards: [],
  };
}

export function purgeExpiredTrash(
  deletedCards: PromptCard[],
  nowMs = Date.now()
): PromptCard[] {
  return deletedCards.filter((card) => getDaysRemaining(card.deletedAt, nowMs) > 0);
}
