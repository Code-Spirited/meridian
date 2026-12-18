import { Router, type Request, type Response } from 'express';
import {
  forgotPasswordSchema,
  loginSchema,
  resetPasswordSchema,
  signupSchema,
  verifyEmailSchema,
} from '@meridian/shared';
import { describeDevice } from '../../lib/device.js';
import { requireAuth } from '../../middleware/auth.js';
import { AppError } from '../../middleware/errors.js';
import {
  emailLimiter,
  loginLimiter,
  sensitiveLimiter,
  signupLimiter,
} from '../../middleware/rate-limit.js';
import { validateBody } from '../../middleware/validate.js';
import { toPublicUser, type UserDocument } from '../../models/user.model.js';
import { clearAuthCookies, REFRESH_COOKIE, setAuthCookies } from './auth.cookies.js';
import * as auth from './auth.service.js';
import { googleRouter } from './google.js';

/** /api/v1/auth — signing up, in and out, and the email-link flows. */
export const authRouter = Router();

authRouter.use('/google', googleRouter);

async function startSession(req: Request, res: Response, user: UserDocument) {
  const tokens = await auth.createSession(user.id as string, describeDevice(req.get('user-agent')));
  setAuthCookies(res, tokens.accessToken, tokens.refreshToken);
}

authRouter.post('/signup', signupLimiter, validateBody(signupSchema), async (req, res) => {
  const user = await auth.signup(req.body);
  await startSession(req, res, user);
  res.status(201).json({ user: toPublicUser(user) });
});

authRouter.post('/login', loginLimiter, validateBody(loginSchema), async (req, res) => {
  const user = await auth.login(req.body);
  await startSession(req, res, user);
  res.json({ user: toPublicUser(user) });
});

authRouter.post('/logout', async (req, res) => {
  const refreshToken = req.cookies?.[REFRESH_COOKIE] as string | undefined;
  if (refreshToken) await auth.endSessionByRefreshToken(refreshToken);
  clearAuthCookies(res);
  res.status(204).end();
});

authRouter.post('/refresh', async (req, res) => {
  const refreshToken = req.cookies?.[REFRESH_COOKIE] as string | undefined;
  if (!refreshToken) throw new AppError(401, 'SESSION_EXPIRED', 'Please sign in again.');
  try {
    const tokens = await auth.refreshSession(refreshToken);
    setAuthCookies(res, tokens.accessToken, tokens.refreshToken);
    res.status(204).end();
  } catch (err) {
    clearAuthCookies(res);
    throw err;
  }
});

/**
 * Who is signed in? Visitors get `{ user: null }` (not an error), so the website can ask
 * on every page load without filling the browser console with failed requests.
 */
authRouter.get('/me', (req, res, next) => {
  if (req.user) return res.json({ user: toPublicUser(req.user) });
  if (req.cookies?.[REFRESH_COOKIE]) return requireAuth(req, res, next); // → TOKEN_EXPIRED
  res.json({ user: null });
});

authRouter.post(
  '/verify-email',
  sensitiveLimiter,
  validateBody(verifyEmailSchema),
  async (req, res) => {
    const user = await auth.verifyEmail(req.body.token);
    res.json({ user: toPublicUser(user) });
  },
);

authRouter.post('/resend-verification', requireAuth, emailLimiter, async (req, res) => {
  const user = req.user!;
  if (user.emailVerifiedAt)
    throw new AppError(400, 'ALREADY_VERIFIED', 'Your email is already confirmed.');
  await auth.sendVerificationEmail(user);
  res.status(204).end();
});

authRouter.post(
  '/forgot-password',
  emailLimiter,
  validateBody(forgotPasswordSchema),
  async (req, res) => {
    await auth.requestPasswordReset(req.body.email);
    res.status(204).end();
  },
);

authRouter.post(
  '/reset-password',
  sensitiveLimiter,
  validateBody(resetPasswordSchema),
  async (req, res) => {
    const user = await auth.resetPassword(req.body.token, req.body.password);
    await startSession(req, res, user);
    res.json({ user: toPublicUser(user) });
  },
);
