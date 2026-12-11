import type { VercelRequest, VercelResponse } from '@vercel/node';
import fs from 'node:fs/promises';
import { findBlobCoverUrl, findLocalCoverFile } from './_lib/imageGen.js';
import { isTrustedVercelBlobUrl, sanitizeCoverSlug } from './_lib/sanitize.js';

const ALLOWED_IMAGE_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp']);

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('X-Content-Type-Options', 'nosniff');

  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const rawSlug = Array.isArray(req.query.slug) ? req.query.slug[0] : req.query.slug;
  if (typeof rawSlug !== 'string' || rawSlug.includes('..') || rawSlug.includes('/') || rawSlug.includes('\\')) {
    return res.status(400).json({ error: 'Missing or invalid slug parameter' });
  }

  const safeSlug = sanitizeCoverSlug(rawSlug);
  if (!safeSlug) {
    return res.status(400).json({ error: 'Missing or invalid slug parameter' });
  }

  try {
    const localFile = await findLocalCoverFile(safeSlug);
    if (localFile) {
      const bytes = await fs.readFile(localFile.filePath);
      res.setHeader('Content-Type', localFile.contentType);
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      return res.status(200).send(bytes);
    }

    const blobUrl = await findBlobCoverUrl(safeSlug);
    if (blobUrl && isTrustedVercelBlobUrl(blobUrl)) {
      const upstream = await fetch(blobUrl, {
        redirect: 'error',
        signal: AbortSignal.timeout(10_000),
      });
      if (upstream.ok) {
        const rawType = (upstream.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
        const contentType = ALLOWED_IMAGE_TYPES.has(rawType) ? rawType : 'image/png';
        const arr = await upstream.arrayBuffer();
        res.setHeader('Content-Type', contentType);
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
        return res.status(200).send(Buffer.from(arr));
      }
    }

    return res.status(404).json({ error: 'Cover image not yet generated' });
  } catch (err) {
    console.error('[api/cover] Failed serving cover:', err);
    return res.status(500).json({ error: 'Failed reading cover image' });
  }
}
