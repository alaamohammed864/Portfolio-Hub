import { list, put } from '@vercel/blob';
import fs from 'node:fs/promises';
import path from 'node:path';
import {
  isTrustedVercelBlobUrl,
  sanitizeHttpUrl,
  sanitizeImageUrl,
  sanitizePlainText,
} from './sanitize.js';
import {
  ALLOWED_CATEGORIES,
  type ManualProjectEntry,
  type ProjectCategory,
  type ProjectRecord,
  type ProjectsPayload,
} from './types.js';

const BLOB_PROJECTS_PATH = 'projects.json';
const LOCAL_CACHE_DIR = path.resolve(process.cwd(), '.data');
const LOCAL_CACHE_FILE = path.join(LOCAL_CACHE_DIR, 'projects.cache.json');
const LOCAL_ADMIN_FILE = path.join(LOCAL_CACHE_DIR, 'admin.cache.json');

export interface AdminConfigRecord {
  passwordHash: string;
  claimedAt: string;
}

function hasBlobToken(): boolean {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN?.trim());
}

function sanitizeLoadedProject(raw: ProjectRecord): ProjectRecord {
  const imageUrl = sanitizeImageUrl(raw.imageUrl);
  const vercelProjectUrl = sanitizeHttpUrl(raw.vercelProjectUrl);
  return {
    ...raw,
    repoUrl: sanitizeHttpUrl(raw.repoUrl),
    liveUrl: sanitizeHttpUrl(raw.liveUrl),
    ...(vercelProjectUrl ? { vercelProjectUrl } : {}),
    ...(imageUrl ? { imageUrl } : {}),
  };
}

/**
 * Read static fallback seed projects from data/projects.seed.json.
 */
export async function readSeedProjects(): Promise<ProjectsPayload> {
  let raw: string;
  try {
    const seedPath = path.resolve(process.cwd(), 'data', 'projects.seed.json');
    raw = await fs.readFile(seedPath, 'utf8');
  } catch {
    const fallbackUrl = new URL('../../data/projects.seed.json', import.meta.url);
    raw = await fs.readFile(fallbackUrl, 'utf8');
  }
  const parsed = JSON.parse(raw) as ProjectsPayload;
  return {
    updated: parsed.updated || new Date().toISOString(),
    pendingCount: Number(parsed.pendingCount || 0),
    projects: Array.isArray(parsed.projects) ? parsed.projects.map(sanitizeLoadedProject) : [],
  };
}

/**
 * Read manual projects defined in data/manual-projects.json.
 */
