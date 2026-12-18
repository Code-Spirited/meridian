import { describe, expect, it } from 'vitest';
import { parseYouTubeId, youtubeInputSchema } from './youtube.js';

const ID = '3EvjwlQ43_4';

describe('parseYouTubeId', () => {
  it('reads every common link style', () => {
    for (const link of [
      `https://www.youtube.com/watch?v=${ID}`,
      `https://youtube.com/watch?v=${ID}&t=42s`,
      `https://m.youtube.com/watch?v=${ID}`,
      `https://youtu.be/${ID}`,
      `https://youtu.be/${ID}?si=abc`,
      `https://www.youtube.com/embed/${ID}`,
      `https://www.youtube-nocookie.com/embed/${ID}?rel=0`,
      `https://www.youtube.com/shorts/${ID}`,
      `youtube.com/watch?v=${ID}`,
      ID,
    ]) {
      expect(parseYouTubeId(link), link).toBe(ID);
    }
  });

  it('refuses other sites and broken links', () => {
    for (const link of [
      `https://vimeo.com/${ID}`,
      `https://evil.example/watch?v=${ID}`,
      'https://www.youtube.com/watch?v=short',
      'https://www.youtube.com/@somechannel',
      'not a link',
      '',
    ]) {
      expect(parseYouTubeId(link), link).toBeNull();
    }
  });

  it('checks the whole form', () => {
    expect(
      youtubeInputSchema.safeParse({ url: `https://youtu.be/${ID}`, license: 'cc-by' }).success,
    ).toBe(true);
    expect(
      youtubeInputSchema.safeParse({ url: 'https://vimeo.com/1', license: 'cc-by' }).success,
    ).toBe(false);
    expect(
      youtubeInputSchema.safeParse({ url: `https://youtu.be/${ID}`, license: 'stolen' }).success,
    ).toBe(false);
  });
});
