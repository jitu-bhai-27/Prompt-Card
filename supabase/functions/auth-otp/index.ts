// Single Supabase Edge Function for BOTH email OTP login steps ("send" and "verify").
// Enforces:
// - Strict email allow-list lookup from public.allowed_emails (returns ONLY "Wrong email ID")
// - shouldCreateUser: false (public sign-up must also be disabled in Supabase Auth dashboard)
// - Server-side rate limiting tracked by BOTH IP and email:
//   3 failed attempts -> 60s lock -> 3 more -> doubling lock (60, 120, 240, ...)
// - 60s resend wait between OTP emails
// - Resets counters after successful verification
// - Never exposes secrets, SMTP keys, or the allow-list

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL') ?? '';
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
const SUPABASE_ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY') ?? '';
const DEFAULT_ALLOWED_ORIGIN = 'https://jitu-bhai-27.github.io';
const ALLOWED_ORIGIN = (Deno.env.get('ALLOWED_ORIGIN') ?? '').trim() || DEFAULT_ALLOWED_ORIGIN;

const ATTEMPTS_PER_STAGE = 3;
const BASE_LOCK_SECONDS = 60;
const RESEND_COOLDOWN_SECONDS = 60;

interface RateRow {
  bucket_key: string;
  failed_attempts: number;
  lock_stage: number;
  locked_until: string | null;
  last_sent_at: string | null;
}

function getCorsHeaders(req: Request): HeadersInit {
  const origin = req.headers.get('origin') ?? '';
  const allowOrigin =
    origin === ALLOWED_ORIGIN ? origin : ALLOWED_ORIGIN;
  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Content-Type': 'application/json',
    'Vary': 'Origin',
  };
}

function jsonResponse(req: Request, status: number, body: Record<string, unknown>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: getCorsHeaders(req),
  });
}

function getClientIp(req: Request): string {
  const forwarded = req.headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first.slice(0, 64);
  }
  const realIp = req.headers.get('x-real-ip')?.trim();
  if (realIp) return realIp.slice(0, 64);
  return 'unknown';
}

function computeNextLock(row: RateRow | null, nowMs: number): {
  failed_attempts: number;
  lock_stage: number;
  locked_until: string | null;
  lockSeconds: number;
} {
  const prevAttempts = row?.failed_attempts ?? 0;
  const prevStage = row?.lock_stage ?? 0;
  const nextAttempts = prevAttempts + 1;

  if (nextAttempts >= ATTEMPTS_PER_STAGE) {
    // Stage 0 (3rd fail) -> 60s, Stage 1 (6th fail) -> 120s, Stage 2 (9th fail) -> 240s...
    // Exact spec: "3 attempts -> 60s lock -> 3 more -> doubling lock (60, 120, 240...)"
    const exponent = Math.max(0, prevStage);
    const lockSeconds = BASE_LOCK_SECONDS * Math.pow(2, exponent);
    return {
      failed_attempts: 0,
      lock_stage: prevStage + 1,
      locked_until: new Date(nowMs + lockSeconds * 1000).toISOString(),
      lockSeconds,
    };
  }

  return {
    failed_attempts: nextAttempts,
    lock_stage: prevStage,
    locked_until: null,
    lockSeconds: 0,
  };
}

