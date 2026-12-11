import type { VercelRequest, VercelResponse } from '@vercel/node';
import { isSyncRequestAuthorized } from './_lib/auth.js';
import { generateAndSaveRepoCover, isQuotaOrPaidKeyError } from './_lib/imageGen.js';
import { sanitizeErrorForClient } from './_lib/sanitize.js';
import { loadStoredProjects, saveStoredProjects } from './_lib/storage.js';

const MAX_COVERS_PER_BATCH = 6;

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  if (!isSyncRequestAuthorized(req)) {
    return res.status(401).json({ error: 'Unauthorized: missing or invalid admin credentials.' });
  }

  try {
    const { payload } = await loadStoredProjects();
    const updatedProjects = [...payload.projects];

    let generatedNow = 0;
    let remainingMissing = 0;
    const errors: string[] = [];
    let quotaBlocked = false;

    for (let i = 0; i < updatedProjects.length; i++) {
      const proj = updatedProjects[i];
      if (proj.imageUrl) continue;

      if (quotaBlocked || generatedNow >= MAX_COVERS_PER_BATCH) {
        remainingMissing += 1;
        continue;
      }

      try {
        const coverUrl = await generateAndSaveRepoCover(proj);
        updatedProjects[i] = { ...proj, imageUrl: coverUrl };
        generatedNow += 1;
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        errors.push(`${proj.slug}: ${sanitizeErrorForClient(err, 'Image generation failed')}`);
        remainingMissing += 1;
        if (isQuotaOrPaidKeyError(msg)) {
          quotaBlocked = true;
        }
      }
    }

    if (generatedNow > 0) {
      await saveStoredProjects({
        updated: new Date().toISOString(),
        pendingCount: payload.pendingCount,
        projects: updatedProjects,
      });
    }

    return res.status(quotaBlocked && generatedNow === 0 ? 402 : 200).json({
      ok: !(quotaBlocked && generatedNow === 0),
      generatedNow,
      remainingMissing,
      quotaBlocked,
      errors,
      message: quotaBlocked
        ? 'يتطلب توليد صور الذكاء الاصطناعي عبر gemini-3.1-flash-lite-image تفعيل مفتاح Gemini API مدفوع (Paid Key).'
        : `تم توليد ${generatedNow} صورة بالذكاء الاصطناعي وتبقى ${remainingMissing} مستودعاً.`,
    });
  } catch (err) {
    console.error('[api/covers] Failed batch cover generation:', err);
    return res.status(500).json({
      ok: false,
      error: 'تعذر إكمال توليد الصور على الخادم.',
    });
  }
}