export async function readManualProjects(): Promise<ManualProjectEntry[]> {
  try {
    let raw: string;
    try {
      const manualPath = path.resolve(process.cwd(), 'data', 'manual-projects.json');
      raw = await fs.readFile(manualPath, 'utf8');
    } catch {
      const fallbackUrl = new URL('../../data/manual-projects.json', import.meta.url);
      raw = await fs.readFile(fallbackUrl, 'utf8');
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/**
 * Backfill missing or fallback cover image URLs and visual specs from static seed data
 * so updated repository cover art committed in data/projects.seed.json is reflected even
 * when an older projects.json snapshot already exists in Vercel Blob or local cache.
 */
export function enrichProjectsWithSeed(
  projects: ProjectRecord[],
  seedProjects: ProjectRecord[]
): ProjectRecord[] {
  if (!Array.isArray(seedProjects) || seedProjects.length === 0) {
    return projects;
  }

  const seedBySlug = new Map<string, ProjectRecord>();
  for (const seedProj of seedProjects) {
    if (seedProj.slug) {
      seedBySlug.set(seedProj.slug.toLowerCase(), sanitizeLoadedProject(seedProj));
    }
  }

  const seenSlugs = new Set<string>();
  const enriched = projects.map((proj) => {
    const cleanProj = sanitizeLoadedProject(proj);
    const slugKey = (cleanProj.slug || '').toLowerCase();
    if (slugKey) seenSlugs.add(slugKey);

    const seedMatch = slugKey ? seedBySlug.get(slugKey) : undefined;
    if (!seedMatch) return cleanProj;

    const shouldUseSeedImage =
      Boolean(seedMatch.imageUrl) &&
      (!cleanProj.imageUrl || cleanProj.imageUrl.startsWith('/api/cover?'));

    const cleanLiveUrl =
      cleanProj.liveUrl && !cleanProj.liveUrl.includes('instagram.com')
        ? cleanProj.liveUrl
        : seedMatch.liveUrl || '';
    const nextVercelUrl = cleanProj.vercelProjectUrl || seedMatch.vercelProjectUrl || '';
    const nextRepoUrl = cleanProj.repoUrl || seedMatch.repoUrl;
    const nextStatus = cleanLiveUrl ? 'منشور' : seedMatch.status || cleanProj.status;

    return {
      ...cleanProj,
      repoUrl: nextRepoUrl,
      liveUrl: cleanLiveUrl,
      ...(nextVercelUrl ? { vercelProjectUrl: nextVercelUrl } : {}),
      status: nextStatus,
      ...(shouldUseSeedImage ? { imageUrl: seedMatch.imageUrl } : {}),
      ...(!cleanProj.visualSpec && seedMatch.visualSpec ? { visualSpec: seedMatch.visualSpec } : {}),
    };
  });

  // Append newly added seed repositories (e.g. rigmaster-ops, station-) not yet in older Blob snapshot
  const missingFromLoaded: ProjectRecord[] = [];
  for (const seedProj of seedProjects) {
    const slugKey = (seedProj.slug || '').toLowerCase();
    if (slugKey && !seenSlugs.has(slugKey)) {
      missingFromLoaded.push(sanitizeLoadedProject(seedProj));
    }
  }

  return [...missingFromLoaded, ...enriched];
}

/**
 * Load stored projects from Vercel Blob (primary) -> local dev cache -> static data/projects.seed.json.
 */
export async function loadStoredProjects(): Promise<{ payload: ProjectsPayload; source: 'blob' | 'local' | 'seed' }> {
  const seedPromise = readSeedProjects().catch(() => null);

  if (hasBlobToken()) {
    try {
      const { blobs } = await list({ prefix: BLOB_PROJECTS_PATH, limit: 10 });
      const exactBlob = blobs.find((b) => b.pathname === BLOB_PROJECTS_PATH) || blobs[0];
      if (exactBlob?.url && isTrustedVercelBlobUrl(exactBlob.url)) {
        const res = await fetch(exactBlob.url, {
          cache: 'no-store',
          redirect: 'error',
          signal: AbortSignal.timeout(10_000),
        });
        if (res.ok) {
          const data = (await res.json()) as ProjectsPayload;
          if (data && Array.isArray(data.projects)) {
            const seed = await seedPromise;
            const loaded = data.projects.map(sanitizeLoadedProject);
            return {
              payload: {
                updated: data.updated || new Date().toISOString(),
                pendingCount: Number(data.pendingCount || 0),
                projects: seed ? enrichProjectsWithSeed(loaded, seed.projects) : loaded,
              },
              source: 'blob',
            };
          }
        }
      }
    } catch (error) {
      console.warn('[storage] Failed reading from Vercel Blob, falling back:', error);
    }
  }

  try {
    const localRaw = await fs.readFile(LOCAL_CACHE_FILE, 'utf8');
    const localParsed = JSON.parse(localRaw) as ProjectsPayload;
    if (localParsed && Array.isArray(localParsed.projects)) {
      const seed = await seedPromise;
      const loaded = localParsed.projects.map(sanitizeLoadedProject);
      return {
        payload: {
          updated: localParsed.updated || new Date().toISOString(),
          pendingCount: Number(localParsed.pendingCount || 0),
          projects: seed ? enrichProjectsWithSeed(loaded, seed.projects) : loaded,
        },
        source: 'local',
      };
    }
  } catch {
    // Local cache does not exist yet
  }

  const seed = (await seedPromise) ?? (await readSeedProjects());
  return { payload: seed, source: 'seed' };
}

/**
 * Persist projects payload to Vercel Blob when configured, or local dev cache otherwise.
 */
export async function saveStoredProjects(payload: ProjectsPayload): Promise<'blob' | 'local'> {
  const serialized = JSON.stringify(payload, null, 2);

  if (hasBlobToken()) {
    await put(BLOB_PROJECTS_PATH, serialized, {
      access: 'public',
      contentType: 'application/json',
      addRandomSuffix: false,
      allowOverwrite: true,
    });
    return 'blob';
  }

  await fs.mkdir(LOCAL_CACHE_DIR, { recursive: true, mode: 0o700 });
  await fs.writeFile(LOCAL_CACHE_FILE, serialized, { encoding: 'utf8', mode: 0o600 });
  return 'local';
}

function normalizeManualCategory(raw: string): ProjectCategory | '' {
  const cleaned = sanitizePlainText(raw, 40);
  if (!cleaned) return '';
  if ((ALLOWED_CATEGORIES as readonly string[]).includes(cleaned)) {
    return cleaned as ProjectCategory;
  }
  return 'أخرى';
}

/**
 * Merge manual projects from data/manual-projects.json with synced GitHub/Vercel projects.
 * When a manual entry matches an existing GitHub repo by URL or tag slug, it enriches that card
 * without duplicating it; otherwise it appends a standalone manual entry.
 */
export function mergeManualProjects(
  baseProjects: ProjectRecord[],
  manualEntries: ManualProjectEntry[]
): ProjectRecord[] {
  const result = baseProjects.map((p) => sanitizeLoadedProject({ ...p }));

  for (let idx = 0; idx < manualEntries.length; idx++) {
    const entry = manualEntries[idx];
    const title = sanitizePlainText(entry.title, 120);
    if (!title) continue;

    const repoUrl = sanitizeHttpUrl(entry.repo);
    const liveUrl = sanitizeHttpUrl(entry.live);
    const purpose = sanitizePlainText(entry.purpose, 400);
    const category = normalizeManualCategory(entry.category);
    const tags = Array.isArray(entry.tags)
      ? entry.tags.map((t) => sanitizePlainText(t, 40)).filter(Boolean)
      : [];

    const matchIndex = result.findIndex((proj) => {
      if (repoUrl && proj.repoUrl.toLowerCase() === repoUrl.toLowerCase()) return true;
      if (liveUrl && proj.liveUrl.toLowerCase() === liveUrl.toLowerCase()) return true;
      if (tags.some((t) => t.toLowerCase() === proj.slug.toLowerCase())) return true;
      return false;
    });

    const effectiveLive = liveUrl || (matchIndex >= 0 ? result[matchIndex].liveUrl : '');
    let derivedVercelUrl = '';
    if (effectiveLive.includes('.vercel.app')) {
      try {
        const sub = new URL(effectiveLive).hostname.replace(/\.vercel\.app$/i, '');
        if (sub) derivedVercelUrl = `https://vercel.com/alaamohammed864s-projects/${encodeURIComponent(sub)}`;
      } catch {
        // ignore invalid url
      }
    }

    if (matchIndex >= 0) {
      const existing = result[matchIndex];
      result[matchIndex] = {
        ...existing,
        source: 'hybrid',
        title: title || existing.title,
        purpose: purpose || existing.purpose,
        category: category || existing.category,
        liveUrl: liveUrl || existing.liveUrl,
        vercelProjectUrl: existing.vercelProjectUrl || derivedVercelUrl,
        repoUrl: repoUrl || existing.repoUrl,
        tags: Array.from(new Set([...(existing.tags || []), ...tags])),
        tech: Array.from(new Set([...existing.tech, ...tags])),
        status: liveUrl || existing.liveUrl ? 'منشور' : existing.status,
      };
    } else {
      const slug = title.toLowerCase().replace(/\s+/g, '-');
      const manualVisualSpec = slug.includes('zme')
        ? {
            motif: 'plc-scada-twin' as const,
            accentHex: '#38BDF8',
            secondaryHex: '#F59E0B',
            modules: ['plant3d_offline_gps_v3.html', 'GPS Twin'],
            seed: 308,
          }
        : slug.includes('yamamah')
          ? {
              motif: 'refinery-pid' as const,
              accentHex: '#10B981',
              secondaryHex: '#38BDF8',
              modules: ['Station Layout', 'Process Flow'],
              seed: 712,
            }
          : undefined;

      const explicitImageUrl = sanitizeImageUrl(entry.imageUrl);
      const manualImageUrl = explicitImageUrl
        ? explicitImageUrl
        : slug.includes('zme')
          ? '/src/assets/images/zme_tank_farm_3d_1796502677629.jpg'
          : slug.includes('yamamah')
            ? '/src/assets/images/yamamah_station_3d_1796968871525.jpg'
            : undefined;

      const cleanLanguage = entry.language ? sanitizePlainText(entry.language, 40) : 'غير محدد';
      const cleanUsage = entry.usage ? sanitizePlainText(entry.usage, 400) : '';
      const cleanBenefits = entry.benefits ? sanitizePlainText(entry.benefits, 400) : '';
      const cleanFeatures = Array.isArray(entry.features)
        ? entry.features.map((f) => sanitizePlainText(f, 160)).filter(Boolean)
        : [];
      const cleanPushedAt =
        entry.pushedAt && !Number.isNaN(Date.parse(entry.pushedAt)) ? entry.pushedAt : null;

      result.push({
        id: `manual-${idx + 1}`,
        slug,
        source: 'manual',
        title,
        purpose:
          purpose ||
          (slug.includes('zme')
            ? 'نموذج ثلاثي الأبعاد وتوأم رقمي متكامل لمحطة ZME وإحداثيات الموقع'
            : slug.includes('yamamah')
              ? 'نموذج هندسي لمحطة اليمامة ووحدات المعالجة والخزانات'
              : ''),
        usage: cleanUsage,
        benefits: cleanBenefits,
        features: cleanFeatures,
        tech: tags.length > 0 ? tags : slug.includes('zme') ? ['3D Twin', 'هندسة'] : ['نمذجة', 'هندسة'],
        category: category || (slug.includes('zme') || slug.includes('yamamah') ? 'محاكاة هندسية' : ''),
        status: liveUrl ? 'منشور' : 'تطبيق هاتف',
        language: cleanLanguage || 'غير محدد',
        stars: 0,
        pushedAt: cleanPushedAt,
        repoUrl,
        liveUrl,
        vercelProjectUrl: derivedVercelUrl,
        ...(manualImageUrl ? { imageUrl: manualImageUrl } : {}),
        ...(manualVisualSpec ? { visualSpec: manualVisualSpec } : {}),
        summarizedAt: null,
        tags,
      });
    }
  }

  return result;
}

/**
 * Load local-only preview admin credential hash when ADMIN_PASSWORD env var is not configured.
 * Never reads credentials from public Blob storage.
 */
export async function loadAdminConfig(): Promise<AdminConfigRecord | null> {
  try {
    const raw = await fs.readFile(LOCAL_ADMIN_FILE, 'utf8');
    const parsed = JSON.parse(raw) as AdminConfigRecord;
    if (parsed && typeof parsed.passwordHash === 'string' && parsed.passwordHash.includes(':')) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Save local-only preview admin credential hash with restricted 0o600 permissions.
 * Refuses saving credential hashes to public Blob storage.
 */
export async function saveAdminConfig(config: AdminConfigRecord): Promise<void> {
  const serialized = JSON.stringify(config, null, 2);
  await fs.mkdir(LOCAL_CACHE_DIR, { recursive: true, mode: 0o700 });
  await fs.writeFile(LOCAL_ADMIN_FILE, serialized, { encoding: 'utf8', mode: 0o600 });
}
