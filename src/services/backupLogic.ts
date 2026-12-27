import type {
  BackupData,
  CardType,
  CategoryRecord,
  CollectionRecord,
  ExportScope,
  ImportMode,
  ImportPreviewRow,
  LibraryState,
  PromptCard,
  Side,
} from '../types';
import {
  ensureCategory,
  getCanonicalCategoryName,
  getCanonicalSubCategoryName,
  normalizeCategories,
} from '../features/categories/categoryLogic';
import { generateId, normalizeOrder } from '../features/cards/cardLogic';
import { normalizeCollections } from '../features/collections/collectionLogic';

export function buildBackup(
  categories: CategoryRecord[],
  cards: PromptCard[],
  collections: CollectionRecord[],
  scope: ExportScope,
  selectedIds: string[] = []
): BackupData {
  const orderedCards = normalizeOrder(cards);
  let filteredCards: PromptCard[] = [];
  let filteredCategories: CategoryRecord[] = [];
  let filteredCollections: CollectionRecord[] = [];

  if (scope.kind === 'all') {
    filteredCards = orderedCards;
    filteredCategories = normalizeCategories(categories);
    const activeIds = new Set(orderedCards.map((c) => c.id));
    filteredCollections = normalizeCollections(collections, activeIds);
  } else if (scope.kind === 'side') {
    filteredCards = orderedCards.filter((c) => c.side === scope.side);
    filteredCategories = normalizeCategories(
      categories.filter((c) => c.side === scope.side)
    );
  } else if (scope.kind === 'category') {
    filteredCards = orderedCards.filter(
      (c) =>
        c.side === scope.side &&
        c.category.toLowerCase() === scope.category.toLowerCase()
    );
    filteredCategories = normalizeCategories(
      categories.filter(
        (c) =>
          c.side === scope.side &&
          c.name.toLowerCase() === scope.category.toLowerCase()
      )
    );
  } else if (scope.kind === 'subCategory') {
    filteredCards = orderedCards.filter(
      (c) =>
        c.side === scope.side &&
        c.category.toLowerCase() === scope.category.toLowerCase() &&
        c.subCategory.toLowerCase() === scope.subCategory.toLowerCase()
    );
    filteredCategories = [
      {
        side: scope.side,
        name: scope.category,
        order: 0,
        subCategories: scope.subCategory ? [scope.subCategory] : [],
      },
    ];
  } else if (scope.kind === 'selected') {
    const idSet = new Set(selectedIds);
    const byId = new Map(orderedCards.map((c) => [c.id, c]));
    filteredCards = selectedIds
      .map((id) => byId.get(id))
      .filter((c): c is PromptCard => c !== undefined && idSet.has(c.id))
      .map((c, idx) => ({ ...c, order: idx }));

    let derivedCats: CategoryRecord[] = [];
    for (const c of filteredCards) {
      derivedCats = ensureCategory(derivedCats, c.side, c.category, c.subCategory);
    }
    filteredCategories = normalizeCategories(derivedCats);
  }

  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    categories: filteredCategories.map((c) => ({
      side: c.side,
      name: c.name,
      order: c.order,
      subCategories: [...c.subCategories],
    })),
    cards: filteredCards.map((c, idx) => ({
      id: c.id,
      label: c.label,
      prompt: c.prompt,
      effect: c.effect,
      side: c.side,
      type: c.type,
      category: c.category,
      subCategory: c.subCategory,
      order: scope.kind === 'all' ? c.order : idx,
    })),
    collections: filteredCollections.map((col, idx) => ({
      id: col.id,
      title: col.title,
      description: col.description,
      cardIds: [...col.cardIds],
      order: idx,
    })),
  };
}

export interface ParsedImportResult {
  parseError?: string;
  rows: ImportPreviewRow[];
  categories: CategoryRecord[];
  collections: CollectionRecord[];
  counts: {
    valid: number;
    duplicate: number;
    invalid: number;
  };
}

function normalizeSideInput(val: unknown): Side | null {
  if (typeof val !== 'string') return null;
  const s = val.trim().toLowerCase();
  if (s === 'frontend' || s === 'backend') return s;
  return null;
}

function normalizeTypeInput(val: unknown): CardType | null {
  if (typeof val !== 'string') return null;
  const s = val.trim().toLowerCase();
  if (s === 'default' || s === 'on-demand' || s === 'optional') return s;
  return null;
}

