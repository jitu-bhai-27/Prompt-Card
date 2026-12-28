import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { LibraryState } from '../../types';
import {
  getPendingReleaseCount,
  mergeReleaseLists,
  mergeReleasePack,
  parseReleaseManifest,
  resolvePackUrl,
} from '../../features/releases/releaseLogic';

const baseLibrary: LibraryState = {
  categories: [
    { side: 'frontend', name: 'UI', order: 0, subCategories: ['Loading'] },
  ],
  cards: [
    {
      id: 'card-1',
      label: 'My Edited Skeleton Card',
      prompt: 'Custom edited prompt text by user',
      effect: 'User effect',
      side: 'frontend',
      type: 'default',
      category: 'UI',
      subCategory: 'Loading',
      order: 0,
    },
  ],
  deletedCards: [
    {
      id: 'card-trashed',
      label: 'Deleted Card',
      prompt: 'Do not resurrect me',
      effect: '',
      side: 'backend',
      type: 'optional',
      category: 'API',
      subCategory: 'Security',
      order: 0,
      deletedAt: '2026-12-20T00:00:00.000Z',
    },
  ],
  collections: [
    {
      id: 'col-user',
      title: 'My Favorites',
      description: 'Personal set',
      cardIds: ['card-1'],
      order: 0,
    },
  ],
  lastBackupAt: null,
};

describe('releaseLogic — manifest parsing & URL safety', () => {
  it('parses valid HTTPS and relative bundled entries while rejecting unsafe URLs', () => {
    const raw = {
      manifestVersion: 1,
      updatedAt: '2026-12-28',
      releases: [
        {
          id: 'rel-1',
          version: '1.0.0',
          title: 'Starter',
          releasedAt: '2026-12-28',
          notes: 'Initial',
          cardCount: 1000,
          packUrl: './base-pack.json',
          bundled: true,
        },
        {
          id: 'rel-2',
          version: '1.1.0',
          title: 'Bonus +500',
          releasedAt: '2027-01-15',
          notes: 'New cards',
          cardCount: 500,
          packUrl: 'https://jitu-bhai-27.github.io/Prompt-Card/packs/pack-v1.1.json',
        },
        {
          id: 'bad-http',
          title: 'Insecure',
          packUrl: 'http://example.com/pack.json',
        },
        {
          id: 'bad-js',
          title: 'XSS',
          packUrl: 'javascript:alert(1)',
        },
        {
          id: 'rel-1',
          title: 'Duplicate ID ignored',
          packUrl: './dup.json',
        },
      ],
    };

    const { manifest, error } = parseReleaseManifest(raw);
    assert.equal(error, undefined);
    assert.ok(manifest);
    assert.equal(manifest.releases.length, 2);
    assert.equal(manifest.releases[0].id, 'rel-1');
    assert.equal(manifest.releases[1].id, 'rel-2');
  });

  it('resolves relative URLs against both remote HTTPS and local bundled paths', () => {
    assert.equal(
      resolvePackUrl(
        './pack-v1.1.json',
        'https://jitu-bhai-27.github.io/Prompt-Card/packs/releases.json'
      ),
      'https://jitu-bhai-27.github.io/Prompt-Card/packs/pack-v1.1.json'
    );
    assert.equal(
      resolvePackUrl('./pack-v1.1.json', './packs/releases.json'),
      '/packs/pack-v1.1.json'
    );
    assert.equal(
      resolvePackUrl('http://evil.com/a.json', 'https://example.com/releases.json'),
      null
    );
  });
});

describe('releaseLogic — non-destructive merge', () => {
  it('adds only new cards without overwriting user edits, collections, or resurrecting trash', () => {
    const incomingPack = JSON.stringify({
      version: 1,
      packId: 'expansion-v1.1.0',
      packVersion: '1.1.0',
      title: 'Expansion Pack',
      categories: [
        { side: 'frontend', name: 'Performance', order: 2, subCategories: ['Offline'] },
      ],
      cards: [
        {
          id: 'card-1',
          label: 'Original Skeleton Card',
          prompt: 'Original prompt should NOT overwrite user edit',
          effect: 'Original effect',
          side: 'frontend',
          type: 'default',
          category: 'UI',
          subCategory: 'Loading',
          order: 0,
        },
        {
          id: 'card-trashed',
          label: 'Deleted Card',
          prompt: 'Do not resurrect me',
          effect: '',
          side: 'backend',
          type: 'optional',
          category: 'API',
          subCategory: 'Security',
          order: 1,
        },
        {
          id: 'card-new-1',
          label: 'Offline Storage',
          prompt: 'Store 1000+ records in IndexedDB',
          effect: 'Works completely offline',
          side: 'frontend',
          type: 'default',
          category: 'Performance',
          subCategory: 'Offline',
          order: 2,
        },
      ],
    });

    const result = mergeReleasePack(baseLibrary, incomingPack);
    assert.equal(result.error, undefined);
    assert.equal(result.added, 1);
    assert.equal(result.skipped, 2);
    assert.equal(result.invalid, 0);
    assert.equal(result.packId, 'expansion-v1.1.0');

    // User's edited card is preserved untouched
    const card1 = result.nextState.cards.find((c) => c.id === 'card-1');
    assert.equal(card1?.label, 'My Edited Skeleton Card');
    assert.equal(card1?.prompt, 'Custom edited prompt text by user');

    // New card added cleanly
    assert.equal(result.nextState.cards.length, 2);
    assert.ok(result.nextState.cards.some((c) => c.id === 'card-new-1'));

    // Trashed card was NOT resurrected
    assert.ok(!result.nextState.cards.some((c) => c.id === 'card-trashed'));
    assert.equal(result.nextState.deletedCards.length, 1);

    // User's custom collection preserved intact
    assert.equal(result.nextState.collections.length, 1);
    assert.deepEqual(result.nextState.collections[0].cardIds, ['card-1']);

    // New category merged
    assert.ok(result.nextState.categories.some((c) => c.name === 'Performance'));
  });

  it('returns clear error on invalid JSON without mutating library', () => {
    const res = mergeReleasePack(baseLibrary, '{ broken json');
    assert.ok(res.error);
    assert.equal(res.added, 0);
    assert.equal(res.nextState.cards.length, 1);
  });

  it('counts pending releases accurately ignoring installed and dismissed ones', () => {
    const releases = mergeReleaseLists(
      [
        {
          id: 'base-v1.0.0',
          version: '1.0.0',
          title: 'Base',
          releasedAt: '2026-12-28',
          notes: '',
          cardCount: 1000,
          packUrl: './base-pack.json',
          bundled: true,
        },
      ],
      [
        {
          id: 'rel-1.1',
          version: '1.1.0',
          title: '+500 Pack',
          releasedAt: '2027-01-10',
          notes: '',
          cardCount: 500,
          packUrl: 'https://jitu-bhai-27.github.io/Prompt-Card/packs/pack-v1.1.json',
        },
        {
          id: 'rel-1.2',
          version: '1.2.0',
          title: '+200 Pack',
          releasedAt: '2027-02-10',
          notes: '',
          cardCount: 200,
          packUrl: 'https://jitu-bhai-27.github.io/Prompt-Card/packs/pack-v1.2.json',
        },
      ]
    );

    assert.equal(releases[0].id, 'rel-1.2');
    assert.equal(
      getPendingReleaseCount(
        releases,
        [
          {
            id: 'base-v1.0.0',
            version: '1.0.0',
            title: 'Base',
            importedAt: '2026-12-28',
            addedCount: 1000,
            skippedCount: 0,
            source: 'bundled',
          },
        ],
        ['rel-1.1']
      ),
      1
    );
  });
});
