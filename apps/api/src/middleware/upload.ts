import { mkdirSync } from 'node:fs';
import type { RequestHandler } from 'express';
import multer from 'multer';
import { CAPTION_MAX_BYTES, IMAGE_MAX_BYTES, VIDEO_MAX_BYTES } from '@meridian/shared';
import { TEMP_ROOT } from '../lib/storage.js';
import { AppError } from './errors.js';

/**
 * File uploads with Multer (it reads "multipart/form-data", the format browsers use to send
 * files). Small files (images, captions) are kept in memory; videos are streamed straight to a
 * temporary file on disk, so a 1 GB upload never sits in the server's memory.
 *
 * File types are checked twice: the browser's claimed type here, and the file's real first
 * bytes (its "magic number") in lib/file-checks.ts. The claimed type alone can be faked.
 */
mkdirSync(TEMP_ROOT, { recursive: true });

function wrap(handler: RequestHandler, tooLargeMessage: string): RequestHandler {
  return (req, res, next) => {
    handler(req, res, (err: unknown) => {
      if (err instanceof multer.MulterError) {
        return next(
          new AppError(
            err.code === 'LIMIT_FILE_SIZE' ? 413 : 400,
            err.code === 'LIMIT_FILE_SIZE' ? 'FILE_TOO_LARGE' : 'UPLOAD_FAILED',
            err.code === 'LIMIT_FILE_SIZE' ? tooLargeMessage : 'The upload could not be read.',
          ),
        );
      }
      next(err);
    });
  };
}

const typeFilter =
  (allowed: string[], message: string): multer.Options['fileFilter'] =>
  (_req, file, callback) => {
    if (allowed.includes(file.mimetype)) callback(null, true);
    else callback(new AppError(415, 'UNSUPPORTED_FILE', message));
  };

export const imageUpload = wrap(
  multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: IMAGE_MAX_BYTES, files: 1 },
    fileFilter: typeFilter(
      ['image/jpeg', 'image/png', 'image/webp'],
      'Use a JPG, PNG or WebP image.',
    ),
  }).single('file'),
  'Images can be up to 5 MB.',
);

export const videoUpload = wrap(
  multer({
    dest: TEMP_ROOT,
    limits: { fileSize: VIDEO_MAX_BYTES, files: 1 },
    fileFilter: typeFilter(['video/mp4', 'video/webm'], 'Use an MP4 or WebM video.'),
  }).single('file'),
  'Videos can be up to 1 GB.',
);

export const captionUpload = wrap(
  multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: CAPTION_MAX_BYTES, files: 1 },
    // Browsers report .vtt files inconsistently, so the real check is the file's content.
    fileFilter: (_req, _file, callback) => callback(null, true),
  }).single('file'),
  'Caption files can be up to 512 KB.',
);
