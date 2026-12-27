import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { LibraryState } from '../../types';
import {
  deleteCategoryToTrash,
  deleteCollectionToTrash,
  deleteForeverFromTrash,
  deleteSubCategoryToTrash,
  emptyTrashInState,
  getDaysRemaining,
  purgeExpiredTrash,
  restoreCardsFromTrash,
  softDeleteCardsInState,
  TRASH_RETENTION_DAYS,
} from '../../features/trash/trashLogic';
import {
  createCollectionInState,
  removeCardFromCollectionInState,
  setCardCollectionsInState,
} from '../../features/collections/collectionLogic';
import { getSideCounts } from '../../features/cards/cardLogic';
import { getCategoryCardCount } from '../../features/categories/categoryLogic';

function makeState(): LibraryState {
  return {
    categories: [
      { side: 'frontend', name: 'Layout', order: 0, subCategories: ['Grid', 'Spacing'] },
      { side: 'backend', name: 'Auth', order: 0, subCategories: ['OTP'] },
    ],
    cards: [
      {
        id: 'c1',
        label: 'Card 1',
        prompt: 'Prompt 1',
        effect: 'Effect 1',
        side: 'frontend',
        type: 'default',
        category: 'Layout',
        subCategory: 'Grid',
        order: 0,
      },
      {
        id: 'c2',
        label: 'Card 2',
        prompt: 'Prompt 2',
        effect: 'Effect 2',
        side: 'frontend',
        type: 'on-demand',
        category: 'Layout',
        subCategory: 'Spacing',
        order: 1,
      },
      {
        id: 'c3',
        label: 'Card 3',
        prompt: 'Prompt 3',
        effect: 'Effect 3',
        side: 'backend',
        type: 'optional',
        category: 'Auth',
        subCategory: 'OTP',
        order: 2,
      },
    ],
    deletedCards: [],
    collections: [
      { id: 'col1', title: 'Core', description: 'Starter', cardIds: ['c1', 'c2'], order: 0 },
      { id: 'col2', title: 'Review', description: 'QA', cardIds: ['c1'], order: 1 },
    ],
    lastBackupAt: null,
  };
}

