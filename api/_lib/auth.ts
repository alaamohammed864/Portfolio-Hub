import crypto from 'node:crypto';
import type { IncomingMessage } from 'node:http';
import { loadAdminConfig, saveAdminConfig } from './storage.js';

const SESSION_TTL_MS = 2 * 60 * 60 * 1000; // 2 hours
const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const RATE_LIMIT_MAX_ATTEMPTS = 8;

// Ephemeral fallback signing secret if SYNC_SECRET/ADMIN_PASSWORD/CRON_SECRET are unset in local preview
const EPHEMERAL_SIGNING_KEY = crypto.randomBytes(32).toString('hex');

const failedLoginAttempts = new Map<string, { count: number; resetAt: number }>();

function getDerivedSigningKey(): Buffer {
  const baseSecret =
    process.env.SYNC_SECRET?.trim() ||
    process.env.CRON_SECRET?.trim() ||
    process.env.ADMIN_PASSWORD?.trim() ||
    EPHEMERAL_SIGNING_KEY;

  return crypto
    .createHmac('sha256', baseSecret)
    .update('portfolio-hub:admin-session-key:v1')
    .digest();
}

function timingSafeCompare(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function isProductionHosted(): boolean {
  return process.env.VERCEL === '1' || Boolean(process.env.VERCEL_ENV);
}

export function getClientIp(req: IncomingMessage): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim().slice(0, 64);
  }
  if (Array.isArray(forwarded) && forwarded[0]) {
    return forwarded[0].split(',')[0].trim().slice(0, 64);
  }
  return req.socket?.remoteAddress || 'unknown';
}

export function checkAdminLoginRateLimit(req: IncomingMessage): {
  allowed: boolean;
  retryAfterSeconds: number;
} {
  const ip = getClientIp(req);
  const now = Date.now();
  const entry = failedLoginAttempts.get(ip);
  if (!entry) {
    return { allowed: true, retryAfterSeconds: 0 };
  }
  if (entry.resetAt <= now) {
    failedLoginAttempts.delete(ip);
    return { allowed: true, retryAfterSeconds: 0 };
  }
  if (entry.count >= RATE_LIMIT_MAX_ATTEMPTS) {
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)),
    };
  }
  return { allowed: true, retryAfterSeconds: 0 };
}

export function recordAdminLoginFailure(req: IncomingMessage): void {
  const ip = getClientIp(req);
  const now = Date.now();
  if (failedLoginAttempts.size > 1000) {
    for (const [k, v] of failedLoginAttempts.entries()) {
      if (v.resetAt <= now) failedLoginAttempts.delete(k);
    }
    if (failedLoginAttempts.size > 1000) {
      failedLoginAttempts.clear();
    }
  }

  const existing = failedLoginAttempts.get(ip);
  if (!existing || existing.resetAt <= now) {
    failedLoginAttempts.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
  } else {
    existing.count += 1;
  }
}

export function clearAdminLoginFailures(req: IncomingMessage): void {
  failedLoginAttempts.delete(getClientIp(req));
}

