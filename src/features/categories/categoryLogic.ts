import type { CategoryRecord, LibraryState, PromptCard, Side } from '../../types';

const VALID_SIDES: Side[] = ['frontend', 'backend'];

export function normalizeCategories(categories: CategoryRecord[]): CategoryRecord[] {
  const result: CategoryRecord[] = [];
  for (const side of VALID_SIDES) {
    const sideCats = categories
      .filter((c) => c.side === side)
      .sort((a, b) => a.order - b.order)
      .map((c, idx) => ({
        side: c.side,
        name: c.name.trim(),
        order: idx,
        subCategories: Array.from(
          new Set(c.subCategories.map((s) => s.trim()).filter(Boolean))
        ),
      }))
      .filter((c) => c.name.length > 0);
    result.push(...sideCats);
  }
  return result;
}

export function ensureCategory(
  categories: CategoryRecord[],
  side: Side,
  categoryName: string,
  subCategoryName?: string
): CategoryRecord[] {
  const trimmedCat = categoryName.trim();
  const trimmedSub = (subCategoryName ?? '').trim();
  if (!trimmedCat) return categories;

  const existingIdx = categories.findIndex(
    (c) => c.side === side && c.name.toLowerCase() === trimmedCat.toLowerCase()
  );

  if (existingIdx === -1) {
    const sideCount = categories.filter((c) => c.side === side).length;
    return normalizeCategories([
      ...categories,
      {
        side,
        name: trimmedCat,
        order: sideCount,
        subCategories: trimmedSub ? [trimmedSub] : [],
      },
    ]);
  }

  if (!trimmedSub) return categories;

  const existing = categories[existingIdx];
  const hasSub = existing.subCategories.some(
    (s) => s.toLowerCase() === trimmedSub.toLowerCase()
  );
  if (hasSub) return categories;

  const updated = [...categories];
  updated[existingIdx] = {
    ...existing,
    subCategories: [...existing.subCategories, trimmedSub],
  };
  return updated;
}

export function getCanonicalCategoryName(
  categories: CategoryRecord[],
  side: Side,
  categoryName: string
): string {
  const trimmed = categoryName.trim();
  const match = categories.find(
    (c) => c.side === side && c.name.toLowerCase() === trimmed.toLowerCase()
  );
  return match ? match.name : trimmed;
}

export function getCanonicalSubCategoryName(
  categories: CategoryRecord[],
  side: Side,
  categoryName: string,
  subCategoryName: string
): string {
  const trimmedSub = subCategoryName.trim();
  if (!trimmedSub) return '';
  const cat = categories.find(
    (c) => c.side === side && c.name.toLowerCase() === categoryName.trim().toLowerCase()
  );
  if (!cat) return trimmedSub;
  const match = cat.subCategories.find(
    (s) => s.toLowerCase() === trimmedSub.toLowerCase()
  );
  return match ? match : trimmedSub;
}

export function getCategoryCardCount(
  cards: PromptCard[],
  side: Side,
  category: string,
  subCategory?: string
): number {
  const targetCat = category.trim().toLowerCase();
  const targetSub = subCategory !== undefined ? subCategory.trim().toLowerCase() : undefined;
  return cards.filter((c) => {
    if (c.deletedAt) return false;
    if (c.side !== side) return false;
    if (c.category.trim().toLowerCase() !== targetCat) return false;
    if (targetSub !== undefined) {
      return c.subCategory.trim().toLowerCase() === targetSub;
    }
    return true;
  }).length;
}

export function reorderCategoriesOnSide(
  categories: CategoryRecord[],
  side: Side,
  draggedName: string,
  targetName: string
): CategoryRecord[] {
  if (draggedName === targetName) return categories;
  const sideCats = categories
    .filter((c) => c.side === side)
    .sort((a, b) => a.order - b.order);
  const otherCats = categories.filter((c) => c.side !== side);

  const fromIdx = sideCats.findIndex((c) => c.name === draggedName);
  const toIdx = sideCats.findIndex((c) => c.name === targetName);
  if (fromIdx === -1 || toIdx === -1) return categories;

  const moved = sideCats[fromIdx];
  const nextSide = sideCats.filter((c) => c.name !== draggedName);
  nextSide.splice(toIdx, 0, moved);

  return normalizeCategories([
    ...otherCats,
    ...nextSide.map((c, idx) => ({ ...c, order: idx })),
  ]);
}

export function renameCategoryInState(
  state: LibraryState,
  side: Side,
  oldName: string,
  newName: string
): LibraryState {
  const trimmed = newName.trim();
  if (!trimmed || oldName === trimmed) return state;

  const conflict = state.categories.find(
    (c) =>
      c.side === side &&
      c.name.toLowerCase() === trimmed.toLowerCase() &&
      c.name !== oldName
  );

  let nextCategories: CategoryRecord[];
  if (conflict) {
    const oldCat = state.categories.find((c) => c.side === side && c.name === oldName);
    const mergedSubs = Array.from(
      new Set([...conflict.subCategories, ...(oldCat?.subCategories ?? [])])
    );
    nextCategories = state.categories
      .filter((c) => !(c.side === side && c.name === oldName))
      .map((c) =>
        c.side === side && c.name === conflict.name
          ? { ...c, subCategories: mergedSubs }
          : c
      );
  } else {
    nextCategories = state.categories.map((c) =>
      c.side === side && c.name === oldName ? { ...c, name: trimmed } : c
    );
  }

  const targetName = conflict ? conflict.name : trimmed;
  const nextCards = state.cards.map((card) =>
    card.side === side && card.category === oldName
      ? { ...card, category: targetName }
      : card
  );

  return {
    ...state,
    categories: normalizeCategories(nextCategories),
    cards: nextCards,
  };
}

export function renameSubCategoryInState(
  state: LibraryState,
  side: Side,
  categoryName: string,
  oldSub: string,
  newSub: string
): LibraryState {
  const trimmed = newSub.trim();
  if (!trimmed || oldSub === trimmed) return state;

  const nextCategories = state.categories.map((c) => {
    if (c.side !== side || c.name !== categoryName) return c;
    const subs = Array.from(
      new Set(c.subCategories.map((s) => (s === oldSub ? trimmed : s)))
    );
    return { ...c, subCategories: subs };
  });

  const nextCards = state.cards.map((card) =>
    card.side === side && card.category === categoryName && card.subCategory === oldSub
      ? { ...card, subCategory: trimmed }
      : card
  );

  return {
    ...state,
    categories: normalizeCategories(nextCategories),
    cards: nextCards,
  };
}
