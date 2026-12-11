import assert from 'node:assert/strict';
import type { IncomingMessage } from 'node:http';
import test from 'node:test';
import {
  authenticateAdminLogin,
  checkAdminLoginRateLimit,
  clearAdminLoginFailures,
  createAdminSessionToken,
  getAdminAuthState,
  hashPasswordScrypt,
  isSyncRequestAuthorized,
  recordAdminLoginFailure,
  verifyAdminSessionToken,
  verifyPasswordScrypt,
} from './auth.js';

function mockReq(headers: Record<string, string> = {}, remoteAddress = '127.0.0.1'): IncomingMessage {
  return {
    headers,
    socket: { remoteAddress },
  } as unknown as IncomingMessage;
}

test('hashPasswordScrypt and verifyPasswordScrypt verify matching passwords only', () => {
  const hash = hashPasswordScrypt('StrongPass#2026');
  assert.equal(verifyPasswordScrypt('StrongPass#2026', hash), true);
  assert.equal(verifyPasswordScrypt('WrongPass#2026', hash), false);
});

test('admin session tokens verify valid HMAC signatures and reject tampering', () => {
  const token = createAdminSessionToken();
  assert.equal(verifyAdminSessionToken(token), true);
  const tampered = `${token.slice(0, -4)}AAAA`;
  assert.equal(verifyAdminSessionToken(tampered), false);
  assert.equal(verifyAdminSessionToken(''), false);
});

test('isSyncRequestAuthorized authorizes valid SYNC_SECRET, CRON_SECRET, or session token and rejects missing/wrong bearer', () => {
  const prevSync = process.env.SYNC_SECRET;
  const prevCron = process.env.CRON_SECRET;
  process.env.SYNC_SECRET = 'sync-secret-test-value';
  process.env.CRON_SECRET = 'cron-secret-test-value';

  try {
    assert.equal(isSyncRequestAuthorized(mockReq({})), false);
    assert.equal(isSyncRequestAuthorized(mockReq({ authorization: 'Bearer wrong' })), false);
    assert.equal(isSyncRequestAuthorized(mockReq({ authorization: 'Bearer sync-secret-test-value' })), true);
    assert.equal(isSyncRequestAuthorized(mockReq({ authorization: 'Bearer cron-secret-test-value' })), true);
    const session = createAdminSessionToken();
    assert.equal(isSyncRequestAuthorized(mockReq({ authorization: `Bearer ${session}` })), true);
  } finally {
    process.env.SYNC_SECRET = prevSync;
    process.env.CRON_SECRET = prevCron;
  }
});

test('getAdminAuthState and authenticateAdminLogin fail closed on Vercel when ADMIN_PASSWORD is unset', async () => {
  const prevVercel = process.env.VERCEL;
  const prevPass = process.env.ADMIN_PASSWORD;
  process.env.VERCEL = '1';
  delete process.env.ADMIN_PASSWORD;

  try {
    const state = await getAdminAuthState();
    assert.equal(state.configurationRequired, true);
    assert.equal(state.needsBootstrap, false);

    const loginRes = await authenticateAdminLogin('AttemptBootstrap123', true);
    assert.equal(loginRes.ok, false);
  } finally {
    if (prevVercel === undefined) delete process.env.VERCEL;
    else process.env.VERCEL = prevVercel;
    if (prevPass === undefined) delete process.env.ADMIN_PASSWORD;
    else process.env.ADMIN_PASSWORD = prevPass;
  }
});

test('admin login rate limiter blocks after 8 consecutive failures and clears on success', () => {
  const req = mockReq({ 'x-forwarded-for': '203.0.113.55' });
  clearAdminLoginFailures(req);

  for (let i = 0; i < 8; i++) {
    assert.equal(checkAdminLoginRateLimit(req).allowed, true);
    recordAdminLoginFailure(req);
  }

  const blocked = checkAdminLoginRateLimit(req);
  assert.equal(blocked.allowed, false);
  assert.ok(blocked.retryAfterSeconds > 0);

  clearAdminLoginFailures(req);
  assert.equal(checkAdminLoginRateLimit(req).allowed, true);
});
