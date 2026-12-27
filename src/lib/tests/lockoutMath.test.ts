import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  createInitialLockoutState,
  formatCountdown,
  getRemainingSeconds,
  recordLockoutFailure,
} from '../../features/auth/lockoutMath';

describe('lockoutMath', () => {
  it('locks for 60s after 3 failures, then 120s after 3 more, then 240s after 3 more', () => {
    const t0 = 1_000_000;
    let state = createInitialLockoutState();

    // First 2 failures: no lock
    assert.equal(recordLockoutFailure(state, t0).lockSeconds, 0);
    state = recordLockoutFailure(state, t0).nextState;
    assert.equal(recordLockoutFailure(state, t0).lockSeconds, 0);
    state = recordLockoutFailure(state, t0).nextState;

    // 3rd failure -> 60s
    let step = recordLockoutFailure(state, t0);
    assert.equal(step.lockSeconds, 60);
    state = step.nextState;
    assert.equal(getRemainingSeconds(state.lockedUntilMs, t0), 60);
    assert.equal(getRemainingSeconds(state.lockedUntilMs, t0 + 61_000), 0);

    // 3 more failures -> 120s
    state = recordLockoutFailure(state, t0).nextState;
    state = recordLockoutFailure(state, t0).nextState;
    step = recordLockoutFailure(state, t0);
    assert.equal(step.lockSeconds, 120);
    state = step.nextState;

    // 3 more failures -> 240s
    state = recordLockoutFailure(state, t0).nextState;
    state = recordLockoutFailure(state, t0).nextState;
    step = recordLockoutFailure(state, t0);
    assert.equal(step.lockSeconds, 240);
  });

  it('formats countdown cleanly', () => {
    assert.equal(formatCountdown(0), '0s');
    assert.equal(formatCountdown(45), '45s');
    assert.equal(formatCountdown(60), '1:00');
    assert.equal(formatCountdown(125), '2:05');
  });
});
