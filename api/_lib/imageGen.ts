import { GoogleGenAI } from '@google/genai';
import { list, put } from '@vercel/blob';
import fs from 'node:fs/promises';
import path from 'node:path';
import {
  buildRepoCoverPrompt,
  isTrustedVercelBlobUrl,
  resolveConfinedPath,
  sanitizeCoverSlug,
} from './sanitize.js';
import type { ProjectRecord } from './types.js';

const COVERS_DIR = path.resolve(process.cwd(), '.data', 'covers');
const IMAGE_MODEL = 'gemini-3.1-flash-lite-image';

function getGeminiImageClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function extFromMimeType(mimeType: string): 'png' | 'jpg' | 'webp' {
  const lower = mimeType.toLowerCase();
  if (lower.includes('jpeg') || lower.includes('jpg')) return 'jpg';
  if (lower.includes('webp')) return 'webp';
  return 'png';
}

export function isQuotaOrPaidKeyError(message: string): boolean {
  const lower = message.toLowerCase();
  return (
    lower.includes('429') ||
    lower.includes('quota') ||
    lower.includes('resource_exhausted') ||
    lower.includes('billing') ||
    lower.includes('paid')
  );
}

/**
 * Check if a locally cached cover exists on disk for a slug within COVERS_DIR.
 */
export async function findLocalCoverFile(
  rawSlug: string
): Promise<{ filePath: string; contentType: string } | null> {
  const safeSlug = sanitizeCoverSlug(rawSlug);
  if (!safeSlug) return null;

  const candidates: Array<{ ext: string; mime: string }> = [
    { ext: 'png', mime: 'image/png' },
    { ext: 'jpg', mime: 'image/jpeg' },
    { ext: 'jpeg', mime: 'image/jpeg' },
    { ext: 'webp', mime: 'image/webp' },
  ];

  for (const item of candidates) {
    const abs = resolveConfinedPath(COVERS_DIR, `${safeSlug}.${item.ext}`);
    if (!abs) continue;
    try {
      await fs.access(abs);
      return { filePath: abs, contentType: item.mime };
    } catch {
      // continue checking
    }
  }
  return null;
}

/**
 * Find a persisted AI cover URL in Vercel Blob if configured and trusted.
 */
export async function findBlobCoverUrl(rawSlug: string): Promise<string> {
  if (!process.env.BLOB_READ_WRITE_TOKEN?.trim()) return '';
  const safeSlug = sanitizeCoverSlug(rawSlug);
  if (!safeSlug) return '';

  try {
    const { blobs } = await list({ prefix: `covers/${safeSlug}.`, limit: 4 });
    const candidate = blobs[0]?.url || '';
    return candidate && isTrustedVercelBlobUrl(candidate) ? candidate : '';
  } catch {
    return '';
  }
}

/**
 * Generate a bespoke 4:3 repository cover via gemini-3.1-flash-lite-image and store it in Vercel Blob or local cache.
 */
export async function generateAndSaveRepoCover(project: ProjectRecord): Promise<string> {
  const safeSlug = sanitizeCoverSlug(project.slug || project.id);
  if (!safeSlug) {
    throw new Error('Cannot generate cover for project without a valid slug.');
  }

  // Return existing cached cover if already generated
  const existingBlob = await findBlobCoverUrl(safeSlug);
  if (existingBlob) return existingBlob;

  const existingLocal = await findLocalCoverFile(safeSlug);
  if (existingLocal && !process.env.BLOB_READ_WRITE_TOKEN?.trim()) {
    return `/api/cover?slug=${encodeURIComponent(safeSlug)}`;
  }

  const ai = getGeminiImageClient();
  const prompt = buildRepoCoverPrompt(project);

  const response = await ai.models.generateContent({
    model: IMAGE_MODEL,
    contents: prompt,
    config: {
      imageConfig: {
        aspectRatio: '4:3',
      },
    },
  });

  const parts = response.candidates?.[0]?.content?.parts || [];
  const imagePart = parts.find((part) => Boolean(part.inlineData?.data));
  if (!imagePart?.inlineData?.data) {
    throw new Error(`No image bytes returned by ${IMAGE_MODEL} for "${project.slug}".`);
  }

  const mimeType = imagePart.inlineData.mimeType || 'image/png';
  const ext = extFromMimeType(mimeType);
  const buffer = Buffer.from(imagePart.inlineData.data, 'base64');

  if (process.env.BLOB_READ_WRITE_TOKEN?.trim()) {
    const blob = await put(`covers/${safeSlug}.${ext}`, buffer, {
      access: 'public',
      contentType: mimeType,
      addRandomSuffix: false,
      allowOverwrite: true,
    });
    return blob.url;
  }

  const targetPath = resolveConfinedPath(COVERS_DIR, `${safeSlug}.${ext}`);
  if (!targetPath) {
    throw new Error('Resolved cover path outside allowed cache directory.');
  }

  await fs.mkdir(COVERS_DIR, { recursive: true, mode: 0o700 });
  await fs.writeFile(targetPath, buffer, { mode: 0o600 });
  return `/api/cover?slug=${encodeURIComponent(safeSlug)}`;
}
