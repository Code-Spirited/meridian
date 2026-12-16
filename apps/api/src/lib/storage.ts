import { randomBytes } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { mkdir, rename, rm, stat, writeFile } from 'node:fs/promises';
import { dirname, extname, join, normalize, resolve, sep } from 'node:path';
import type { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
  S3ServiceException,
} from '@aws-sdk/client-s3';
import { Upload } from '@aws-sdk/lib-storage';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import express, { type Request, type RequestHandler, type Response } from 'express';
import { cloudStorage, env } from '../config/env.js';
import { PROJECT_ROOT } from '../config/paths.js';
import { AppError } from '../middleware/errors.js';
import { StoredFile } from '../models/stored-file.model.js';

/**
 * File storage behind a small interface: save, delete, size, send (ARCHITECTURE.md §9.9).
 *
 * Two "drivers", chosen by the settings:
 * - local: files in the project's storage/ folder (your computer; tests);
 * - cloud: Backblaze B2 or any S3-compatible service (production), when S3_* is set.
 * The rest of the code calls only these functions, so it never knows which one is in use.
 *
 * Two areas:
 * - public/  → course covers and profile photos: anyone may see them.
 * - private/ → videos and captions: only sent after an access check (see learning routes).
 * In the cloud, both are folders ("prefixes") of ONE private bucket: nothing is public there.
 */
export type Area = 'public' | 'private';

export const STORAGE_ROOT = resolve(
  PROJECT_ROOT,
  env.NODE_ENV === 'test' ? 'storage-test' : 'storage',
);
export const PUBLIC_ROOT = join(STORAGE_ROOT, 'public');
export const PRIVATE_ROOT = join(STORAGE_ROOT, 'private');
export const PUBLIC_URL_PREFIX = '/media';
/** Large uploads are written here first, then moved into storage. Always on local disk. */
export const TEMP_ROOT = join(STORAGE_ROOT, 'tmp');

const rootOf = (area: Area) => (area === 'public' ? PUBLIC_ROOT : PRIVATE_ROOT);

/**
 * Checks a stored "key" (like "covers/abc/9f2c.webp"): letters, digits, -, _, . and /
 * only, and no ".." anywhere. This blocks "path traversal" (e.g. "../../.env") for both
 * drivers, before any disk or cloud call.
 */
function assertKey(key: string) {
  if (!/^[a-zA-Z0-9][a-zA-Z0-9._/-]*$/.test(key) || key.split('/').includes('..')) {
    throw new AppError(400, 'INVALID_FILE', 'Invalid file address.');
  }
}

/** Local driver: a key → a full path, refusing anything outside the storage folder. */
export function resolveKey(area: Area, key: string): string {
  assertKey(key);
  const root = rootOf(area);
  const full = resolve(root, normalize(key));
  if (!full.startsWith(root + sep))
    throw new AppError(400, 'INVALID_FILE', 'Invalid file address.');
  return full;
}

/** A new, unguessable file name inside a folder: "videos/<lessonId>/1a2b3c….mp4". */
export function newKey(folder: string, extension: string): string {
  return `${folder}/${randomBytes(12).toString('hex')}.${extension}`;
}

export const publicUrl = (key: string) => `${PUBLIC_URL_PREFIX}/${key}`;
/** Turns "/media/covers/x.webp" back into its key "covers/x.webp" (for deleting old files). */
export const keyFromPublicUrl = (url: string | null | undefined) =>
  url?.startsWith(`${PUBLIC_URL_PREFIX}/`) ? url.slice(PUBLIC_URL_PREFIX.length + 1) : null;

const CONTENT_TYPES: Record<string, string> = {
  '.webp': 'image/webp',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.vtt': 'text/vtt; charset=utf-8',
};
const contentTypeOf = (key: string) =>
  CONTENT_TYPES[extname(key).toLowerCase()] ?? 'application/octet-stream';

// ─── Cloud driver (S3-compatible) ──────────────────────────────────────────────────

