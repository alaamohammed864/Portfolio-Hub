import { sanitizeHttpUrl, sanitizePlainText } from './sanitize.js';

export interface GitHubRepoMeta {
  id: number;
  name: string;
  fullName: string;
  defaultBranch: string;
  description: string;
  language: string;
  topics: string[];
  homepage: string;
  htmlUrl: string;
  stars: number;
  pushedAt: string;
}

export interface RepoCodeFile {
  path: string;
  content: string;
}

export interface RepoSummaryContext {
  repo: GitHubRepoMeta;
  readme: string;
  fileList: string[];
  codeSnippets: RepoCodeFile[];
}

const GITHUB_API_BASE = 'https://api.github.com';
const IGNORED_PATH_PREFIXES = ['node_modules/', 'dist/', '.git/', 'build/', '.next/', 'coverage/'];
const IGNORED_FILENAMES = new Set([
  'package-lock.json',
  'yarn.lock',
  'pnpm-lock.yaml',
  'bun.lock',
  'bun.lockb',
]);

function getGitHubHeaders(): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'alaamohammed864-portfolio-hub',
    'X-GitHub-Api-Version': '2022-11-28',
  };
  const token = process.env.GITHUB_TOKEN?.trim();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function normalizeHomepageUrl(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (!/^https?:\/\//i.test(trimmed) && /^[a-z0-9.-]+\.[a-z]{2,}(?:\/.*)?$/i.test(trimmed)) {
    return sanitizeHttpUrl(`https://${trimmed}`);
  }
  return sanitizeHttpUrl(trimmed);
}

/**
 * Fetch wrapper with GitHub rate-limit handling and exponential backoff retries.
 */
async function fetchGitHubWithRetry(url: string, maxRetries = 3): Promise<Response> {
  let lastError: Error | null = null;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const res = await fetch(url, {
        headers: getGitHubHeaders(),
        signal: AbortSignal.timeout(15_000),
      });

      // Handle GitHub rate limits (403/429) cleanly
      if (res.status === 403 || res.status === 429) {
        const remaining = res.headers.get('x-ratelimit-remaining');
        const retryAfter = res.headers.get('retry-after');
        const resetHeader = res.headers.get('x-ratelimit-reset');

        if (remaining === '0' || res.status === 429) {
          const waitMs = retryAfter
            ? Math.min(Number(retryAfter) * 1000, 10_000)
            : resetHeader
              ? Math.min(Math.max(Number(resetHeader) * 1000 - Date.now(), 1000), 10_000)
              : 1500 * (attempt + 1);

          if (attempt < maxRetries) {
            await sleep(waitMs);
            continue;
          }
        }
      }

      if (res.status >= 500 && attempt < maxRetries) {
        await sleep(800 * 2 ** attempt);
        continue;
      }

      return res;
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));
      if (attempt < maxRetries) {
        await sleep(800 * 2 ** attempt);
        continue;
      }
    }
  }

  throw lastError ?? new Error(`GitHub request failed for ${url}`);
}

/**
 * Fetch all public non-fork repositories for a GitHub user with pagination (per_page=100).
 */
export async function fetchPublicGitHubRepos(
  username = 'alaamohammed864',
  excludedRepoNames: string[] = ['portfolio-hub']
): Promise<GitHubRepoMeta[]> {
  const excludedSet = new Set(excludedRepoNames.map((n) => n.toLowerCase()));
  const allRepos: GitHubRepoMeta[] = [];
  let page = 1;

  while (page <= 10) {
    const url = `${GITHUB_API_BASE}/users/${encodeURIComponent(username)}/repos?type=owner&sort=pushed&per_page=100&page=${page}`;
    const res = await fetchGitHubWithRetry(url);

    if (!res.ok) {
      throw new Error(`GitHub API error (${res.status}) while listing repos on page ${page}`);
    }

    const batch = (await res.json()) as Array<Record<string, unknown>>;
    if (!Array.isArray(batch) || batch.length === 0) {
      break;
    }

    for (const item of batch) {
      const isFork = Boolean(item.fork);
      const isPrivate = Boolean(item.private);
      const name = String(item.name || '');

      if (isFork || isPrivate || !name) continue;
      if (excludedSet.has(name.toLowerCase())) continue;

      allRepos.push({
        id: Number(item.id),
        name,
        fullName: String(item.full_name || `${username}/${name}`),
        defaultBranch: String(item.default_branch || 'main'),
        description: sanitizePlainText(item.description, 500),
        language: sanitizePlainText(item.language, 40) || 'غير محدد',
        topics: Array.isArray(item.topics)
          ? item.topics.map((t) => sanitizePlainText(t, 40)).filter(Boolean)
          : [],
        homepage: normalizeHomepageUrl(item.homepage),
        htmlUrl: sanitizeHttpUrl(item.html_url) || `https://github.com/${username}/${name}`,
        stars: Number(item.stargazers_count || 0),
        pushedAt: String(item.pushed_at || item.updated_at || new Date().toISOString()),
      });
    }

    if (batch.length < 100) {
      break;
    }
    page += 1;
  }

  return allRepos;
}

