import { env } from '../config/env.js';
import { AppError } from '../middleware/errors.js';
import { logger } from './logger.js';

/**
 * Asks YouTube about a video before it becomes a lesson.
 *
 * 1. oEmbed (public, no key): does the video exist, is it public, and does its owner allow
 *    embedding? Also gives the title and channel for the credit line.
 * 2. YouTube Data API (only with YOUTUBE_API_KEY): the video's length, and its real licence,
 *    so a normal video can't be labelled "Creative Commons" by mistake.
 */
export interface YouTubeFacts {
  title: string;
  channel: string;
  channelUrl: string;
  /** null when no YOUTUBE_API_KEY is set. */
  durationSec: number | null;
  /** 'creativeCommon' or 'youtube' (standard licence); null when no key is set. */
  licenseOnYouTube: 'creativeCommon' | 'youtube' | null;
}

/** "PT1H2M3S" → 3723 */
export function isoDurationToSeconds(iso: string): number {
  const match = /^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(iso);
  if (!match) return 0;
  const [, d, h, m, s] = match.map((n) => Number(n ?? 0));
  return d! * 86_400 + h! * 3600 + m! * 60 + s!;
}

export async function lookUpYouTubeVideo(videoId: string): Promise<YouTubeFacts> {
  const watch = `https://www.youtube.com/watch?v=${videoId}`;
  let oembed: Response;
  try {
    oembed = await fetch(
      `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(watch)}`,
      { signal: AbortSignal.timeout(10_000) },
    );
  } catch {
    throw new AppError(502, 'YOUTUBE_UNAVAILABLE', 'YouTube didn’t answer. Please try again.');
  }
  if (oembed.status === 401 || oembed.status === 403) {
    throw new AppError(
      422,
      'YOUTUBE_NOT_EMBEDDABLE',
      'This video’s owner doesn’t allow it to be played on other websites. Choose another video.',
    );
  }
  if (!oembed.ok) {
    throw new AppError(
      404,
      'YOUTUBE_NOT_FOUND',
      'This video doesn’t exist, or it’s private. Check the link.',
    );
  }
  const info = (await oembed.json()) as {
    title?: string;
    author_name?: string;
    author_url?: string;
  };
  const facts: YouTubeFacts = {
    title: (info.title ?? 'YouTube video').slice(0, 200),
    channel: (info.author_name ?? 'YouTube').slice(0, 120),
    channelUrl: info.author_url?.startsWith('https://www.youtube.com/') ? info.author_url : watch,
    durationSec: null,
    licenseOnYouTube: null,
  };

  if (env.YOUTUBE_API_KEY) {
    try {
      const params = new URLSearchParams({
        part: 'contentDetails,status',
        id: videoId,
        key: env.YOUTUBE_API_KEY,
      });
      const res = await fetch(`https://www.googleapis.com/youtube/v3/videos?${params}`, {
        signal: AbortSignal.timeout(10_000),
      });
      const data = (await res.json()) as {
        items?: { contentDetails?: { duration?: string }; status?: { license?: string } }[];
      };
      const item = data.items?.[0];
      if (item) {
        facts.durationSec = isoDurationToSeconds(item.contentDetails?.duration ?? '') || null;
        const license = item.status?.license;
        facts.licenseOnYouTube =
          license === 'creativeCommon' || license === 'youtube' ? license : null;
      }
    } catch (err) {
      // The details are a bonus; the video itself was already confirmed above.
      logger.warn({ reason: (err as Error).message }, 'YouTube Data API lookup failed');
    }
  }
  return facts;
}
