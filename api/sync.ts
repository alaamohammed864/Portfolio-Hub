import type { VercelRequest, VercelResponse } from '@vercel/node';
import { isSyncRequestAuthorized } from './_lib/auth.js';
import { collectRepoContext, fetchPublicGitHubRepos } from './_lib/github.js';
import { generateAndSaveRepoCover, isQuotaOrPaidKeyError } from './_lib/imageGen.js';
import { summarizeRepository } from './_lib/llm.js';
import { sanitizeErrorForClient } from './_lib/sanitize.js';
import { loadStoredProjects, readSeedProjects, saveStoredProjects } from './_lib/storage.js';
import type { ProjectRecord, SyncRunResult } from './_lib/types.js';
import { fetchVercelLiveUrls, type VercelLinkedProjectInfo } from './_lib/vercel.js';

const MAX_SUMMARIES_PER_RUN = 10;
const MAX_AUTO_COVERS_PER_SYNC = 3;
const GITHUB_USERNAME = 'alaamohammed864';
const EXCLUDED_REPOS = ['portfolio-hub'];
const DEFAULT_VERCEL_PROJECTS_BASE = 'https://vercel.com/alaamohammed864s-projects';

function deriveVercelDashboardUrl(liveUrl: string, existingUrl?: string): string {
  if (existingUrl) return existingUrl;
  if (liveUrl.includes('.vercel.app')) {
    try {
      const host = new URL(liveUrl).hostname;
      const slug = host.replace(/\.vercel\.app$/i, '');
      if (slug) return `${DEFAULT_VERCEL_PROJECTS_BASE}/${encodeURIComponent(slug)}`;
    } catch {
      // ignore invalid URL
    }
  }
  return '';
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  if (req.method !== 'GET' && req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  if (!isSyncRequestAuthorized(req)) {
    return res.status(401).json({ error: 'Unauthorized: missing or invalid sync credentials.' });
  }

  const errors: string[] = [];

  try {
    console.info('[api/sync] Starting sync run...');

    const [{ payload: previousPayload }, seedPayload, githubRepos, vercelMap] = await Promise.all([
      loadStoredProjects(),
      readSeedProjects().catch(() => null),
      fetchPublicGitHubRepos(GITHUB_USERNAME, EXCLUDED_REPOS),
      fetchVercelLiveUrls().catch((err) => {
        const msg = err instanceof Error ? err.message : String(err);
        console.warn('[api/sync] Vercel API warning:', msg);
        errors.push(`Vercel API: ${sanitizeErrorForClient(err, 'Upstream fetch warning')}`);
        return new Map<string, VercelLinkedProjectInfo>();
      }),
    ]);

    const existingBySlug = new Map<string, ProjectRecord>();
    for (const proj of previousPayload.projects) {
      if (proj.slug) {
        existingBySlug.set(proj.slug.toLowerCase(), proj);
      }
    }

    const seedBySlug = new Map<string, ProjectRecord>();
    for (const seedProj of seedPayload?.projects || []) {
      if (seedProj.slug) {
        seedBySlug.set(seedProj.slug.toLowerCase(), seedProj);
      }
    }

    let summarizedNow = 0;
    let reusedFromCache = 0;
    let pendingCount = 0;
    let vercelLinkedCount = 0;
    let coversGeneratedNow = 0;
    let coversQuotaBlocked = false;

    const updatedProjects: ProjectRecord[] = [];

    for (const repo of githubRepos) {
      const slugKey = repo.name.toLowerCase();
      const fullKey = repo.fullName.toLowerCase();
      const seedRecord = seedBySlug.get(slugKey);
      const vercelInfo = vercelMap.get(fullKey) || vercelMap.get(slugKey);
      const vercelUrl = vercelInfo?.liveUrl || '';
      const cleanHomepage =
        repo.homepage && !repo.homepage.includes('instagram.com') ? repo.homepage : '';
      const liveUrl = vercelUrl || cleanHomepage || seedRecord?.liveUrl || '';
      const existing = existingBySlug.get(slugKey);
      const vercelProjectUrl =
        vercelInfo?.vercelProjectUrl ||
        deriveVercelDashboardUrl(liveUrl, existing?.vercelProjectUrl || seedRecord?.vercelProjectUrl);

      if (vercelUrl || vercelProjectUrl) {
        vercelLinkedCount += 1;
      }

      const isSamePush = Boolean(existing && existing.pushedAt === repo.pushedAt);
      const hasValidSummary = Boolean(existing && existing.summarizedAt);

      if (isSamePush && hasValidSummary && existing) {
        reusedFromCache += 1;
        let nextImageUrl = existing.imageUrl || seedRecord?.imageUrl;
        if (!nextImageUrl && !coversQuotaBlocked && coversGeneratedNow < MAX_AUTO_COVERS_PER_SYNC) {
          try {
            nextImageUrl = await generateAndSaveRepoCover(existing);
            coversGeneratedNow += 1;
          } catch (coverErr) {
            const coverMsg = coverErr instanceof Error ? coverErr.message : String(coverErr);
            if (isQuotaOrPaidKeyError(coverMsg)) {
              coversQuotaBlocked = true;
            }
          }
        }
        updatedProjects.push({
          ...existing,
          stars: repo.stars,
          language: repo.language,
          repoUrl: repo.htmlUrl,
          liveUrl,
          vercelProjectUrl,
          ...(nextImageUrl ? { imageUrl: nextImageUrl } : {}),
          status: liveUrl ? 'منشور' : 'تطبيق هاتف',
        });
        continue;
      }

      // Enforce batch cap of 10 LLM summarizations per run for idempotency and timeout safety
      if (summarizedNow >= MAX_SUMMARIES_PER_RUN) {
        pendingCount += 1;
        const fallbackImageUrl = existing?.imageUrl || seedRecord?.imageUrl;
        if (existing) {
          updatedProjects.push({
            ...existing,
            stars: repo.stars,
            language: repo.language,
            pushedAt: repo.pushedAt,
            repoUrl: repo.htmlUrl,
            liveUrl,
            vercelProjectUrl,
            ...(fallbackImageUrl ? { imageUrl: fallbackImageUrl } : {}),
            status: liveUrl ? 'منشور' : 'تطبيق هاتف',
          });
        } else {
          updatedProjects.push({
            id: `gh-${repo.id}`,
            slug: repo.name,
            source: 'github',
            title: repo.name,
            purpose: repo.description || 'مستودع عام على GitHub بانتظار التلخيص في الدفعة التالية.',
            usage: '',
            benefits: '',
            features: [],
            tech: [repo.language, ...repo.topics].filter(Boolean),
            category: 'تجريبي',
            status: liveUrl ? 'منشور' : 'تطبيق هاتف',
            language: repo.language,
            stars: repo.stars,
            pushedAt: repo.pushedAt,
            repoUrl: repo.htmlUrl,
            liveUrl,
            vercelProjectUrl,
            ...(fallbackImageUrl ? { imageUrl: fallbackImageUrl } : {}),
            summarizedAt: null,
          });
        }
        continue;
      }

      try {
        console.info(`[api/sync] Summarizing (${summarizedNow + 1}/${MAX_SUMMARIES_PER_RUN}): ${repo.name}`);
        const context = await collectRepoContext(repo);
        const summary = await summarizeRepository(context);
        summarizedNow += 1;

        const existingOrSeedImage = existing?.imageUrl || seedRecord?.imageUrl;
        const nextRecord: ProjectRecord = {
          id: `gh-${repo.id}`,
          slug: repo.name,
          source: 'github',
          title: summary.title || repo.name,
          purpose: summary.purpose,
          usage: summary.usage,
          benefits: summary.benefits,
          features: summary.features,
          tech: summary.tech.length > 0 ? summary.tech : [repo.language, ...repo.topics].filter(Boolean),
          category: summary.category,
          status: liveUrl ? 'منشور' : 'تطبيق هاتف',
          language: repo.language,
          stars: repo.stars,
          pushedAt: repo.pushedAt,
          repoUrl: repo.htmlUrl,
          liveUrl,
          vercelProjectUrl,
          ...(existingOrSeedImage ? { imageUrl: existingOrSeedImage } : {}),
          ...(summary.visualSpec
            ? { visualSpec: summary.visualSpec }
            : existing?.visualSpec
              ? { visualSpec: existing.visualSpec }
              : {}),
          summarizedAt: new Date().toISOString(),
        };

        if (!nextRecord.imageUrl && !coversQuotaBlocked && coversGeneratedNow < MAX_AUTO_COVERS_PER_SYNC) {
          try {
            nextRecord.imageUrl = await generateAndSaveRepoCover(nextRecord);
            coversGeneratedNow += 1;
          } catch (coverErr) {
            const coverMsg = coverErr instanceof Error ? coverErr.message : String(coverErr);
            if (isQuotaOrPaidKeyError(coverMsg)) {
              coversQuotaBlocked = true;
            }
          }
        }

        updatedProjects.push(nextRecord);
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        console.error(`[api/sync] Failed summarizing ${repo.name}:`, msg);
        errors.push(`${repo.name}: ${sanitizeErrorForClient(err, 'Summarization failed')}`);
        pendingCount += 1;

        if (existing) {
          updatedProjects.push({
            ...existing,
            stars: repo.stars,
            language: repo.language,
            repoUrl: repo.htmlUrl,
            liveUrl,
            vercelProjectUrl,
          });
        } else {
          updatedProjects.push({
            id: `gh-${repo.id}`,
            slug: repo.name,
            source: 'github',
            title: repo.name,
            purpose: repo.description || 'تعذر توليد الملخص مؤقتاً وسيُعاد فحص المستودع في التشغيل التالي.',
            usage: '',
            benefits: '',
            features: [],
            tech: [repo.language, ...repo.topics].filter(Boolean),
            category: 'تجريبي',
            status: liveUrl ? 'منشور' : 'مستودع',
            language: repo.language,
            stars: repo.stars,
            pushedAt: repo.pushedAt,
            repoUrl: repo.htmlUrl,
            liveUrl,
            vercelProjectUrl,
            summarizedAt: null,
          });
        }
      }
    }

    const coversPendingCount = updatedProjects.filter((p) => !p.imageUrl).length;
    const updated = new Date().toISOString();
    const storageTarget = await saveStoredProjects({
      updated,
      pendingCount,
      projects: updatedProjects,
    });

    console.info(
      `[api/sync] Complete (${storageTarget}): total=${githubRepos.length}, summarized=${summarizedNow}, cached=${reusedFromCache}, pending=${pendingCount}, covers=${coversGeneratedNow}`
    );

    const result: SyncRunResult = {
      ok: true,
      updated,
      totalGithubRepos: githubRepos.length,
      vercelLinkedCount,
      summarizedNow,
      reusedFromCache,
      pendingCount,
      coversGeneratedNow,
      coversPendingCount,
      errors,
    };

    return res.status(200).json(result);
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    console.error('[api/sync] Fatal sync error:', msg);
    return res.status(500).json({
      ok: false,
      error: 'فشلت عملية المزامنة. يرجى مراجعة سجلات الخادم وإعدادات المفاتيح.',
    });
  }
}
