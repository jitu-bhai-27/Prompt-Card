export const SESSION_MAX_AGE_MS = 24 * 60 * 60 * 1000; // 24 hours hard ceiling
export const SESSION_CHECK_INTERVAL_MS = 60 * 1000; // check every 60 seconds

export interface SessionMeta {
  userId: string;
  loginAt: number;
  expiresAt: number;
}

/**
 * Creates a session window bounded by BOTH the server-issued access token expiry
 * and the strict 24-hour maximum lifetime.
 */
export function createSessionMeta(
  userId: string,
  nowMs = Date.now(),
  tokenExpiresAtMs?: number
): SessionMeta {
  const maxExpiry = nowMs + SESSION_MAX_AGE_MS;
  const expiresAt =
    typeof tokenExpiresAtMs === 'number' && Number.isFinite(tokenExpiresAtMs)
      ? Math.min(tokenExpiresAtMs, maxExpiry)
      : maxExpiry;
  return {
    userId,
    loginAt: nowMs,
    expiresAt,
  };
}

/**
 * Checks whether a persisted session metadata record is valid for `userId`
 * and still within the 24-hour maximum session lifetime.
 */
export function isSessionMetaExpired(
  meta: SessionMeta | null,
  expectedUserId: string,
  nowMs = Date.now()
): boolean {
  if (!meta) return true;
  if (meta.userId !== expectedUserId) return true;
  if (!Number.isFinite(meta.loginAt) || !Number.isFinite(meta.expiresAt)) return true;
  if (meta.loginAt > nowMs + 60_000) return true; // guard against invalid future clock skew
  const effectiveExpiry = Math.min(meta.expiresAt, meta.loginAt + SESSION_MAX_AGE_MS);
  return nowMs >= effectiveExpiry;
}

/**
 * Returns remaining milliseconds before the 24-hour hard session cap expires.
 */
export function getRemainingSessionMs(meta: SessionMeta | null, nowMs = Date.now()): number {
  if (!meta || !Number.isFinite(meta.expiresAt) || !Number.isFinite(meta.loginAt)) return 0;
  const effectiveExpiry = Math.min(meta.expiresAt, meta.loginAt + SESSION_MAX_AGE_MS);
  return Math.max(0, effectiveExpiry - nowMs);
}
