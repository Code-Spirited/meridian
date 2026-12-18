import { z } from 'zod';

/**
 * YouTube video lessons. The video stays on YouTube and plays through YouTube's own player
 * (privacy-enhanced mode); Meridian stores only its ID and the credit details.
 *
 * Licence rules (checked by the server):
 * - own:      the instructor's own video → any course
 * - cc-by:    Creative Commons Attribution → any course, with credit (CC BY allows selling)
 * - standard: someone else's video that allows embedding → FREE courses only
 */
export const YOUTUBE_LICENSES = ['own', 'cc-by', 'standard'] as const;
export type YoutubeLicense = (typeof YOUTUBE_LICENSES)[number];

export const YOUTUBE_LICENSE_LABELS: Record<YoutubeLicense, string> = {
  own: 'My own video',
  'cc-by': 'Creative Commons (CC BY)',
  standard: 'Someone else’s video (free courses only)',
};

export interface YoutubeVideo {
  videoId: string;
  title: string;
  channel: string;
  channelUrl: string;
  license: YoutubeLicense;
}

/**
 * Finds the 11-character video ID in any common YouTube link: watch?v=…, youtu.be/…,
 * /embed/…, /shorts/…, /live/…, youtube-nocookie.com. Returns null for anything else.
 */
export function parseYouTubeId(input: string): string | null {
  const text = input.trim();
  if (/^[A-Za-z0-9_-]{11}$/.test(text)) return text;
  // Only YouTube's own hosts; the ID is exactly 11 characters, followed by the end or ?&#/.
  const long =
    /^(?:https?:\/\/)?(?:www\.|m\.|music\.)?(?:youtube\.com|youtube-nocookie\.com)\/(?:watch\?(?:[^#]*&)?v=|embed\/|shorts\/|live\/|v\/)([A-Za-z0-9_-]{11})(?=$|[?&#/])/i;
  const short = /^(?:https?:\/\/)?youtu\.be\/([A-Za-z0-9_-]{11})(?=$|[?#/])/i;
  return long.exec(text)?.[1] ?? short.exec(text)?.[1] ?? null;
}

export const youtubeInputSchema = z.object({
  url: z
    .string()
    .trim()
    .max(300)
    .refine((value) => parseYouTubeId(value) !== null, {
      error: 'Paste a YouTube video link, like https://www.youtube.com/watch?v=…',
    }),
  license: z.enum(YOUTUBE_LICENSES, { error: 'Choose whose video this is.' }),
  /** Only needed when the server can't read the length from YouTube. */
  durationSec: z.number().int().min(1).max(36_000).optional(),
});
export type YoutubeInput = z.infer<typeof youtubeInputSchema>;

/** The privacy-enhanced player address (no tracking cookies until the viewer presses play). */
export const youtubeEmbedUrl = (videoId: string) =>
  `https://www.youtube-nocookie.com/embed/${videoId}?rel=0`;
export const youtubeWatchUrl = (videoId: string) => `https://www.youtube.com/watch?v=${videoId}`;