let client: S3Client | null = null;
function s3(): S3Client {
  client ??= new S3Client({
    endpoint: env.S3_ENDPOINT,
    region: env.S3_REGION,
    credentials: {
      accessKeyId: env.S3_ACCESS_KEY_ID!,
      secretAccessKey: env.S3_SECRET_ACCESS_KEY!,
    },
    // "bucket in the path" (https://host/bucket/key): works with B2, R2, MinIO and test servers.
    forcePathStyle: true,
  });
  return client;
}
const objectKey = (area: Area, key: string) => `${area}/${key}`;
const isMissing = (err: unknown) =>
  err instanceof S3ServiceException && (err.name === 'NoSuchKey' || err.name === 'NotFound');

// ─── The storage budget ──────────────────────────────────────────────────────

export const STORAGE_BUDGET_BYTES = env.STORAGE_BUDGET_MB * 1024 * 1024;

/** Total size of everything Meridian keeps, from its own records (no storage requests). */
export async function storageUsedBytes(): Promise<number> {
  const [row] = await StoredFile.aggregate<{ total: number }>([
    { $group: { _id: null, total: { $sum: '$bytes' } } },
  ]);
  return row?.total ?? 0;
}

/**
 * Refuses an upload that would go over the budget. Two uploads at the very same moment could
 * both pass; the margin below the provider's free limit (2 GB by default) absorbs that.
 */
async function assertFits(bytes: number): Promise<void> {
  if ((await storageUsedBytes()) + bytes > STORAGE_BUDGET_BYTES) {
    throw new AppError(
      507,
      'STORAGE_FULL',
      'Meridian’s file storage is full, so this upload can’t be saved. Please tell the site’s admin. (Tip: YouTube lessons need no storage.)',
    );
  }
}

const remember = (area: Area, key: string, bytes: number) =>
  StoredFile.updateOne({ area, key }, { $set: { bytes } }, { upsert: true });

// ─── The interface the rest of the code uses ─────────────────────────────────

export async function saveBuffer(area: Area, key: string, data: Buffer): Promise<void> {
  assertKey(key);
  await assertFits(data.length);
  await saveBufferUnchecked(area, key, data);
  await remember(area, key, data.length);
}

async function saveBufferUnchecked(area: Area, key: string, data: Buffer): Promise<void> {
  if (cloudStorage) {
    await s3().send(
      new PutObjectCommand({
        Bucket: env.S3_BUCKET,
        Key: objectKey(area, key),
        Body: data,
        ContentType: contentTypeOf(key),
      }),
    );
    return;
  }
  const full = resolveKey(area, key);
  await mkdir(dirname(full), { recursive: true });
  await writeFile(full, data);
}

/** Moves an already-written temporary file (large uploads go to disk first) into storage. */
export async function moveIntoStorage(area: Area, key: string, tempPath: string): Promise<void> {
  assertKey(key);
  const { size } = await stat(tempPath);
  try {
    await assertFits(size);
  } catch (err) {
    await rm(tempPath, { force: true }); // don't leave the refused upload on disk
    throw err;
  }
  await moveUnchecked(area, key, tempPath);
  await remember(area, key, size);
}

async function moveUnchecked(area: Area, key: string, tempPath: string): Promise<void> {
  if (cloudStorage) {
    try {
      // "Multipart upload": big files go up in 8 MB pieces, several at a time, and one failed
      // piece is retried alone instead of restarting the whole video.
      await new Upload({
        client: s3(),
        params: {
          Bucket: env.S3_BUCKET,
          Key: objectKey(area, key),
          Body: createReadStream(tempPath),
          ContentType: contentTypeOf(key),
        },
        partSize: 8 * 1024 * 1024,
        queueSize: 4,
      }).done();
    } finally {
      await rm(tempPath, { force: true });
    }
    return;
  }
  const full = resolveKey(area, key);
  await mkdir(dirname(full), { recursive: true });
  await rename(tempPath, full);
}

