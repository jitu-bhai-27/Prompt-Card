export const ATTEMPTS_PER_STAGE = 3;
export const BASE_LOCK_SECONDS = 60;
export const RESEND_COOLDOWN_SECONDS = 60;

export interface LockoutState {
  failedAttempts: number;
  lockStage: number;
  lockedUntilMs: number | null;
}

export function createInitialLockoutState(): LockoutState {
  return {
    failedAttempts: 0,
    lockStage: 0,
    lockedUntilMs: null,
  };
}

/**
 * Mirrors server-side Edge Function lockout math:
 * 3 failed attempts -> 60s lock -> 3 more -> 120s -> 3 more -> 240s...
 */
export function recordLockoutFailure(
  prev: LockoutState,
  nowMs: number
): { nextState: LockoutState; lockSeconds: number } {
  const nextAttempts = prev.failedAttempts + 1;
  if (nextAttempts >= ATTEMPTS_PER_STAGE) {
    const lockSeconds = BASE_LOCK_SECONDS * Math.pow(2, Math.max(0, prev.lockStage));
    return {
      nextState: {
        failedAttempts: 0,
        lockStage: prev.lockStage + 1,
        lockedUntilMs: nowMs + lockSeconds * 1000,
      },
      lockSeconds,
    };
  }
  return {
    nextState: {
      failedAttempts: nextAttempts,
      lockStage: prev.lockStage,
      lockedUntilMs: null,
    },
    lockSeconds: 0,
  };
}

export function getRemainingSeconds(lockedUntilMs: number | null, nowMs: number): number {
  if (!lockedUntilMs || lockedUntilMs <= nowMs) return 0;
  return Math.ceil((lockedUntilMs - nowMs) / 1000);
}

export function formatCountdown(seconds: number): string {
  const clamped = Math.max(0, Math.ceil(seconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  if (mins === 0) return `${secs}s`;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}
