import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { LibraryState } from '../../types';
import {
  applyImport,
  buildBackup,
  isBackupOverdue,
  parseImportInput,
} from '../../services/backupLogic';

function makeLibrary(): LibraryState {
  return {
    categories: [
      { side: 'frontend', name: 'Forms', order: 0, subCategories: ['Validation'] },
    ],
    cards: [
      {
        id: 'c1',
        label: 'Inline Errors',
        prompt: 'Show clear inline validation errors beside inputs.',
        effect: 'Helps users fix mistakes quickly.',
        side: 'frontend',
        type: 'default',
        category: 'Forms',
        subCategory: 'Validation',
        order: 0,
      },
    ],
    deletedCards: [],
    collections: [
      { id: 'col-1', title: 'Checkout', description: 'Form rules', cardIds: ['c1'], order: 0 },
    ],
    lastBackupAt: null,
  };
}

describe('backupLogic', () => {
  it('exports full backup including collections', () => {
    const lib = makeLibrary();
    const backup = buildBackup(lib.categories, lib.cards, lib.collections, { kind: 'all' });
    assert.equal(backup.version, 1);
    assert.equal(backup.cards.length, 1);
    assert.equal(backup.collections?.length, 1);
    assert.equal(backup.collections?.[0].title, 'Checkout');
    assert.deepEqual(backup.collections?.[0].cardIds, ['c1']);
  });

  it('imports backup with collections in merge-skip and replace modes', () => {
    const lib = makeLibrary();
    const raw = JSON.stringify({
      version: 1,
      categories: [
        { side: 'backend', name: 'API', order: 0, subCategories: ['Errors'] },
      ],
      cards: [
        lib.cards[0],
        {
          id: 'c2',
          label: 'Problem JSON',
          prompt: 'Return consistent JSON error shapes.',
          effect: 'Predictable client error handling.',
          side: 'backend',
          type: 'on-demand',
          category: 'API',
          subCategory: 'Errors',
          order: 1,
        },
      ],
      collections: [
        { id: 'col-new', title: 'API Basics', description: 'Core API rules', cardIds: ['c1', 'c2'], order: 0 },
      ],
    });

    const parsed = parseImportInput(raw, lib.cards);
    assert.equal(parsed.counts.valid, 1);
    assert.equal(parsed.counts.duplicate, 1);
    assert.equal(parsed.collections.length, 1);

    const merged = applyImport(lib, parsed.rows, parsed.categories, parsed.collections, 'merge-skip');
    assert.equal(merged.added, 1);
    assert.equal(merged.skipped, 1);
    assert.equal(merged.nextState.cards.length, 2);
    assert.equal(merged.nextState.collections.length, 2);
    assert.deepEqual(merged.nextState.collections[1].cardIds, ['c1', 'c2']);

    const replaced = applyImport(lib, parsed.rows, parsed.categories, parsed.collections, 'replace');
    assert.equal(replaced.added, 2);
    assert.equal(replaced.nextState.collections.length, 1);
    assert.equal(replaced.nextState.collections[0].title, 'API Basics');
  });

  it('accepts a plain JSON array of cards', () => {
    const raw = JSON.stringify([
      {
        label: 'Focus Ring',
        prompt: 'Keep visible focus outlines for keyboard users.',
        side: 'frontend',
        type: 'default',
        category: 'Accessibility',
      },
    ]);
    const parsed = parseImportInput(raw, []);
    assert.equal(parsed.parseError, undefined);
    assert.equal(parsed.counts.valid, 1);
    assert.equal(parsed.rows[0].card?.subCategory, 'General');
  });

  it('flags weekly backup overdue threshold accurately', () => {
    const nowMs = Date.parse('2026-12-27T00:00:00.000Z');
    assert.equal(isBackupOverdue(null, nowMs), true);
    assert.equal(isBackupOverdue('invalid-date', nowMs), true);
    assert.equal(isBackupOverdue(new Date(nowMs - 6 * 86400_000).toISOString(), nowMs), false);
    assert.equal(isBackupOverdue(new Date(nowMs - 7 * 86400_000).toISOString(), nowMs), true);
  });
});
