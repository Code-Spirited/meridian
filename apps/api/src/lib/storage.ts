import { randomBytes } from 'node:crypto';
import { mkdir, rename, rm, stat, writeFile } from 'node:fs/promises';
import { dirname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { env } from '../config/env.js';

/**
 * File storage behind a small interface: save, locate, delete.
 *
 * Today files live on this computer's disk (in /storage). Production at scale would use
 * cloud storage (S3, Cloudflare R2…). Because the rest of the code only uses these
 * functions, switching means rewriting this one file (ARCHITECTURE.md §9.9).
 *
 * Two areas:
 * - public/  → course covers and profile photos: anyone may see them, served directly.
 * - private/ → videos and captions: only sent after an access check (see learning routes).
 */
const projectRoot = fileURLToPath(new URL('../../../../', import.meta.url));
export const STORAGE_ROOT = resolve(
  projectRoot,
  env.NODE_ENV === 'test' ? 'storage-test' : 'storage',
);
export const PUBLIC_ROOT = join(STORAGE_ROOT, 'public');
export const PRIVATE_ROOT = join(STORAGE_ROOT, 'private');
export const PUBLIC_URL_PREFIX = '/media';

type Area = 'public' | 'private';
const rootOf = (area: Area) => (area === 'public' ? PUBLIC_ROOT : PRIVATE_ROOT);

/**
 * Turns a stored "key" (like "covers/abc/9f2c.webp") into a full path, refusing anything
 * that would escape the storage folder (e.g. "../../.env": a "path traversal" attack).
 */
export function resolveKey(area: Area, key: string): string {
  const root = rootOf(area);
  const full = resolve(root, normalize(key));
  if (!full.startsWith(root + sep)) throw new Error('Invalid storage key');
  return full;
}

/** A new, unguessable file name inside a folder: "videos/<lessonId>/1a2b3c….mp4". */
export function newKey(folder: string, extension: string): string {
  return `${folder}/${randomBytes(12).toString('hex')}.${extension}`;
}

export async function saveBuffer(area: Area, key: string, data: Buffer): Promise<void> {
  const full = resolveKey(area, key);
  await mkdir(dirname(full), { recursive: true });
  await writeFile(full, data);
}

/** Moves an already-written temporary file (large uploads go to disk first) into place. */
export async function moveIntoStorage(area: Area, key: string, tempPath: string): Promise<void> {
  const full = resolveKey(area, key);
  await mkdir(dirname(full), { recursive: true });
  await rename(tempPath, full);
}

export async function deleteFile(area: Area, key: string | null | undefined): Promise<void> {
  if (!key) return;
  await rm(resolveKey(area, key), { force: true });
}

export async function fileSize(area: Area, key: string): Promise<number | null> {
  try {
    return (await stat(resolveKey(area, key))).size;
  } catch {
    return null;
  }
}

export const publicUrl = (key: string) => `${PUBLIC_URL_PREFIX}/${key}`;
/** Turns "/media/covers/x.webp" back into its key "covers/x.webp" (for deleting old files). */
export const keyFromPublicUrl = (url: string | null | undefined) =>
  url?.startsWith(`${PUBLIC_URL_PREFIX}/`) ? url.slice(PUBLIC_URL_PREFIX.length + 1) : null;

export const TEMP_ROOT = join(STORAGE_ROOT, 'tmp');