function findDuplicateCard(
  existingCards: PromptCard[],
  candidate: { id?: string; label: string; prompt: string; side: Side }
): PromptCard | undefined {
  if (candidate.id) {
    const idMatch = existingCards.find((c) => c.id === candidate.id);
    if (idMatch) return idMatch;
  }
  const labelLower = candidate.label.trim().toLowerCase();
  const promptLower = candidate.prompt.trim().toLowerCase();
  return existingCards.find(
    (c) =>
      c.side === candidate.side &&
      c.label.trim().toLowerCase() === labelLower &&
      c.prompt.trim().toLowerCase() === promptLower
  );
}

export function parseImportInput(
  rawText: string,
  existingCards: PromptCard[]
): ParsedImportResult {
  const trimmed = rawText.trim();
  if (!trimmed) {
    return {
      rows: [],
      categories: [],
      collections: [],
      counts: { valid: 0, duplicate: 0, invalid: 0 },
    };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Invalid JSON syntax';
    return {
      parseError: `Could not parse JSON: ${msg}`,
      rows: [],
      categories: [],
      collections: [],
      counts: { valid: 0, duplicate: 0, invalid: 0 },
    };
  }

  let rawCards: unknown[] = [];
  let rawCategories: CategoryRecord[] = [];
  let rawCollections: CollectionRecord[] = [];

  if (Array.isArray(parsed)) {
    rawCards = parsed;
  } else if (parsed && typeof parsed === 'object') {
    const obj = parsed as Record<string, unknown>;
    if (!Array.isArray(obj.cards)) {
      return {
        parseError:
          'Expected a JSON backup object with a "cards" array, or a plain JSON array of cards.',
        rows: [],
        categories: [],
        collections: [],
        counts: { valid: 0, duplicate: 0, invalid: 0 },
      };
    }
    rawCards = obj.cards;
    if (Array.isArray(obj.categories)) {
      rawCategories = obj.categories
        .filter((c): c is Record<string, unknown> => Boolean(c && typeof c === 'object'))
        .map((c, idx) => {
          const side = normalizeSideInput(c.side);
          const name = typeof c.name === 'string' ? c.name.trim() : '';
          const order =
            typeof c.order === 'number' && Number.isFinite(c.order) ? c.order : idx;
          const subCategories = Array.isArray(c.subCategories)
            ? c.subCategories
                .filter((s): s is string => typeof s === 'string')
                .map((s) => s.trim())
                .filter(Boolean)
            : [];
          return side && name ? { side, name, order, subCategories } : null;
        })
        .filter((c): c is CategoryRecord => c !== null);
    }
    if (Array.isArray(obj.collections)) {
      rawCollections = normalizeCollections(
        obj.collections
          .filter((c): c is Record<string, unknown> => Boolean(c && typeof c === 'object'))
          .map((c, idx) => ({
            id: typeof c.id === 'string' && c.id.trim() ? c.id.trim() : generateId('col'),
            title: typeof c.title === 'string' ? c.title.trim() : '',
            description: typeof c.description === 'string' ? c.description.trim() : '',
            cardIds: Array.isArray(c.cardIds)
              ? c.cardIds.filter((id): id is string => typeof id === 'string')
              : [],
            order: typeof c.order === 'number' && Number.isFinite(c.order) ? c.order : idx,
          }))
      );
    }
  } else {
    return {
      parseError:
        'Expected a JSON array of cards or a backup object {"version":1,"categories":[],"cards":[],"collections":[]}.',
      rows: [],
      categories: [],
      collections: [],
      counts: { valid: 0, duplicate: 0, invalid: 0 },
    };
  }

  const rows: ImportPreviewRow[] = [];
  const seenBatchKeys = new Set<string>();
  let valid = 0;
  let duplicate = 0;
  let invalid = 0;

  rawCards.forEach((item, index) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      invalid += 1;
      rows.push({
        index,
        status: 'invalid',
        error: 'Entry must be a JSON object',
        rawLabel: '',
        rawPrompt: '',
        rawSide: '',
        rawType: '',
        rawCategory: '',
        rawSubCategory: '',
      });
      return;
    }

    const obj = item as Record<string, unknown>;
    const rawId = typeof obj.id === 'string' ? obj.id.trim() : '';
    const rawLabel = typeof obj.label === 'string' ? obj.label.trim() : '';
    const rawPrompt = typeof obj.prompt === 'string' ? obj.prompt.trim() : '';
    const rawEffect = typeof obj.effect === 'string' ? obj.effect.trim() : '';
    const rawSideStr = typeof obj.side === 'string' ? obj.side.trim() : '';
    const rawTypeStr = typeof obj.type === 'string' ? obj.type.trim() : '';
    const rawCategory = typeof obj.category === 'string' ? obj.category.trim() : '';
    const rawSubCategory =
      typeof obj.subCategory === 'string' ? obj.subCategory.trim() : '';
    const rawOrder =
      typeof obj.order === 'number' && Number.isFinite(obj.order) ? obj.order : index;

    const side = normalizeSideInput(obj.side);
    const type = rawTypeStr ? normalizeTypeInput(obj.type) : 'default';

    const errors: string[] = [];
    if (!rawLabel) errors.push('Missing required "label" field');
    if (!rawPrompt) errors.push('Missing required "prompt" field');
    if (!side) errors.push('Invalid "side" (must be "frontend" or "backend")');
    if (!type) {
      errors.push('Invalid "type" (must be "default", "on-demand", or "optional")');
    }
    if (!rawCategory) errors.push('Missing required "category" field');

    if (errors.length > 0 || !side || !type) {
      invalid += 1;
      rows.push({
        index,
        status: 'invalid',
        error: errors.join('; '),
        rawLabel,
        rawPrompt,
        rawSide: rawSideStr,
        rawType: rawTypeStr,
        rawCategory,
        rawSubCategory,
      });
      return;
    }

    const card: PromptCard = {
      id: rawId || generateId('card'),
      label: rawLabel,
      prompt: rawPrompt,
      effect: rawEffect,
      side,
      type,
      category: rawCategory,
      subCategory: rawSubCategory || 'General',
      order: rawOrder,
      deletedAt: null,
    };

    const dupExisting = findDuplicateCard(existingCards, {
      id: rawId || undefined,
      label: rawLabel,
      prompt: rawPrompt,
      side,
    });

    const batchKey = `${side}|${rawLabel.toLowerCase()}|${rawPrompt.toLowerCase()}`;
    const isBatchDup =
      seenBatchKeys.has(batchKey) || (rawId && seenBatchKeys.has(`id:${rawId}`));
    seenBatchKeys.add(batchKey);
    if (rawId) seenBatchKeys.add(`id:${rawId}`);

    if (dupExisting || isBatchDup) {
      duplicate += 1;
      rows.push({
        index,
        status: 'duplicate',
        rawLabel,
        rawPrompt,
        rawSide: side,
        rawType: type,
        rawCategory,
        rawSubCategory: card.subCategory,
        card,
        duplicateMatchId: dupExisting?.id,
      });
      return;
    }

    valid += 1;
    rows.push({
      index,
      status: 'valid',
      rawLabel,
      rawPrompt,
      rawSide: side,
      rawType: type,
      rawCategory,
      rawSubCategory: card.subCategory,
      card,
    });
  });

  return {
    rows,
    categories: normalizeCategories(rawCategories),
    collections: rawCollections,
    counts: { valid, duplicate, invalid },
  };
}

