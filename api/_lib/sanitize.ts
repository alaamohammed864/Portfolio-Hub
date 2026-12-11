import path from 'node:path';
import {
  ALLOWED_CATEGORIES,
  VISUAL_MOTIFS,
  type LlmSummary,
  type ProjectCategory,
  type VisualMotif,
  type VisualSpec,
} from './types.js';

/**
 * Strip HTML tags and control characters from untrusted text (READMEs, repo descriptions, LLM responses)
 * so rendered React text stays clean and free of raw markup or invisible control sequences.
 */
export function sanitizePlainText(input: unknown, maxLength = 1200): string {
  if (typeof input !== 'string') return '';
  return input
    .replace(/<[^>]*>/g, ' ')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
}

/**
 * Validate external URLs to allow only http: and https: protocols, blocking javascript:, data:, etc.
 */
export function sanitizeHttpUrl(input: unknown): string {
  if (typeof input !== 'string') return '';
  const trimmed = input.trim();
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
 * Validate project image URLs: allows safe relative cover/asset routes or https:// URLs only.
 */
export function sanitizeImageUrl(input: unknown): string {
  if (typeof input !== 'string') return '';
  const trimmed = input.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/api/cover?slug=') || trimmed.startsWith('/src/assets/')) {
    return trimmed.includes('..') ? '' : trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' && !parsed.username && !parsed.password) {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}

/**
 * Verify that an upstream Blob URL uses HTTPS and belongs to Vercel Blob Storage domains.
 */
export function isTrustedVercelBlobUrl(input: unknown): boolean {
  if (typeof input !== 'string') return false;
  try {
    const parsed = new URL(input.trim());
    if (parsed.protocol !== 'https:' || parsed.username || parsed.password) {
      return false;
    }
    const host = parsed.hostname.toLowerCase();
    return (
      host.endsWith('.blob.vercel-storage.com') ||
      host.endsWith('.public.blob.vercel-storage.com') ||
      host.endsWith('.vercel-storage.com')
    );
  } catch {
    return false;
  }
}

/**
 * Resolve a relative filename safely inside baseDir, returning null on any traversal attempt.
 */
export function resolveConfinedPath(baseDir: string, filename: string): string | null {
  if (!filename || filename.includes('\0') || filename.includes('/') || filename.includes('\\')) {
    return null;
  }
  const resolvedBase = path.resolve(baseDir);
  const resolvedTarget = path.resolve(resolvedBase, filename);
  if (!resolvedTarget.startsWith(`${resolvedBase}${path.sep}`)) {
    return null;
  }
  return resolvedTarget;
}

/**
 * Remove filesystem paths, tokens, or stack lines from error messages returned to callers.
 */
export function sanitizeErrorForClient(err: unknown, fallback = 'Operation failed'): string {
  const raw = err instanceof Error ? err.message : typeof err === 'string' ? err : '';
  if (!raw) return fallback;
  const scrubbed = raw
    .replace(/([A-Za-z]:)?[\\/][^\s:)]+/g, '[path]')
    .replace(/(Bearer\s+)[A-Za-z0-9._-]+/gi, '$1[redacted]')
    .replace(/[\r\n]+/g, ' ')
    .trim();
  return scrubbed.slice(0, 140) || fallback;
}

/**
 * Sanitize a repository slug for safe local file paths and Blob object keys.
 */
export function sanitizeCoverSlug(input: unknown): string {
  if (typeof input !== 'string') return '';
  return input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

/**
 * Build a distinct, repository-grounded 3D engineering cover prompt from inspected metadata and file modules.
 */
export function buildRepoCoverPrompt(project: {
  slug: string;
  title: string;
  purpose: string;
  category?: string;
  language?: string;
  tech?: string[];
  visualSpec?: VisualSpec;
}): string {
  const modules = (project.visualSpec?.modules || []).slice(0, 4).join(', ');
  const tech = (project.tech || []).slice(0, 4).join(', ');
  const motif = project.visualSpec?.motif || 'code-architecture';
  const accent = project.visualSpec?.accentHex || '#08BAF4';
  const contextBits = [
    `Project slug: ${sanitizePlainText(project.slug, 80)}`,
    `Title: ${sanitizePlainText(project.title, 100)}`,
    project.category ? `Domain: ${sanitizePlainText(project.category, 40)}` : '',
    project.purpose ? `Core purpose: ${sanitizePlainText(project.purpose, 200)}` : '',
    modules ? `Inspected source modules: ${sanitizePlainText(modules, 160)}` : '',
    tech ? `Stack: ${sanitizePlainText(tech, 120)}` : '',
    project.language && project.language !== 'غير محدد' ? `Primary language: ${sanitizePlainText(project.language, 40)}` : '',
  ]
    .filter(Boolean)
    .join('. ');

  return `Create a bespoke, visually distinctive 3D technical software engineering thumbnail illustration representing this exact repository (${motif} aesthetic). ${contextBits}. Style: dark navy #061A30 studio backdrop with luminous ${accent} cyan wireframe highlights, volumetric CAD/engineering depth, crisp focal object, 4:3 composition, zero text, zero words, zero letters or watermarks.`;
}

/**
 * Normalize category string to one of the strict Arabic categories.
 */
export function normalizeCategory(value: unknown): ProjectCategory {
  const cleaned = sanitizePlainText(value, 40);
  if ((ALLOWED_CATEGORIES as readonly string[]).includes(cleaned)) {
    return cleaned as ProjectCategory;
  }
  return 'أخرى';
}

function sanitizeHexColor(value: unknown, fallback: string): string {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim();
  return /^#[0-9a-fA-F]{6}$/.test(trimmed) ? trimmed : fallback;
}

function sanitizeVisualMotif(value: unknown): VisualMotif {
  const cleaned = sanitizePlainText(value, 40);
  if ((VISUAL_MOTIFS as readonly string[]).includes(cleaned)) {
    return cleaned as VisualMotif;
  }
  return 'code-architecture';
}

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h) % 997;
}

