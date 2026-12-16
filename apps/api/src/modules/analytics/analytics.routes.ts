import { Router } from 'express';
import { requireAuth, requireRole } from '../../middleware/auth.js';
import * as analytics from './analytics.service.js';

/** Analytics: a course's numbers for its instructor (or an admin), and the admin overview. */
export const analyticsRouter = Router();

analyticsRouter.get(
  '/studio/courses/:id/analytics',
  requireAuth,
  requireRole('instructor', 'admin'),
  async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({ analytics: await analytics.getCourseAnalytics(req.user!, String(req.params.id)) });
  },
);

analyticsRouter.get('/admin/overview', requireAuth, requireRole('admin'), async (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.json({ overview: await analytics.getAdminOverview() });
});
