import { list, put } from '@vercel/blob';
import fs from 'node:fs/promises';
import path from 'node:path';
import { sanitizeHttpUrl, sanitizePlainText } from './sanitize';
import {
  ALLOWED_CATEGORIES,
  type ManualProjectEntry,
  type ProjectCategory,
  type ProjectRecord,
  type ProjectsPayload,
} from './types';

const BLOB_PROJECTS_PATH = 'projects.json';
const BLOB_ADMIN_PATH = 'admin-config.json';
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

/**
 * Read static fallback seed projects from data/projects.seed.json.
 */
export async function readSeedProjects(): Promise<ProjectsPayload> {
  const seedPath = path.resolve(process.cwd(), 'data', 'projects.seed.json');
  const raw = await fs.readFile(seedPath, 'utf8');
  const parsed = JSON.parse(raw) as ProjectsPayload;
  return {
    updated: parsed.updated || new Date().toISOString(),
    pendingCount: Number(parsed.pendingCount || 0),
    projects: Array.isArray(parsed.projects) ? parsed.projects : [],
  };
}

/**
 * Read manual projects defined in data/manual-projects.json.
 */
export async function readManualProjects(): Promise<ManualProjectEntry[]> {
  try {
    const manualPath = path.resolve(process.cwd(), 'data', 'manual-projects.json');
    const raw = await fs.readFile(manualPath, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/**
 * Load stored projects from Vercel Blob (primary) -> local dev cache -> static data/projects.seed.json.
 */
export async function loadStoredProjects(): Promise<{ payload: ProjectsPayload; source: 'blob' | 'local' | 'seed' }> {
  if (hasBlobToken()) {
    try {
      const { blobs } = await list({ prefix: BLOB_PROJECTS_PATH, limit: 10 });
      const exactBlob = blobs.find((b) => b.pathname === BLOB_PROJECTS_PATH) || blobs[0];
      if (exactBlob?.url) {
        const res = await fetch(exactBlob.url, { cache: 'no-store' });
        if (res.ok) {
          const data = (await res.json()) as ProjectsPayload;
          if (data && Array.isArray(data.projects)) {
            return { payload: data, source: 'blob' };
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
      return { payload: localParsed, source: 'local' };
    }
  } catch {
    // Local cache does not exist yet
  }

  const seed = await readSeedProjects();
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

  await fs.mkdir(LOCAL_CACHE_DIR, { recursive: true });
  await fs.writeFile(LOCAL_CACHE_FILE, serialized, 'utf8');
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
  const result = baseProjects.map((p) => ({ ...p }));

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
        if (sub) derivedVercelUrl = `https://vercel.com/alaamohammed864s-projects/${sub}`;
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

      const manualImageUrl = slug.includes('zme')
        ? '/src/assets/images/zme_tank_farm_3d_1796502677629.jpg'
        : undefined;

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
        usage: '',
        benefits: '',
        features: [],
        tech: tags.length > 0 ? tags : slug.includes('zme') ? ['3D Twin', 'هندسة'] : ['نمذجة', 'هندسة'],
        category: category || (slug.includes('zme') || slug.includes('yamamah') ? 'محاكاة هندسية' : ''),
        status: liveUrl ? 'منشور' : 'مشروع يدوي',
        language: 'غير محدد',
        stars: 0,
        pushedAt: null,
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
 * Load optional first-run admin credential hash when ADMIN_PASSWORD env var is not configured.
 */
export async function loadAdminConfig(): Promise<AdminConfigRecord | null> {
  if (hasBlobToken()) {
    try {
      const { blobs } = await list({ prefix: BLOB_ADMIN_PATH, limit: 5 });
      const exactBlob = blobs.find((b) => b.pathname === BLOB_ADMIN_PATH) || blobs[0];
      if (exactBlob?.url) {
        const res = await fetch(exactBlob.url, { cache: 'no-store' });
        if (res.ok) {
          return (await res.json()) as AdminConfigRecord;
        }
      }
    } catch {
      // ignore
    }
  }

  try {
    const raw = await fs.readFile(LOCAL_ADMIN_FILE, 'utf8');
    return JSON.parse(raw) as AdminConfigRecord;
  } catch {
    return null;
  }
}

export async function saveAdminConfig(config: AdminConfigRecord): Promise<void> {
  const serialized = JSON.stringify(config, null, 2);
  if (hasBlobToken()) {
    await put(BLOB_ADMIN_PATH, serialized, {
      access: 'public',
      contentType: 'application/json',
      addRandomSuffix: false,
      allowOverwrite: true,
    });
    return;
  }

  await fs.mkdir(LOCAL_CACHE_DIR, { recursive: true });
  await fs.writeFile(LOCAL_ADMIN_FILE, serialized, 'utf8');
}