export function sanitizeVisualSpec(raw: unknown, fallbackSeedText = ''): VisualSpec | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return undefined;
  }
  const obj = raw as Record<string, unknown>;
  const motif = sanitizeVisualMotif(obj.motif);
  const accentHex = sanitizeHexColor(obj.accentHex, '#38BDF8');
  const secondaryHex = sanitizeHexColor(obj.secondaryHex, '#22D3EE');
  const rawModules = Array.isArray(obj.modules) ? obj.modules : [];
  const modules = Array.from(
    new Set(
      rawModules
        .map((m) => sanitizePlainText(m, 36))
        .filter(Boolean)
    )
  ).slice(0, 4);

  const rawSeed = typeof obj.seed === 'number' && Number.isFinite(obj.seed)
    ? Math.abs(Math.floor(obj.seed)) % 997
    : hashSeed(`${fallbackSeedText}:${motif}:${modules.join(',')}`);

  return {
    motif,
    accentHex,
    secondaryHex,
    modules,
    seed: rawSeed,
  };
}

/**
 * Sanitize and validate the strict JSON schema returned by the LLM.
 * Returns null if required fields are missing or JSON cannot be parsed.
 */
export function parseAndValidateSummary(rawText: string): LlmSummary | null {
  if (!rawText || typeof rawText !== 'string') return null;

  // Strip optional markdown code fences if a provider wrapped JSON in ```json ... ```
  let cleaned = rawText.trim();
  const fenceMatch = cleaned.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenceMatch && fenceMatch[1]) {
    cleaned = fenceMatch[1].trim();
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    const firstBrace = cleaned.indexOf('{');
    const lastBrace = cleaned.lastIndexOf('}');
    if (firstBrace >= 0 && lastBrace > firstBrace) {
      try {
        parsed = JSON.parse(cleaned.slice(firstBrace, lastBrace + 1));
      } catch {
        return null;
      }
    } else {
      return null;
    }
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return null;
  }

  const record = parsed as Record<string, unknown>;
  const title = sanitizePlainText(record.title, 120);
  const purpose = sanitizePlainText(record.purpose, 400);
  const usage = sanitizePlainText(record.usage, 400);
  const benefits = sanitizePlainText(record.benefits, 400);
  const status = sanitizePlainText(record.status, 60) || 'تجريبي';

  if (!title || !purpose) {
    return null;
  }

  const rawFeatures = Array.isArray(record.features) ? record.features : [];
  const features = rawFeatures
    .map((item) => sanitizePlainText(item, 180))
    .filter(Boolean)
    .slice(0, 5);

  const rawTech = Array.isArray(record.tech) ? record.tech : [];
  const tech = Array.from(
    new Set(
      rawTech
        .map((item) => sanitizePlainText(item, 40))
        .filter(Boolean)
    )
  ).slice(0, 12);

  const visualSpec = sanitizeVisualSpec(record.visualSpec, title);

  return {
    title,
    purpose,
    usage: usage || purpose,
    benefits: benefits || '',
    features,
    tech,
    category: normalizeCategory(record.category),
    status,
    ...(visualSpec ? { visualSpec } : {}),
  };
}
