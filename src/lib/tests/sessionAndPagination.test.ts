import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  createSessionMeta,
  getRemainingSessionMs,
  isSessionMetaExpired,
  SESSION_MAX_AGE_MS,
} from '../../features/auth/sessionPolicy';
import { collectAllPages } from '../../services/pagination';

describe('sessionPolicy (24h cap)', () => {
  it('stays active throughout the 24-hour window and expires strictly at 24h', () => {
    const start = Date.parse('2026-12-27T00:00:00.000Z');
    const meta = createSessionMeta('user-1', start);

    assert.equal(isSessionMetaExpired(meta, 'user-1', start + 1000), false);
    assert.equal(
      isSessionMetaExpired(meta, 'user-1', start + SESSION_MAX_AGE_MS - 1000),
      false
    );
    assert.equal(isSessionMetaExpired(meta, 'user-1', start + SESSION_MAX_AGE_MS), true);
    assert.equal(getRemainingSessionMs(meta, start + 3600_000), SESSION_MAX_AGE_MS - 3600_000);
  });

  it('rejects mismatched user IDs and tampered future expiresAt', () => {
    const start = Date.parse('2026-12-27T00:00:00.000Z');
    const meta = createSessionMeta('user-1', start);

    assert.equal(isSessionMetaExpired(meta, 'user-2', start + 1000), true);

    const tampered = { ...meta, expiresAt: start + 10 * SESSION_MAX_AGE_MS };
    assert.equal(isSessionMetaExpired(tampered, 'user-1', start + SESSION_MAX_AGE_MS), true);
    assert.equal(getRemainingSessionMs(tampered, start), SESSION_MAX_AGE_MS);
  });

  it('bounds session expiry by both server JWT exp and the 24-hour maximum', () => {
    const start = Date.parse('2026-12-27T00:00:00.000Z');
    const oneHourToken = createSessionMeta('user-1', start, start + 3600_000);
    assert.equal(oneHourToken.expiresAt, start + 3600_000);
    assert.equal(isSessionMetaExpired(oneHourToken, 'user-1', start + 3600_000), true);

    const sevenDayToken = createSessionMeta('user-1', start, start + 7 * SESSION_MAX_AGE_MS);
    assert.equal(sevenDayToken.expiresAt, start + SESSION_MAX_AGE_MS);
  });
});

describe('collectAllPages (1,000+ cards)', () => {
  it('fetches multiple pages seamlessly beyond 1,000 rows without skipping or duplicating', async () => {
    const dataset = Array.from({ length: 2450 }, (_, i) => ({ id: `c-${i}` }));
    const calls: [number, number][] = [];

    const result = await collectAllPages(async (from, to) => {
      calls.push([from, to]);
      return dataset.slice(from, to + 1);
    }, 1000);

    assert.equal(result.length, 2450);
    assert.equal(result[0].id, 'c-0');
    assert.equal(result[2449].id, 'c-2449');
    assert.deepEqual(calls, [
      [0, 999],
      [1000, 1999],
      [2000, 2999],
    ]);
  });

  it('stops cleanly when dataset is empty or an exact multiple of pageSize', async () => {
    const empty = await collectAllPages(async () => [], 1000);
    assert.equal(empty.length, 0);

    const exact = Array.from({ length: 2000 }, (_, i) => i);
    const res = await collectAllPages(async (from, to) => exact.slice(from, to + 1), 1000);
    assert.equal(res.length, 2000);
  });
});