export function hashPasswordScrypt(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPasswordScrypt(password: string, stored: string): boolean {
  const [salt, expectedHash] = stored.split(':');
  if (!salt || !expectedHash) return false;
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return timingSafeCompare(derived, expectedHash);
}

export function extractBearerToken(req: IncomingMessage): string {
  const header = req.headers.authorization;
  if (!header || typeof header !== 'string') return '';
  const match = header.match(/^Bearer\s+(.+)$/i);
  return match ? match[1].trim() : '';
}

/**
 * Create a short-lived HMAC-signed admin session token (held in browser memory only).
 */
export function createAdminSessionToken(): string {
  const now = Date.now();
  const payload = JSON.stringify({
    role: 'admin',
    iat: now,
    exp: now + SESSION_TTL_MS,
    jti: crypto.randomBytes(8).toString('hex'),
  });
  const encoded = Buffer.from(payload, 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', getDerivedSigningKey())
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifyAdminSessionToken(token: string): boolean {
  if (!token || !token.includes('.')) return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return false;

  const expectedSig = crypto
    .createHmac('sha256', getDerivedSigningKey())
    .update(encoded)
    .digest('base64url');

  if (!timingSafeCompare(sig, expectedSig)) return false;

  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as {
      role?: string;
      iat?: number;
      exp?: number;
    };
    const now = Date.now();
    if (parsed.role !== 'admin') return false;
    if (typeof parsed.exp !== 'number' || !Number.isFinite(parsed.exp)) return false;
    if (parsed.exp <= now || parsed.exp > now + SESSION_TTL_MS + 60_000) return false;
    if (typeof parsed.iat === 'number' && parsed.iat > now + 60_000) return false;
    return true;
  } catch {
    return false;
  }
}

/**
 * Verify if a request is authorized to trigger /api/sync or /api/covers via:
 * 1) SYNC_SECRET Bearer token
 * 2) CRON_SECRET Bearer token (Vercel Cron automatic Authorization header)
 * 3) Valid /admin session Bearer token
 */
export function isSyncRequestAuthorized(req: IncomingMessage): boolean {
  const token = extractBearerToken(req);
  if (!token) return false;

  const syncSecret = process.env.SYNC_SECRET?.trim();
  if (syncSecret && timingSafeCompare(token, syncSecret)) {
    return true;
  }

  const cronSecret = process.env.CRON_SECRET?.trim();
  if (cronSecret && timingSafeCompare(token, cronSecret)) {
    return true;
  }

  if (verifyAdminSessionToken(token)) {
    return true;
  }

  return false;
}

/**
 * Check whether ADMIN_PASSWORD env var or a local preview bootstrap hash is configured.
 * In hosted Vercel production without ADMIN_PASSWORD, fail closed (configurationRequired: true).
 */
export async function getAdminAuthState(): Promise<{
  envConfigured: boolean;
  needsBootstrap: boolean;
  configurationRequired: boolean;
}> {
  const envPass = process.env.ADMIN_PASSWORD?.trim();
  if (envPass) {
    return { envConfigured: true, needsBootstrap: false, configurationRequired: false };
  }
  if (isProductionHosted()) {
    return { envConfigured: false, needsBootstrap: false, configurationRequired: true };
  }
  const stored = await loadAdminConfig();
  return {
    envConfigured: false,
    needsBootstrap: !stored?.passwordHash,
    configurationRequired: false,
  };
}

/**
 * Verify admin login password or perform one-time local preview bootstrap claim when ADMIN_PASSWORD is unset.
 */
export async function authenticateAdminLogin(password: string, isBootstrapClaim: boolean): Promise<{
  ok: boolean;
  token?: string;
  error?: string;
}> {
  const trimmed = password.trim();
  if (trimmed.length < 6 || trimmed.length > 256) {
    return { ok: false, error: 'كلمة المرور يجب أن تكون بين 6 و256 حرفاً.' };
  }

  const envPass = process.env.ADMIN_PASSWORD?.trim();
  if (envPass) {
    if (timingSafeCompare(trimmed, envPass)) {
      return { ok: true, token: createAdminSessionToken() };
    }
    return { ok: false, error: 'كلمة المرور غير صحيحة.' };
  }

  if (isProductionHosted()) {
    return {
      ok: false,
      error: 'يجب ضبط ADMIN_PASSWORD في متغيرات البيئة على Vercel لتفعيل لوحة الإدارة.',
    };
  }

  const stored = await loadAdminConfig();
  if (!stored?.passwordHash) {
    if (!isBootstrapClaim) {
      return { ok: false, error: 'يرجى تعيين كلمة مرور الإدارة لأول مرة.' };
    }
    await saveAdminConfig({
      passwordHash: hashPasswordScrypt(trimmed),
      claimedAt: new Date().toISOString(),
    });
    return { ok: true, token: createAdminSessionToken() };
  }

  if (verifyPasswordScrypt(trimmed, stored.passwordHash)) {
    return { ok: true, token: createAdminSessionToken() };
  }

  return { ok: false, error: 'كلمة المرور غير صحيحة.' };
}
