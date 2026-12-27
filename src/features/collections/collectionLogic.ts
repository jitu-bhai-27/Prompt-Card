import type { CollectionRecord, LibraryState } from '../../types';
import { generateId } from '../cards/cardLogic';

export function normalizeCollections(
  collections: CollectionRecord[],
  validCardIds?: Set<string>
): CollectionRecord[] {
  return [...collections]
    .filter((col) => col && typeof col.id === 'string' && typeof col.title === 'string')
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
    .map((col, idx) => {
      const rawIds = Array.isArray(col.cardIds) ? col.cardIds : [];
      const uniqueIds = Array.from(new Set(rawIds.filter((id) => typeof id === 'string')));
      const cardIds = validCardIds
        ? uniqueIds.filter((id) => validCardIds.has(id))
        : uniqueIds;
      return {
        id: col.id,
        title: col.title.trim(),
        description: typeof col.description === 'string' ? col.description.trim() : '',
        cardIds,
        order: idx,
      };
    })
    .filter((col) => col.title.length > 0);
}

export function pruneCardsFromCollections(
  collections: CollectionRecord[],
  removedOrKeepIds: Set<string>,
  mode: 'keep' | 'remove' = 'keep'
): CollectionRecord[] {
  return collections.map((col) => ({
    ...col,
    cardIds: col.cardIds.filter((id) =>
      mode === 'keep' ? removedOrKeepIds.has(id) : !removedOrKeepIds.has(id)
    ),
  }));
}

export function createCollectionInState(
  state: LibraryState,
  title: string,
  description: string
): { nextState: LibraryState; created: CollectionRecord } {
  const created: CollectionRecord = {
    id: generateId('col'),
    title: title.trim(),
    description: description.trim(),
    cardIds: [],
    order: state.collections.length,
  };
  return {
    nextState: {
      ...state,
      collections: normalizeCollections([...state.collections, created]),
    },
    created,
  };
}

export function updateCollectionInState(
  state: LibraryState,
  collectionId: string,
  title: string,
  description: string
): LibraryState {
  const trimmedTitle = title.trim();
  if (!trimmedTitle) return state;
  return {
    ...state,
    collections: state.collections.map((col) =>
      col.id === collectionId
        ? { ...col, title: trimmedTitle, description: description.trim() }
        : col
    ),
  };
}

export function setCardCollectionsInState(
  state: LibraryState,
  cardId: string,
  collectionIds: string[]
): LibraryState {
  const chosen = new Set(collectionIds);
  return {
    ...state,
    collections: state.collections.map((col) => {
      const hasCard = col.cardIds.includes(cardId);
      const shouldHave = chosen.has(col.id);
      if (hasCard === shouldHave) return col;
      return {
        ...col,
        cardIds: shouldHave
          ? [...col.cardIds, cardId]
          : col.cardIds.filter((id) => id !== cardId),
      };
    }),
  };
}

export function addCardsToCollectionsInState(
  state: LibraryState,
  cardIds: string[],
  collectionIds: string[]
): LibraryState {
  const chosenCols = new Set(collectionIds);
  return {
    ...state,
    collections: state.collections.map((col) => {
      if (!chosenCols.has(col.id)) return col;
      return {
        ...col,
        cardIds: Array.from(new Set([...col.cardIds, ...cardIds])),
      };
    }),
  };
}

export function removeCardFromCollectionInState(
  state: LibraryState,
  cardId: string,
  collectionId: string
): LibraryState {
  return {
    ...state,
    collections: state.collections.map((col) => {
      if (col.id !== collectionId) return col;
      return {
        ...col,
        cardIds: col.cardIds.filter((id) => id !== cardId),
      };
    }),
  };
}
