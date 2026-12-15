import { Router } from 'express';
import { refundSchema, rejectCourseSchema } from '@meridian/shared';
import * as payments from '../payments/payments.service.js';
import { requireAuth, requireRole } from '../../middleware/auth.js';
import { validateBody } from '../../middleware/validate.js';
import * as admin from './admin.service.js';

/** /api/v1/admin — admins only. */
export const adminRouter = Router();
adminRouter.use(requireAuth, requireRole('admin'));

adminRouter.get('/reviews', async (_req, res) => {
  res.json({ courses: await admin.listReviewQueue() });
});

adminRouter.post('/courses/:id/approve', async (req, res) => {
  await admin.approveCourse(String(req.params.id));
  res.status(204).end();
});

adminRouter.post('/courses/:id/reject', validateBody(rejectCourseSchema), async (req, res) => {
  await admin.rejectCourse(String(req.params.id), req.body.note);
  res.status(204).end();
});

adminRouter.get('/orders', async (_req, res) => {
  res.json({ orders: await payments.listOrdersForAdmin() });
});

adminRouter.post('/orders/:id/refund', validateBody(refundSchema), async (req, res) => {
  await payments.refundOrder(String(req.params.id), req.body.reason);
  res.status(204).end();
});
