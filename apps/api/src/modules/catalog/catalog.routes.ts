import { Router } from 'express';
import { catalogQuerySchema } from '@meridian/shared';
import * as catalog from './catalog.service.js';

/** Public catalog endpoints: no sign-in needed. */
export const catalogRouter = Router();

catalogRouter.get('/categories', async (_req, res) => {
  res.json({ categories: await catalog.listCategories() });
});

catalogRouter.get('/courses', async (req, res) => {
  // The same shared rules the Explore page uses to build its address.
  const query = catalogQuerySchema.parse(req.query);
  res.json(await catalog.listCourses(query));
});

catalogRouter.get('/courses/:slug', async (req, res) => {
  res.json({ course: await catalog.getCourseBySlug(String(req.params.slug).toLowerCase()) });
});

catalogRouter.get('/instructors/:id', async (req, res) => {
  res.json({ instructor: await catalog.getInstructorProfile(String(req.params.id)) });
});
