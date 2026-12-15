import { open } from 'node:fs/promises';
import sharp from 'sharp';
import { AppError } from '../middleware/errors.js';

/**
 * Checks what a file REALLY is, from its first bytes ("magic numbers"), because the type a
 * browser claims can be faked. A renamed .exe will not pass as a video.
 */
export async function assertVideoFile(path: string): Promise<'mp4' | 'webm'> {
  const handle = await open(path, 'r');
  try {
    const { buffer } = await handle.read(Buffer.alloc(12), 0, 12, 0);
    if (buffer.subarray(4, 8).toString('ascii') === 'ftyp') return 'mp4';
    if (buffer.readUInt32BE(0) === 0x1a45dfa3) return 'webm';
  } finally {
    await handle.close();
  }
  throw new AppError(415, 'UNSUPPORTED_FILE', 'This file isn’t a valid MP4 or WebM video.');
}

/** Caption files must be WebVTT: plain text starting with "WEBVTT". */
export function assertCaptionFile(data: Buffer): void {
  const text = data.toString('utf8').replace(/^\uFEFF/, '');
  if (!text.startsWith('WEBVTT')) {
    throw new AppError(415, 'UNSUPPORTED_FILE', 'Captions must be a WebVTT (.vtt) file.');
  }
}

/**
 * Re-encodes an uploaded image to WebP at a fixed size. Re-encoding also strips hidden data
 * (like GPS location in photos) and anything that isn't really an image fails here.
 */
export async function processImage(
  data: Buffer,
  size: { width: number; height: number },
): Promise<Buffer> {
  try {
    return await sharp(data)
      .rotate()
      .resize(size.width, size.height, { fit: 'cover' })
      .webp({ quality: 82 })
      .toBuffer();
  } catch {
    throw new AppError(415, 'UNSUPPORTED_FILE', 'This file isn’t a valid image.');
  }
}
