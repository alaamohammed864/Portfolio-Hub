import type { VercelRequest, VercelResponse } from '@vercel/node';
import { loadStoredProjects, mergeManualProjects, readManualProjects } from './_lib/storage.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const [{ payload, source }, manualProjects] = await Promise.all([
      loadStoredProjects(),
      readManualProjects(),
    ]);

    const mergedProjects = mergeManualProjects(payload.projects, manualProjects);

    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=600');

    return res.status(200).json({
      updated: payload.updated,
      pendingCount: payload.pendingCount,
      source,
      projects: mergedProjects,
    });
  } catch (error) {
    console.error('[api/projects] Failed loading projects:', error);
    return res.status(500).json({
      error: 'تعذر تحميل بيانات المشاريع حالياً.',
    });
  }
}