export async function deleteFile(area: Area, key: string | null | undefined): Promise<void> {
  if (!key) return;
  assertKey(key);
  if (cloudStorage) {
    await s3().send(new DeleteObjectCommand({ Bucket: env.S3_BUCKET, Key: objectKey(area, key) }));
  } else {
    await rm(resolveKey(area, key), { force: true });
  }
  await StoredFile.deleteOne({ area, key });
}

export async function fileSize(area: Area, key: string): Promise<number | null> {
  assertKey(key);
  try {
    if (cloudStorage) {
      const head = await s3().send(
        new HeadObjectCommand({ Bucket: env.S3_BUCKET, Key: objectKey(area, key) }),
      );
      return head.ContentLength ?? null;
    }
    return (await stat(resolveKey(area, key))).size;
  } catch {
    return null;
  }
}

/**
 * For videos in the cloud: a short-lived signed link straight to the file. The browser then
 * fetches the video from storage itself, so video traffic doesn't pass through (and use up)
 * our server. The access check has already happened before this is handed out.
 * On Backblaze's free plan these downloads count toward its daily download cap (1 GB a day
 * with caps at $0): when it's reached, videos stop until the next day; nothing is charged.
 * Locally there's no such link: the file is sent by our server.
 */
export async function signedDownloadUrl(area: Area, key: string): Promise<string | null> {
  assertKey(key);
  if (!cloudStorage) return null;
  return getSignedUrl(
    s3(),
    new GetObjectCommand({ Bucket: env.S3_BUCKET, Key: objectKey(area, key) }),
    { expiresIn: SIGNED_URL_SECONDS },
  );
}
export const SIGNED_URL_SECONDS = 6 * 60 * 60; // long enough for a long lesson with pauses

/**
 * Sends a stored file to the browser. Supports "range requests" ("bytes 5,000,000–6,000,000"),
 * which is how a video player jumps to any point without downloading the whole file.
 */
export async function sendStoredFile(
  req: Request,
  res: Response,
  area: Area,
  key: string,
  cacheControl: string,
): Promise<void> {
  assertKey(key);
  if (!cloudStorage) {
    await new Promise<void>((done, fail) =>
      res.sendFile(resolveKey(area, key), { headers: { 'Cache-Control': cacheControl } }, (err) =>
        err && !res.headersSent ? fail(err) : done(),
      ),
    );
    return;
  }

  const range = typeof req.headers.range === 'string' ? req.headers.range : undefined;
  try {
    const object = await s3().send(
      new GetObjectCommand({ Bucket: env.S3_BUCKET, Key: objectKey(area, key), Range: range }),
    );
    res.status(object.ContentRange ? 206 : 200);
    res.setHeader('Content-Type', object.ContentType ?? contentTypeOf(key));
    res.setHeader('Cache-Control', cacheControl);
    res.setHeader('Accept-Ranges', 'bytes');
    if (object.ContentLength !== undefined) res.setHeader('Content-Length', object.ContentLength);
    if (object.ContentRange) res.setHeader('Content-Range', object.ContentRange);
    if (object.ETag) res.setHeader('ETag', object.ETag);
    await pipeline(object.Body as Readable, res);
  } catch (err) {
    if (isMissing(err)) throw new AppError(404, 'FILE_NOT_FOUND', 'This file doesn’t exist.');
    if (err instanceof S3ServiceException && err.name === 'InvalidRange') {
      res.status(416).end();
      return;
    }
    throw err;
  }
}

/**
 * Public files (/media/…). Locally: served straight from the folder. In the cloud: passed
 * through our server from the private bucket. Their names are random and never reused, so
 * browsers may keep them for a year ("immutable").
 */
export function publicFiles(): RequestHandler {
  const cache = 'public, max-age=31536000, immutable';
  if (!cloudStorage) {
    return express.static(PUBLIC_ROOT, {
      immutable: true,
      maxAge: '365d',
      index: false,
      dotfiles: 'deny',
    });
  }
  return (req, res, next) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') return next();
    sendStoredFile(req, res, 'public', decodeURIComponent(req.path.slice(1)), cache).catch(next);
  };
}
