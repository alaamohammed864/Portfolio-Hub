import type { VercelRequest, VercelResponse } from '@vercel/node';
import {
  authenticateAdminLogin,
  extractBearerToken,
  getAdminAuthState,
  verifyAdminSessionToken,
} from './_lib/auth';

export default async function handler(req: VercelRequest, res: VercelResponse) {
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
    const body = (req.body || {}) as { password?: unknown; bootstrap?: unknown };
    const password = typeof body.password === 'string' ? body.password : '';
    const isBootstrap = Boolean(body.bootstrap);

    const result = await authenticateAdminLogin(password, isBootstrap);
    if (!result.ok || !result.token) {
      return res.status(401).json({ ok: false, error: result.error || 'فشل التحقق.' });
    }

    return res.status(200).json({
      ok: true,
      token: result.token,
    });
  }

  res.setHeader('Allow', 'GET, POST');
  return res.status(405).json({ error: 'Method not allowed' });
}
