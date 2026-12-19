import { Router } from 'express';
import { env } from '../../config/env.js';
import { Category } from '../../models/category.model.js';
import { Course } from '../../models/course.model.js';

/**
 * Help for search engines (ARCHITECTURE.md §9.3):
 * - robots.txt says which parts not to visit (private areas, the API);
 * - sitemap.xml lists every public page, built live from the database, so new courses
 *   are found without anyone updating a file.
 */
export const seoRouter = Router();

const escapeXml = (text: string) =>
  text.replace(
    /[<>&'"]/g,
    (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' })[c]!,
  );

seoRouter.get('/robots.txt', (_req, res) => {
  res.type('text/plain').send(
    [
      'User-agent: *',
      'Disallow: /api/',
      'Disallow: /studio',
      'Disallow: /admin',
      'Disallow: /settings',
      'Disallow: /home',
      'Disallow: /certificates/', // people's names: only for those they share the link with
      `Sitemap: ${env.APP_ORIGIN}/sitemap.xml`,
      '',
    ].join('\n'),
  );
});

seoRouter.get('/sitemap.xml', async (_req, res) => {
  const [courses, categories] = await Promise.all([
    Course.find({ status: 'published' }, { slug: 1, updatedAt: 1 })
      .sort({ publishedAt: -1 })
      .lean(),
    Category.find({}, { slug: 1 }).lean(),
  ]);
  const url = (path: string, lastmod?: Date) =>
    `  <url><loc>${escapeXml(env.APP_ORIGIN + path)}</loc>${
      lastmod ? `<lastmod>${lastmod.toISOString().slice(0, 10)}</lastmod>` : ''
    }</url>`;
  const body = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    url('/'),
    url('/courses'),
    url('/privacy'),
    url('/terms'),
    ...categories.map((c) => url(`/categories/${c.slug}`)),
    ...courses.map((c) => url(`/courses/${c.slug}`, c.updatedAt)),
    '</urlset>',
    '',
  ].join('\n');
  res.setHeader('Cache-Control', 'public, max-age=3600');
  res.type('application/xml').send(body);
});
