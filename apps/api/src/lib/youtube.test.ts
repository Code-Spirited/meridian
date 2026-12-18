import { afterEach, describe, expect, it, vi } from 'vitest';

// With a YouTube key, the server reads the real length and licence.
vi.hoisted(() => {
  process.env.YOUTUBE_API_KEY = 'fake-youtube-key-for-tests-000';
});
const { isoDurationToSeconds, lookUpYouTubeVideo } = await import('./youtube.js');

afterEach(() => vi.unstubAllGlobals());

const json = (body: unknown) => new Response(JSON.stringify(body), { status: 200 });

describe('YouTube lookups', () => {
  it('reads YouTube’s duration format', () => {
    expect(isoDurationToSeconds('PT6M43S')).toBe(403);
    expect(isoDurationToSeconds('PT1H2M3S')).toBe(3723);
    expect(isoDurationToSeconds('PT45S')).toBe(45);
    expect(isoDurationToSeconds('nonsense')).toBe(0);
  });

  it('reads the length and the real licence with a key', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn((url: string) =>
        Promise.resolve(
          url.startsWith('https://www.youtube.com/oembed')
            ? json({ title: 'T', author_name: 'C', author_url: 'https://www.youtube.com/@c' })
            : json({
                items: [
                  { contentDetails: { duration: 'PT6M43S' }, status: { license: 'youtube' } },
                ],
              }),
        ),
      ),
    );
    const facts = await lookUpYouTubeVideo('3EvjwlQ43_4');
    expect(facts).toMatchObject({ durationSec: 403, licenseOnYouTube: 'youtube', channel: 'C' });
  });
});
