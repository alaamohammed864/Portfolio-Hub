import type {
  FilterCriteria,
  PortfolioProject,
  PortfolioStats,
  UiLanguage,
} from '../types/portfolio';

export const VERCEL_PROJECTS_DASHBOARD = 'https://vercel.com/alaamohammed864s-projects';

/**
 * Validate that an external URL uses http: or https: before rendering in href.
 */
export function getSafeExternalUrl(url: string | undefined | null): string {
  if (!url || typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}

/**
 * Resolve the Vercel dashboard URL for a project when linked to Vercel.
 */
export function getVercelProjectLink(project: PortfolioProject): string {
  const explicit = getSafeExternalUrl(project.vercelProjectUrl);
  if (explicit) return explicit;
  const live = getSafeExternalUrl(project.liveUrl);
  if (live.includes('.vercel.app')) {
    try {
      const sub = new URL(live).hostname.replace(/\.vercel\.app$/i, '');
      if (sub) return `${VERCEL_PROJECTS_DASHBOARD}/${sub}`;
    } catch {
      return VERCEL_PROJECTS_DASHBOARD;
    }
  }
  return '';
}

export type ProjectDeploymentKind = 'vercel' | 'web' | 'mobile';

export interface ProjectDeploymentInfo {
  kind: ProjectDeploymentKind;
  liveUrl: string;
  vercelUrl: string;
  repoUrl: string;
  hostLabel: string;
}

/**
 * Classify a project as a Vercel deployment, other live web deployment, or mobile app.
 */
export function getProjectDeploymentInfo(project: PortfolioProject): ProjectDeploymentInfo {
  const liveUrl = getSafeExternalUrl(project.liveUrl);
  const vercelUrl = getVercelProjectLink(project);
  const repoUrl = getSafeExternalUrl(project.repoUrl);

  let hostLabel = '';
  if (liveUrl) {
    try {
      hostLabel = new URL(liveUrl).hostname.replace(/^www\./i, '');
    } catch {
      hostLabel = '';
    }
  }

  const isVercel = Boolean(
    liveUrl && (hostLabel.toLowerCase().endsWith('.vercel.app') || Boolean(vercelUrl))
  );
  const kind: ProjectDeploymentKind = isVercel ? 'vercel' : liveUrl ? 'web' : 'mobile';

  return {
    kind,
    liveUrl,
    vercelUrl,
    repoUrl,
    hostLabel,
  };
}

/**
 * Compute portfolio-wide statistics from the loaded project list.
 */
export function computePortfolioStats(
  projects: PortfolioProject[],
  lastUpdatedIso: string
): PortfolioStats {
  const languageSet = new Set<string>();
  let liveCount = 0;
  let totalRepos = 0;

  for (const project of projects) {
    if (project.source !== 'manual' || Boolean(getSafeExternalUrl(project.repoUrl))) {
      totalRepos += 1;
    }
    if (project.language && project.language !== 'غير محدد') {
      languageSet.add(project.language);
    }
    if (getSafeExternalUrl(project.liveUrl)) {
      liveCount += 1;
    }
  }

  return {
    totalProjects: projects.length,
    totalRepos,
    uniqueLanguages: languageSet.size,
    liveCount,
    lastUpdatedIso,
  };
}

/**
 * Extract sorted unique programming languages present in the project list.
 */
export function extractAvailableLanguages(projects: PortfolioProject[]): string[] {
  const counts = new Map<string, number>();
  for (const proj of projects) {
    if (proj.language && proj.language !== 'غير محدد') {
      counts.set(proj.language, (counts.get(proj.language) || 0) + 1);
    }
  }
  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([lang]) => lang);
}

const PRIORITY_RANK: string[] = [
  'varnholt-refinery-digital-twin',
  'centrifugal-pump-academy',
  'new-app-x-ray',
  '3d-zme',
  '4m-engineering-cloud-precision-cae-cad-bim-workbench',
  'petrosimx-process-cae-studio',
  'apex-hse-enterprise---iso-45001-platform',
  '3d_lift_manager_with_audio',
  'football2026-1',
  'aetheris-terminal',
];

function getFeaturedScore(proj: PortfolioProject): number {
  const slugLower = proj.slug.toLowerCase();
  const idx = PRIORITY_RANK.indexOf(slugLower);
  if (idx >= 0) return 1000 - idx * 20;
  let score = 0;
  if (getSafeExternalUrl(proj.liveUrl)) score += 200;
  if (proj.imageUrl) score += 100;
  score += Math.min(proj.stars || 0, 50);
  return score;
}

/**
 * Filter and sort portfolio projects deterministically.
 */