function shouldIgnoreTreePath(filePath: string): boolean {
  const lower = filePath.toLowerCase();
  if (IGNORED_PATH_PREFIXES.some((prefix) => lower.startsWith(prefix) || lower.includes(`/${prefix}`))) {
    return true;
  }
  const filename = lower.split('/').pop() || '';
  if (IGNORED_FILENAMES.has(filename)) return true;
  return false;
}

function scorePriorityFile(path: string, size: number): number {
  const lower = path.toLowerCase();
  if (lower === 'package.json') return 1000;
  if (lower === 'index.html') return 950;
  if (lower === 'src/app.tsx' || lower === 'src/app.jsx' || lower === 'app.tsx') return 900;
  if (lower === 'src/main.tsx' || lower === 'main.py' || lower === 'app/main.py' || lower === 'app.py') return 880;
  if (lower.endsWith('mainactivity.kt')) return 860;
  if (/\.(ts|tsx|js|jsx|py|kt|html|glsl)$/i.test(lower)) {
    return 400 + Math.min(size, 50000) / 100;
  }
  return 0;
}

async function fetchRawRepoFile(fullName: string, filePath: string, maxChars = 3500): Promise<string | null> {
  const encodedPath = filePath
    .split('/')
    .map((seg) => encodeURIComponent(seg))
    .join('/');
  const url = `${GITHUB_API_BASE}/repos/${fullName}/contents/${encodedPath}`;
  const res = await fetchGitHubWithRetry(url);
  if (!res.ok) return null;

  const json = (await res.json()) as { content?: string; encoding?: string };
  if (!json.content || json.encoding !== 'base64') return null;

  const decoded = Buffer.from(json.content.replace(/\n/g, ''), 'base64').toString('utf8');
  return decoded.slice(0, maxChars);
}

/**
 * Collect rich summarization context for a single repository:
 * - README (if present)
 * - First 80 non-ignored file paths from recursive git tree
 * - Top 3 important code/config files up to 3500 chars each
 * - Repo description, language, and topics
 */
export async function collectRepoContext(repo: GitHubRepoMeta): Promise<RepoSummaryContext> {
  // 1. README
  let readme = '';
  try {
    const readmeRes = await fetchGitHubWithRetry(`${GITHUB_API_BASE}/repos/${repo.fullName}/readme`);
    if (readmeRes.ok) {
      const data = (await readmeRes.json()) as { content?: string; encoding?: string };
      if (data.content && data.encoding === 'base64') {
        readme = Buffer.from(data.content.replace(/\n/g, ''), 'base64').toString('utf8').slice(0, 4000);
      }
    }
  } catch {
    readme = '';
  }

  // 2. Recursive git tree (first 80 files excluding node_modules, dist, lockfiles)
  let fileList: string[] = [];
  const candidateFiles: Array<{ path: string; size: number; score: number }> = [];

  try {
    const treeUrl = `${GITHUB_API_BASE}/repos/${repo.fullName}/git/trees/${encodeURIComponent(repo.defaultBranch)}?recursive=1`;
    const treeRes = await fetchGitHubWithRetry(treeUrl);
    if (treeRes.ok) {
      const treeJson = (await treeRes.json()) as {
        tree?: Array<{ path?: string; type?: string; size?: number }>;
      };
      const items = Array.isArray(treeJson.tree) ? treeJson.tree : [];

      for (const node of items) {
        if (node.type !== 'blob' || !node.path) continue;
        if (shouldIgnoreTreePath(node.path)) continue;

        if (fileList.length < 80) {
          fileList.push(node.path);
        }

        const size = Number(node.size || 0);
        const score = scorePriorityFile(node.path, size);
        if (score > 0 && size > 0 && size < 250_000) {
          candidateFiles.push({ path: node.path, size, score });
        }
      }
    }
  } catch {
    fileList = [];
  }

  // 3. Up to 3 most informative files (3500 chars each)
  candidateFiles.sort((a, b) => b.score - a.score);
  const topFiles = candidateFiles.slice(0, 3);
  const codeSnippets: RepoCodeFile[] = [];

  for (const file of topFiles) {
    try {
      const content = await fetchRawRepoFile(repo.fullName, file.path, 3500);
      if (content) {
        codeSnippets.push({ path: file.path, content });
      }
    } catch {
      // Skip unreadable file without failing the repo sync
    }
  }

  return {
    repo,
    readme,
    fileList,
    codeSnippets,
  };
}
