import { sanitizeHttpUrl } from './sanitize.js';

const VERCEL_API_BASE = 'https://api.vercel.com';
const DEFAULT_VERCEL_TEAM_SLUG = 'alaamohammed864s-projects';

export interface VercelLinkedProjectInfo {
  liveUrl: string;
  vercelProjectUrl: string;
  projectName: string;
}

interface VercelProjectItem {
  name?: string;
  link?: {
    type?: string;
    repo?: string;
    org?: string;
  };
  targets?: {
    production?: {
      alias?: string[];
      url?: string;
    };
  };
  alias?: Array<{ domain?: string }>;
}

/**
 * Extract the cleanest production HTTPS URL from a Vercel v9 project object.
 */
function extractProductionUrl(project: VercelProjectItem): string {
  const prodAliases = project.targets?.production?.alias;
  if (Array.isArray(prodAliases) && prodAliases.length > 0) {
    const preferred =
      prodAliases.find((d) => typeof d === 'string' && !d.endsWith('.vercel.app')) || prodAliases[0];
    if (preferred) {
      return sanitizeHttpUrl(preferred.startsWith('http') ? preferred : `https://${preferred}`);
    }
  }

  if (Array.isArray(project.alias) && project.alias.length > 0 && project.alias[0]?.domain) {
    const domain = project.alias[0].domain;
    return sanitizeHttpUrl(domain.startsWith('http') ? domain : `https://${domain}`);
  }

  if (project.targets?.production?.url) {
    const url = project.targets.production.url;
    return sanitizeHttpUrl(url.startsWith('http') ? url : `https://${url}`);
  }

  if (project.name) {
    return sanitizeHttpUrl(`https://${project.name}.vercel.app`);
  }

  return '';
}

/**
 * Fetch Vercel projects via GET /v9/projects and return a map keyed by lowercase repo name
 * ("owner/repo" and "repo") -> { liveUrl, vercelProjectUrl, projectName }.
 */
export async function fetchVercelLiveUrls(): Promise<Map<string, VercelLinkedProjectInfo>> {
  const repoToInfo = new Map<string, VercelLinkedProjectInfo>();
  const token = process.env.VERCEL_TOKEN?.trim();

  if (!token) {
    return repoToInfo;
  }

  const teamId = process.env.VERCEL_TEAM_ID?.trim();
  const teamSlug = process.env.VERCEL_TEAM_SLUG?.trim() || DEFAULT_VERCEL_TEAM_SLUG;
  let until: number | undefined;

  for (let page = 0; page < 5; page++) {
    const params = new URLSearchParams({ limit: '100' });
    if (teamId) params.set('teamId', teamId);
    if (until) params.set('until', String(until));

    const res = await fetch(`${VERCEL_API_BASE}/v9/projects?${params.toString()}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/json',
      },
      signal: AbortSignal.timeout(15_000),
    });

    if (!res.ok) {
      throw new Error(`Vercel API error (${res.status}) while fetching projects`);
    }

    const data = (await res.json()) as {
      projects?: VercelProjectItem[];
      pagination?: { next?: number | null };
    };

    const items = Array.isArray(data.projects) ? data.projects : [];
    for (const proj of items) {
      const repoRef = proj.link?.repo?.trim();
      if (!repoRef) continue;

      const liveUrl = extractProductionUrl(proj);
      const projectName = proj.name?.trim() || '';
      const vercelProjectUrl = projectName
        ? sanitizeHttpUrl(`https://vercel.com/${encodeURIComponent(teamSlug)}/${encodeURIComponent(projectName)}`)
        : sanitizeHttpUrl(`https://vercel.com/${encodeURIComponent(teamSlug)}`);

      const info: VercelLinkedProjectInfo = {
        liveUrl,
        vercelProjectUrl,
        projectName,
      };

      const lowerFull = repoRef.toLowerCase();
      repoToInfo.set(lowerFull, info);

      const repoOnly = lowerFull.includes('/') ? lowerFull.split('/').pop()! : lowerFull;
      if (!repoToInfo.has(repoOnly)) {
        repoToInfo.set(repoOnly, info);
      }
    }

    if (!data.pagination?.next) {
      break;
    }
    until = data.pagination.next;
  }

  return repoToInfo;
}