export function filterAndSortProjects(
  projects: PortfolioProject[],
  criteria: FilterCriteria
): PortfolioProject[] {
  const normalizedQuery = criteria.query.trim().toLowerCase();

  const filtered = projects.filter((proj) => {
    if (criteria.category && criteria.category !== 'الكل') {
      const projCat = proj.category || 'غير مصنف';
      if (projCat !== criteria.category) return false;
    }

    if (criteria.language && criteria.language !== 'الكل') {
      if (proj.language !== criteria.language) return false;
    }

    const hasLive = Boolean(getSafeExternalUrl(proj.liveUrl));
    if (criteria.liveMode === 'live' && !hasLive) return false;
    if (criteria.liveMode === 'repo-only' && hasLive) return false;

    if (normalizedQuery) {
      const searchable = [
        proj.title,
        proj.slug,
        proj.purpose,
        proj.usage,
        proj.category,
        proj.language,
        ...(proj.tech || []),
        ...(proj.tags || []),
      ]
        .join(' ')
        .toLowerCase();

      if (!searchable.includes(normalizedQuery)) {
        return false;
      }
    }

    return true;
  });

  const sorted = [...filtered];
  sorted.sort((a, b) => {
    if (criteria.sortMode === 'featured') {
      const scoreDiff = getFeaturedScore(b) - getFeaturedScore(a);
      if (scoreDiff !== 0) return scoreDiff;
      return compareDatesDesc(a.pushedAt, b.pushedAt);
    }
    if (criteria.sortMode === 'alpha') {
      return a.title.localeCompare(b.title, 'ar');
    }
    if (criteria.sortMode === 'stars') {
      if (b.stars !== a.stars) return b.stars - a.stars;
      return compareDatesDesc(a.pushedAt, b.pushedAt);
    }
    return compareDatesDesc(a.pushedAt, b.pushedAt);
  });

  return sorted;
}

function compareDatesDesc(aIso: string | null, bIso: string | null): number {
  const aTime = aIso ? Date.parse(aIso) : 0;
  const bTime = bIso ? Date.parse(bIso) : 0;
  const safeA = Number.isNaN(aTime) ? 0 : aTime;
  const safeB = Number.isNaN(bTime) ? 0 : bTime;
  return safeB - safeA;
}

/**
 * Select the 4 flagship featured projects (prioritizing digital twins, pump academy, anatomy lens, and 3D ZME).
 */
export function selectFeaturedProjects(projects: PortfolioProject[], limit = 4): PortfolioProject[] {
  const prioritySlugs = [
    'varnholt-refinery-digital-twin',
    'centrifugal-pump-academy',
    'new-app-x-ray',
    '3d-zme',
    '4m-engineering-cloud-precision-cae-cad-bim-workbench',
    'petrosimx-process-cae-studio',
    'refinery-v3',
  ];

  const picked: PortfolioProject[] = [];
  const usedIds = new Set<string>();

  for (const slugTarget of prioritySlugs) {
    if (picked.length >= limit) break;
    const match = projects.find(
      (p) =>
        !usedIds.has(p.id) &&
        (p.slug.toLowerCase() === slugTarget ||
          (p.tags || []).some((t) => t.toLowerCase() === slugTarget))
    );
    if (match) {
      picked.push(match);
      usedIds.add(match.id);
    }
  }

  if (picked.length < limit) {
    const sortedRemaining = [...projects]
      .filter((p) => !usedIds.has(p.id))
      .sort((a, b) => {
        const aLive = getSafeExternalUrl(a.liveUrl) ? 1 : 0;
        const bLive = getSafeExternalUrl(b.liveUrl) ? 1 : 0;
        if (bLive !== aLive) return bLive - aLive;
        return compareDatesDesc(a.pushedAt, b.pushedAt);
      });
    for (const proj of sortedRemaining) {
      if (picked.length >= limit) break;
      picked.push(proj);
      usedIds.add(proj.id);
    }
  }

  return picked;
}

/**
 * Select latest updated projects for the "أحدث ما نشر" feed.
 */
export function selectLatestPublished(projects: PortfolioProject[], limit = 5): PortfolioProject[] {
  const withDates = projects.filter((p) => Boolean(p.pushedAt));
  const sorted = [...withDates].sort((a, b) => compareDatesDesc(a.pushedAt, b.pushedAt));
  return sorted.slice(0, limit);
}

/**
 * Format an ISO timestamp in readable Arabic or English date format.
 */
export function formatDisplayDate(
  isoString: string | null | undefined,
  lang: UiLanguage = 'ar'
): string {
  if (!isoString) return lang === 'en' ? 'Manual' : 'يدوي';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return lang === 'en' ? 'Unknown' : 'غير مؤرخ';

  return new Intl.DateTimeFormat(lang === 'en' ? 'en-US' : 'ar-EG', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(date);
}

/**
 * Format ISO date strictly as YYYY-MM-DD for compact telemetry cards.
 */
export function formatIsoDateShort(isoString: string | null | undefined): string {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toISOString().slice(0, 10);
}