describe('trashLogic & collectionLogic', () => {
  it('allows one card to belong to multiple collections and removes cleanly from one', () => {
    let state = makeState();
    const { nextState, created } = createCollectionInState(state, 'Ship', 'Release checks');
    state = nextState;

    state = setCardCollectionsInState(state, 'c1', ['col1', 'col2', created.id]);
    assert.deepEqual(
      state.collections.filter((c) => c.cardIds.includes('c1')).map((c) => c.id),
      ['col1', 'col2', created.id]
    );

    state = removeCardFromCollectionInState(state, 'c1', 'col2');
    assert.deepEqual(
      state.collections.filter((c) => c.cardIds.includes('c1')).map((c) => c.id),
      ['col1', created.id]
    );
  });

  it('moves soft-deleted cards to Trash and prunes them from collections', () => {
    const nowIso = '2026-12-01T00:00:00.000Z';
    const { nextState, movedCards } = softDeleteCardsInState(makeState(), ['c1'], nowIso);
    assert.equal(movedCards.length, 1);
    assert.equal(nextState.cards.length, 2);
    assert.equal(nextState.deletedCards.length, 1);
    assert.equal(nextState.deletedCards[0].deletedAt, nowIso);
    assert.deepEqual(nextState.collections[0].cardIds, ['c2']);
    assert.deepEqual(nextState.collections[1].cardIds, []);
  });

  it('sends cards removed via category, sub-category, or collection deletion into Trash', () => {
    const nowIso = '2026-12-01T00:00:00.000Z';

    const afterCat = deleteCategoryToTrash(makeState(), 'frontend', 'Layout', nowIso);
    assert.equal(afterCat.movedCards.length, 2);
    assert.equal(afterCat.nextState.cards.length, 1);
    assert.equal(afterCat.nextState.deletedCards.length, 2);
    assert.equal(afterCat.nextState.categories.some((c) => c.name === 'Layout'), false);

    const afterSub = deleteSubCategoryToTrash(makeState(), 'frontend', 'Layout', 'Grid', nowIso);
    assert.equal(afterSub.movedCards.length, 1);
    assert.equal(afterSub.nextState.deletedCards[0].id, 'c1');

    const afterCol = deleteCollectionToTrash(makeState(), 'col1', true, nowIso);
    assert.equal(afterCol.movedCards.length, 2);
    assert.equal(afterCol.nextState.cards.length, 1);
    assert.equal(afterCol.nextState.deletedCards.length, 2);
  });

  it('restores a deleted card and recreates its missing category and sub-category', () => {
    const nowIso = '2026-12-01T00:00:00.000Z';
    const afterCat = deleteCategoryToTrash(makeState(), 'frontend', 'Layout', nowIso);
    assert.equal(afterCat.nextState.categories.some((c) => c.name === 'Layout'), false);

    const restored = restoreCardsFromTrash(afterCat.nextState, ['c1']);
    assert.equal(restored.recreatedCategories, true);
    assert.equal(restored.restoredCards.length, 1);
    assert.equal(restored.nextState.deletedCards.length, 1);
    const layoutCat = restored.nextState.categories.find(
      (c) => c.side === 'frontend' && c.name === 'Layout'
    );
    assert.ok(layoutCat);
    assert.ok(layoutCat.subCategories.includes('Grid'));
  });

  it('deletes forever, empties trash, and computes 30-day retention & auto-purge', () => {
    const baseMs = Date.parse('2026-12-01T00:00:00.000Z');
    const freshIso = new Date(baseMs).toISOString();
    const expiredIso = new Date(baseMs - (TRASH_RETENTION_DAYS + 1) * 86400_000).toISOString();

    assert.equal(getDaysRemaining(freshIso, baseMs), 30);
    assert.equal(getDaysRemaining(new Date(baseMs - 5 * 86400_000).toISOString(), baseMs), 25);
    assert.equal(getDaysRemaining(expiredIso, baseMs), 0);

    let state = softDeleteCardsInState(makeState(), ['c1', 'c2'], freshIso).nextState;
    state = {
      ...state,
      deletedCards: [
        state.deletedCards[0],
        { ...state.deletedCards[1], deletedAt: expiredIso },
      ],
    };
    const purged = purgeExpiredTrash(state.deletedCards, baseMs);
    assert.equal(purged.length, 1);

    const afterOne = deleteForeverFromTrash(state, [state.deletedCards[0].id]);
    assert.equal(afterOne.deletedCards.length, 1);

    const afterEmpty = emptyTrashInState(afterOne);
    assert.equal(afterEmpty.deletedCards.length, 0);
  });

  it('excludes soft-deleted cards and trims whitespace/case when calculating counts', () => {
    const cards = [
      ...makeState().cards,
      {
        id: 'c4',
        label: 'Padded',
        prompt: 'P',
        effect: 'E',
        side: 'frontend' as const,
        type: 'default' as const,
        category: '  layout ',
        subCategory: ' grid  ',
        order: 3,
      },
      {
        id: 'c5',
        label: 'Soft deleted',
        prompt: 'D',
        effect: 'E',
        side: 'frontend' as const,
        type: 'default' as const,
        category: 'Layout',
        subCategory: 'Grid',
        order: 4,
        deletedAt: '2026-12-01T00:00:00.000Z',
      },
    ];
    assert.deepEqual(getSideCounts(cards), { all: 4, frontend: 3, backend: 1 });
    assert.equal(getCategoryCardCount(cards, 'frontend', 'Layout'), 3);
    assert.equal(getCategoryCardCount(cards, 'frontend', 'Layout', 'Grid'), 2);
  });
});
