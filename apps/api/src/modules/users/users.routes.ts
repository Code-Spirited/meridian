import { Router } from 'express';
import { changePasswordSchema, deleteAccountSchema, updateProfileSchema } from '@meridian/shared';
import { requireAuth } from '../../middleware/auth.js';
import { AppError } from '../../middleware/errors.js';
import { sensitiveLimiter } from '../../middleware/rate-limit.js';
import { imageUpload } from '../../middleware/upload.js';
import { validateBody } from '../../middleware/validate.js';
import { toPublicUser } from '../../models/user.model.js';
import { clearAuthCookies } from '../auth/auth.cookies.js';
import * as users from './users.service.js';

/** /api/v1/me — the signed-in user's own account. Every route requires sign-in. */
export const meRouter = Router();
meRouter.use(requireAuth);

meRouter.patch('/', validateBody(updateProfileSchema), async (req, res) => {
  const user = await users.updateProfile(req.user!, req.body);
  res.json({ user: toPublicUser(user) });
});

meRouter.patch(
  '/password',
  sensitiveLimiter,
  validateBody(changePasswordSchema),
  async (req, res) => {
    await users.changePassword(req.user!.id as string, req.sessionId, req.body);
    res.status(204).end();
  },
);

meRouter.get('/sessions', async (req, res) => {
  res.json({ sessions: await users.listSessions(req.user!.id as string, req.sessionId) });
});

meRouter.post('/sessions/end-others', async (req, res) => {
  await users.endOtherSessions(req.user!.id as string, req.sessionId);
  res.status(204).end();
});

meRouter.delete('/sessions/:id', async (req, res) => {
  await users.endSession(req.user!.id as string, req.params.id as string);
  res.status(204).end();
});

meRouter.delete('/', sensitiveLimiter, validateBody(deleteAccountSchema), async (req, res) => {
  await users.deleteAccount(req.user!.id as string, req.body.password);
  clearAuthCookies(res);
  res.status(204).end();
});

meRouter.post('/become-instructor', async (req, res) => {
  const user = await users.becomeInstructor(req.user!);
  res.json({ user: toPublicUser(user) });
});

meRouter.post('/avatar', imageUpload, async (req, res) => {
  if (!req.file) throw new AppError(400, 'NO_FILE', 'Choose an image to upload.');
  res.json({ user: toPublicUser(await users.setAvatar(req.user!, req.file.buffer)) });
});

meRouter.delete('/avatar', async (req, res) => {
  res.json({ user: toPublicUser(await users.removeAvatar(req.user!)) });
});
