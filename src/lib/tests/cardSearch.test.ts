import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  editDistance,
  filterCards,
  formatSearchMatchLabel,
  matchesCardSearch,
} from '../../features/cards/cardSearch';
import type { PromptCard } from '../../types';

const SAMPLE_CARDS: PromptCard[] = [
  {
    id: 'c1',
    label: 'Skeleton Loading State',
    prompt: 'Render shimmer placeholders matching final layout dimensions.',
    effect: 'Prevents layout shift while content loads.',
    side: 'frontend',
    type: 'default',
    category: 'UI Feedback',
    subCategory: 'Loading',
    order: 0,
  },
  {
    id: 'c2',
    label: 'Retry Exponential Backoff',
    prompt: 'Retry failed idempotent HTTP requests with jittered backoff.',
    effect: 'Improves resilience during transient outages.',
    side: 'backend',
    type: 'on-demand',
    category: 'Networking',
    subCategory: 'Resilience',
    order: 1,
  },
  {
    id: 'c3',
    label: 'Strict Input Guard',
    prompt: 'Validate request payload schema before running database queries.',
    effect: 'Blocks malformed data at the API boundary.',
    side: 'backend',
    type: 'optional',
    category: 'Security',
    subCategory: 'Validation',
    order: 2,
  },
];

describe('cardSearch', () => {
  it('computes bounded Damerau-Levenshtein distance including transpositions', () => {
    assert.equal(editDistance('skeleton', 'skelton', 2), 1);
    assert.equal(editDistance('load', 'laod', 2), 1);
    assert.ok(editDistance('alpha', 'omega', 2) > 2);
  });

  it('matches partial words, any order, any case across label, prompt, and effect', () => {
    assert.equal(matchesCardSearch(SAMPLE_CARDS[0], 'load'), true);
    assert.equal(matchesCardSearch(SAMPLE_CARDS[0], 'SHIFT SKELETON'), true);
    assert.equal(matchesCardSearch(SAMPLE_CARDS[0], 'shimm dimens'), true);
    assert.equal(matchesCardSearch(SAMPLE_CARDS[1], 'jitter retry'), true);
  });

  it('tolerates small typos for longer tokens', () => {
    assert.equal(matchesCardSearch(SAMPLE_CARDS[0], 'skelton'), true);
    assert.equal(matchesCardSearch(SAMPLE_CARDS[1], 'expnential backof'), true);
  });

  it('strictly excludes category, subCategory, side, and type fields', () => {
    // "UI Feedback" is only in category, not label/prompt/effect
    assert.equal(matchesCardSearch(SAMPLE_CARDS[0], 'feedback'), false);
    // "frontend" is only in side
    assert.equal(matchesCardSearch(SAMPLE_CARDS[0], 'frontend'), false);
    // "on-demand" is only in type
    assert.equal(matchesCardSearch(SAMPLE_CARDS[1], 'on-demand'), false);
  });

  it('filters cards cleanly and formats singular/plural match labels', () => {
    const matchedLoad = filterCards(SAMPLE_CARDS, {
      search: 'load',
      side: 'all',
      type: 'all',
      categoryFilter: null,
    });
    assert.deepEqual(matchedLoad.map((c) => c.id), ['c1', 'c3']);
    const matchedSkel = filterCards(SAMPLE_CARDS, {
      search: 'skeleton',
      side: 'all',
      type: 'all',
      categoryFilter: null,
    });
    assert.deepEqual(matchedSkel.map((c) => c.id), ['c1']);
    assert.equal(formatSearchMatchLabel(1, 'skeleton'), '1 card matches "skeleton"');
    assert.equal(formatSearchMatchLabel(12, 'load'), '12 cards match "load"');
    assert.equal(formatSearchMatchLabel(0, '   '), '');
  });
});
