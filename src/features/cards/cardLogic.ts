import type { CardType, LibraryState, PromptCard, Side } from '../../types';
import { CARD_TYPE_LABELS } from '../../shared/copy';
import {
  ensureCategory,
  getCanonicalCategoryName,
  getCanonicalSubCategoryName,
  normalizeCategories,
} from '../categories/categoryLogic';

export function generateId(prefix = 'card'): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now().toString(36)}-${rand}`;
}

export function formatCardType(type: CardType): string {
  return CARD_TYPE_LABELS[type];
}

export function normalizeOrder(cards: PromptCard[]): PromptCard[] {
  return [...cards]
    .sort((a, b) => a.order - b.order)
    .map((card, idx) => ({ ...card, order: idx }));
}

export function getSideCounts(cards: PromptCard[]): {
  all: number;
  frontend: number;
  backend: number;
} {
  let frontend = 0;
  let backend = 0;
  for (const card of cards) {
    if (card.deletedAt) continue;
    if (card.side === 'frontend') frontend += 1;
    else if (card.side === 'backend') backend += 1;
  }
  return { all: frontend + backend, frontend, backend };
}

/**
 * Joins ONLY each card's prompt text, trimmed and comma-separated.
 */
export function combinePromptTexts(cards: PromptCard[]): string {
  return cards
    .map((c) => c.prompt.trim())
    .filter((text) => text.length > 0)
    .join(', ');
}

export function duplicateCardInList(
  cards: PromptCard[],
  cardId: string
): { cards: PromptCard[]; newCard: PromptCard | null } {
  const ordered = normalizeOrder(cards);
  const idx = ordered.findIndex((c) => c.id === cardId);
  if (idx === -1) return { cards, newCard: null };

  const source = ordered[idx];
  const copy: PromptCard = {
    ...source,
    id: generateId('card'),
    label: `${source.label} (copy)`,
    deletedAt: null,
  };
  const next = [...ordered.slice(0, idx + 1), copy, ...ordered.slice(idx + 1)].map(
    (card, i) => ({ ...card, order: i })
  );
  const created = next.find((c) => c.id === copy.id) ?? copy;
  return {
    cards: next,
    newCard: created,
  };
}

export function reorderCardOntoCard(
  cards: PromptCard[],
  draggedId: string,
  targetId: string
): PromptCard[] {
  if (draggedId === targetId) return cards;
  const ordered = normalizeOrder(cards);
  const fromIdx = ordered.findIndex((c) => c.id === draggedId);
  const toIdx = ordered.findIndex((c) => c.id === targetId);
  if (fromIdx === -1 || toIdx === -1) return cards;

  const dragged = ordered[fromIdx];
  const target = ordered[toIdx];
  const updatedDragged: PromptCard = {
    ...dragged,
    side: target.side,
    category: target.category,
    subCategory: target.subCategory,
  };

  const without = ordered.filter((c) => c.id !== draggedId);
  const insertIdx = without.findIndex((c) => c.id === targetId);
  const finalIdx = fromIdx < toIdx ? insertIdx + 1 : insertIdx;
  const next = [
    ...without.slice(0, finalIdx),
    updatedDragged,
    ...without.slice(finalIdx),
  ];
  return next.map((card, i) => ({ ...card, order: i }));
}

export function moveCardsToTarget(
  state: LibraryState,
  cardIds: string[],
  side: Side,
  category: string,
  subCategory: string
): LibraryState {
  const idSet = new Set(cardIds);
  const trimmedCat = category.trim();
  const trimmedSub = subCategory.trim();
  if (!trimmedCat || !trimmedSub) return state;

  const categories = ensureCategory(state.categories, side, trimmedCat, trimmedSub);
  const canonicalCat = getCanonicalCategoryName(categories, side, trimmedCat);
  const canonicalSub = getCanonicalSubCategoryName(categories, side, canonicalCat, trimmedSub);

  const cards = state.cards.map((c) =>
    idSet.has(c.id)
      ? { ...c, side, category: canonicalCat, subCategory: canonicalSub }
      : c
  );
  return {
    ...state,
    categories: normalizeCategories(categories),
    cards: normalizeOrder(cards),
  };
}

export function moveItemInArray<T>(items: T[], fromIndex: number, toIndex: number): T[] {
  if (
    fromIndex === toIndex ||
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= items.length ||
    toIndex >= items.length
  ) {
    return items;
  }
  const next = [...items];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return next;
}