function remainingLockSeconds(row: RateRow | null, nowMs: number): number {
  if (!row?.locked_until) return 0;
  const untilMs = Date.parse(row.locked_until);
  if (!Number.isFinite(untilMs) || untilMs <= nowMs) return 0;
  return Math.ceil((untilMs - nowMs) / 1000);
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: getCorsHeaders(req) });
  }
  if (req.method !== 'POST') {
    return jsonResponse(req, 405, { error: 'Method not allowed' });
  }
  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY || !SUPABASE_ANON_KEY) {
    return jsonResponse(req, 500, { error: 'Server configuration missing' });
  }

  let payload: { action?: unknown; email?: unknown; token?: unknown };
  try {
    payload = await req.json();
  } catch {
    return jsonResponse(req, 400, { error: 'Invalid JSON body' });
  }

  const action = typeof payload.action === 'string' ? payload.action : '';
  const email = typeof payload.email === 'string' ? payload.email.trim().toLowerCase() : '';
  const token = typeof payload.token === 'string' ? payload.token.trim().replace(/\s+/g, '') : '';

  if (action !== 'send' && action !== 'verify') {
    return jsonResponse(req, 400, { error: 'Invalid action' });
  }
  if (!email || !email.includes('@') || email.length > 254) {
    return jsonResponse(req, 400, { error: 'Wrong email ID' });
  }

  const adminClient = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const authClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const ip = getClientIp(req);
  const ipKey = `ip:${ip}`;
  const emailKey = `email:${email}`;
  const nowMs = Date.now();

  const readBucket = async (key: string): Promise<RateRow | null> => {
    const { data } = await adminClient
      .from('auth_rate_limits')
      .select('bucket_key, failed_attempts, lock_stage, locked_until, last_sent_at')
      .eq('bucket_key', key)
      .maybeSingle();
    return (data as RateRow | null) ?? null;
  };

  const [ipBucket, emailBucket] = await Promise.all([
    readBucket(ipKey),
    readBucket(emailKey),
  ]);

  const activeLock = Math.max(
    remainingLockSeconds(ipBucket, nowMs),
    remainingLockSeconds(emailBucket, nowMs)
  );
  if (activeLock > 0) {
    return jsonResponse(req, 429, {
      error: `Too many attempts. Try again in ${activeLock}s.`,
      lockedSeconds: activeLock,
    });
  }

  const recordFailure = async (): Promise<number> => {
    const nextIp = computeNextLock(ipBucket, nowMs);
    const nextEmail = computeNextLock(emailBucket, nowMs);

    await Promise.all([
      adminClient.from('auth_rate_limits').upsert({
        bucket_key: ipKey,
        failed_attempts: nextIp.failed_attempts,
        lock_stage: nextIp.lock_stage,
        locked_until: nextIp.locked_until,
        last_sent_at: ipBucket?.last_sent_at ?? null,
        updated_at: new Date(nowMs).toISOString(),
      }),
      adminClient.from('auth_rate_limits').upsert({
        bucket_key: emailKey,
        failed_attempts: nextEmail.failed_attempts,
        lock_stage: nextEmail.lock_stage,
        locked_until: nextEmail.locked_until,
        last_sent_at: emailBucket?.last_sent_at ?? null,
        updated_at: new Date(nowMs).toISOString(),
      }),
    ]);

    return Math.max(nextIp.lockSeconds, nextEmail.lockSeconds);
  };

  const clearBuckets = async (): Promise<void> => {
    await adminClient
      .from('auth_rate_limits')
      .delete()
      .in('bucket_key', [ipKey, emailKey]);
  };

  // Check allow-list first on BOTH send and verify
  const { data: allowedRow, error: allowError } = await adminClient
    .from('allowed_emails')
    .select('email')
    .eq('email', email)
    .maybeSingle();

  if (allowError) {
    return jsonResponse(req, 500, { error: 'Could not verify email' });
  }

  if (!allowedRow) {
    const lockedSeconds = await recordFailure();
    return jsonResponse(req, lockedSeconds > 0 ? 429 : 403, {
      error: 'Wrong email ID',
      lockedSeconds: lockedSeconds > 0 ? lockedSeconds : undefined,
    });
  }

  if (action === 'send') {
    // Enforce 60s resend wait per email
    if (emailBucket?.last_sent_at) {
      const elapsedSec = Math.floor((nowMs - Date.parse(emailBucket.last_sent_at)) / 1000);
      if (elapsedSec < RESEND_COOLDOWN_SECONDS) {
        const resendWaitSeconds = RESEND_COOLDOWN_SECONDS - elapsedSec;
        return jsonResponse(req, 429, {
          error: `Please wait ${resendWaitSeconds}s before requesting another code.`,
          resendWaitSeconds,
        });
      }
    }

    const { error: otpError } = await authClient.auth.signInWithOtp({
      email,
      options: {
        shouldCreateUser: false,
      },
    });

    if (otpError) {
      const msg = otpError.message.toLowerCase();
      if (msg.includes('signups not allowed') || msg.includes('user not found')) {
        const lockedSeconds = await recordFailure();
        return jsonResponse(req, lockedSeconds > 0 ? 429 : 403, {
          error: 'Wrong email ID',
          lockedSeconds: lockedSeconds > 0 ? lockedSeconds : undefined,
        });
      }
      return jsonResponse(req, 400, { error: 'Could not send login code. Please try again.' });
    }

    await adminClient.from('auth_rate_limits').upsert({
      bucket_key: emailKey,
      failed_attempts: emailBucket?.failed_attempts ?? 0,
      lock_stage: emailBucket?.lock_stage ?? 0,
      locked_until: null,
      last_sent_at: new Date(nowMs).toISOString(),
      updated_at: new Date(nowMs).toISOString(),
    });

    return jsonResponse(req, 200, {
      ok: true,
      resendWaitSeconds: RESEND_COOLDOWN_SECONDS,
      expiresMinutes: 10,
    });
  }

  // action === 'verify'
  if (!/^\d{6,8}$/.test(token)) {
    const lockedSeconds = await recordFailure();
    return jsonResponse(req, lockedSeconds > 0 ? 429 : 400, {
      error:
        lockedSeconds > 0
          ? `Too many wrong codes. Try again in ${lockedSeconds}s.`
          : 'Invalid or expired code.',
      lockedSeconds: lockedSeconds > 0 ? lockedSeconds : undefined,
    });
  }

  const { data: verifyData, error: verifyError } = await authClient.auth.verifyOtp({
    email,
    token,
    type: 'email',
  });

  if (verifyError || !verifyData.session) {
    const lockedSeconds = await recordFailure();
    return jsonResponse(req, lockedSeconds > 0 ? 429 : 401, {
      error:
        lockedSeconds > 0
          ? `Too many wrong codes. Try again in ${lockedSeconds}s.`
          : 'Invalid or expired code.',
      lockedSeconds: lockedSeconds > 0 ? lockedSeconds : undefined,
    });
  }

  await clearBuckets();

  return jsonResponse(req, 200, {
    ok: true,
    session: {
      access_token: verifyData.session.access_token,
      refresh_token: verifyData.session.refresh_token,
    },
  });
});