export function applyImport(
  current: LibraryState,
  rows: ImportPreviewRow[],
  importedCategories: CategoryRecord[],
  importedCollections: CollectionRecord[],
  mode: ImportMode
): {
  nextState: LibraryState;
  added: number;
  updated: number;
  skipped: number;
  collectionsImported: number;
} {
  const usableRows = rows.filter((r) => r.card && r.status !== 'invalid');

  if (mode === 'replace') {
    let nextCategories = normalizeCategories(importedCategories);
    const nextCards: PromptCard[] = [];
    const seenIds = new Set<string>();
    const idRemap = new Map<string, string>();

    for (const row of usableRows) {
      if (!row.card) continue;
      let id = row.card.id;
      while (seenIds.has(id)) {
        id = generateId('card');
      }
      seenIds.add(id);
      idRemap.set(row.card.id, id);

      const safeSub = row.card.subCategory.trim() || 'General';
      const catName = getCanonicalCategoryName(
        nextCategories,
        row.card.side,
        row.card.category
      );
      nextCategories = ensureCategory(nextCategories, row.card.side, catName, safeSub);
      const subName = getCanonicalSubCategoryName(
        nextCategories,
        row.card.side,
        catName,
        safeSub
      );

      nextCards.push({
        ...row.card,
        id,
        category: catName,
        subCategory: subName,
        order: nextCards.length,
        deletedAt: null,
      });
    }

    const validCardIds = new Set(nextCards.map((c) => c.id));
    const remappedCollections = normalizeCollections(
      importedCollections.map((col) => ({
        ...col,
        cardIds: col.cardIds.map((oldId) => idRemap.get(oldId) ?? oldId),
      })),
      validCardIds
    );

    return {
      nextState: {
        ...current,
        categories: normalizeCategories(nextCategories),
        cards: normalizeOrder(nextCards),
        collections: remappedCollections,
      },
      added: nextCards.length,
      updated: 0,
      skipped: rows.filter((r) => r.status === 'invalid').length,
      collectionsImported: remappedCollections.length,
    };
  }

  let nextCategories = normalizeCategories(current.categories);
  for (const cat of importedCategories) {
    nextCategories = ensureCategory(nextCategories, cat.side, cat.name);
    for (const sub of cat.subCategories) {
      nextCategories = ensureCategory(nextCategories, cat.side, cat.name, sub);
    }
  }

  const nextCards = [...current.cards];
  const existingIds = new Set(nextCards.map((c) => c.id));
  const idRemap = new Map<string, string>();
  let added = 0;
  let updated = 0;
  let skipped = 0;

  for (const row of rows) {
    if (!row.card || row.status === 'invalid') {
      skipped += 1;
      continue;
    }

    const safeSub = row.card.subCategory.trim() || 'General';
    const catName = getCanonicalCategoryName(
      nextCategories,
      row.card.side,
      row.card.category
    );
    nextCategories = ensureCategory(nextCategories, row.card.side, catName, safeSub);
    const subName = getCanonicalSubCategoryName(
      nextCategories,
      row.card.side,
      catName,
      safeSub
    );

    if (row.status === 'duplicate') {
      if (row.duplicateMatchId) {
        idRemap.set(row.card.id, row.duplicateMatchId);
      }
      if (mode === 'merge-skip') {
        skipped += 1;
        continue;
      }
      if (row.duplicateMatchId) {
        const idx = nextCards.findIndex((c) => c.id === row.duplicateMatchId);
        if (idx !== -1) {
          nextCards[idx] = {
            ...nextCards[idx],
            label: row.card.label,
            prompt: row.card.prompt,
            effect: row.card.effect,
            side: row.card.side,
            type: row.card.type,
            category: catName,
            subCategory: subName,
          };
          updated += 1;
          continue;
        }
      }
      skipped += 1;
      continue;
    }

    let id = row.card.id;
    while (existingIds.has(id)) {
      id = generateId('card');
    }
    existingIds.add(id);
    idRemap.set(row.card.id, id);

    nextCards.push({
      ...row.card,
      id,
      category: catName,
      subCategory: subName,
      order: nextCards.length,
      deletedAt: null,
    });
    added += 1;
  }

  // Merge imported collections by ID or case-insensitive title
  const validCardIds = new Set(nextCards.map((c) => c.id));
  const mergedCollections = [...current.collections.map((c) => ({ ...c, cardIds: [...c.cardIds] }))];
  let collectionsImported = 0;

  for (const imp of importedCollections) {
    const mappedIds = imp.cardIds
      .map((oldId) => idRemap.get(oldId) ?? oldId)
      .filter((id) => validCardIds.has(id));
    const existing = mergedCollections.find(
      (c) =>
        c.id === imp.id || c.title.toLowerCase() === imp.title.toLowerCase()
    );
    if (existing) {
      existing.cardIds = Array.from(new Set([...existing.cardIds, ...mappedIds]));
      if (!existing.description && imp.description) {
        existing.description = imp.description;
      }
    } else {
      mergedCollections.push({
        id: imp.id || generateId('col'),
        title: imp.title,
        description: imp.description,
        cardIds: Array.from(new Set(mappedIds)),
        order: mergedCollections.length,
      });
      collectionsImported += 1;
    }
  }

  return {
    nextState: {
      ...current,
      categories: normalizeCategories(nextCategories),
      cards: normalizeOrder(nextCards),
      collections: normalizeCollections(mergedCollections, validCardIds),
    },
    added,
    updated,
    skipped,
    collectionsImported,
  };
}

export function isBackupOverdue(lastBackupAt: string | null, nowMs = Date.now()): boolean {
  if (!lastBackupAt) return true;
  const lastMs = Date.parse(lastBackupAt);
  if (!Number.isFinite(lastMs)) return true;
  const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
  return nowMs - lastMs >= sevenDaysMs;
}
