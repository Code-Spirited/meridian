import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../app.js';
import { Course } from '../../models/course.model.js';
import { seedStarterContent } from '../../seed/seed.js';
import { useTestDatabase } from '../../test/database.js';

useTestDatabase();
const app = createApp();

beforeEach(async () => {
  await seedStarterContent();
});

describe('search engines', () => {
  it('lists every published course in the sitemap, and nothing unpublished', async () => {
    await Course.updateOne({ slug: 'study-smarter' }, { status: 'draft' });
    const res = await request(app).get('/sitemap.xml').expect(200);
    expect(res.headers['content-type']).toContain('application/xml');
    expect(res.text).toContain('/courses/how-the-web-works</loc>');
    expect(res.text).toContain('/categories/');
    expect(res.text).not.toContain('study-smarter');
  });

  it('keeps private areas and certificates out of search engines', async () => {
    const res = await request(app).get('/robots.txt').expect(200);
    expect(res.text).toContain('Disallow: /admin');
    expect(res.text).toContain('Disallow: /certificates/');
    expect(res.text).toMatch(/Sitemap: http.*\/sitemap\.xml/);
  });
});
