import type { VercelRequest, VercelResponse } from '@vercel/node';
import {
  authenticateAdminLogin,
  checkAdminLoginRateLimit,
  clearAdminLoginFailures,
  extractBearerToken,
  getAdminAuthState,
  recordAdminLoginFailure,
  verifyAdminSessionToken,
} from './_lib/auth.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  if (req.method === 'GET') {
    const [state, token] = await Promise.all([
      getAdminAuthState(),
      Promise.resolve(extractBearerToken(req)),
    ]);

    return res.status(200).json({
      ...state,
      authenticated: token ? verifyAdminSessionToken(token) : false,
    });
  }

  if (req.method === 'POST') {
    const rate = checkAdminLoginRateLimit(req);
    if (!rate.allowed) {
      res.setHeader('Retry-After', String(rate.retryAfterSeconds));
      return res.status(429).json({
        ok: false,
        error: 'تم تجاوز عدد محاولات الدخول المسموح بها. يرجى المحاولة لاحقاً.',
      });
    }

    if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
      return res.status(400).json({ ok: false, error: 'صيغة الطلب غير صالحة.' });
    }

    const body = req.body as { password?: unknown; bootstrap?: unknown };
    const password = typeof body.password === 'string' ? body.password : '';
    const isBootstrap = body.bootstrap === true;

    const result = await authenticateAdminLogin(password, isBootstrap);
    if (!result.ok || !result.token) {
      recordAdminLoginFailure(req);
      return res.status(401).json({ ok: false, error: result.error || 'فشل التحقق.' });
    }

    clearAdminLoginFailures(req);
    return res.status(200).json({
      ok: true,
      token: result.token,
    });
  }

  res.setHeader('Allow', 'GET, POST');
  return res.status(405).json({ error: 'Method not allowed' });
}
