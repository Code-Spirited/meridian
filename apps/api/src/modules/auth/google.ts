import { createHash } from 'node:crypto';
import { Router, type CookieOptions } from 'express';
import { CodeChallengeMethod, OAuth2Client } from 'google-auth-library';
import { API_PREFIX } from '@meridian/shared';
import { env, isProduction } from '../../config/env.js';
import { randomToken } from '../../lib/crypto.js';
import { describeDevice } from '../../lib/device.js';
import { logger } from '../../lib/logger.js';
import { hashPassword } from '../../lib/password.js';
import { loginLimiter } from '../../middleware/rate-limit.js';
import { User, type UserDocument } from '../../models/user.model.js';
import { setAuthCookies } from './auth.cookies.js';
import * as auth from './auth.service.js';

/*
 * "Continue with Google", using OAuth 2.0 with OpenID Connect: the standard way to let
 * people sign in with an account they already have.
 *
 * 1. /auth/google sends the browser to Google's own sign-in page.
 * 2. The person signs in THERE (Meridian never sees their Google password).
 * 3. Google sends the browser back to /auth/google/callback with a one-time code.
 * 4. The server swaps the code for an "ID token", a signed note from Google saying who this
 *    is, checks Google's signature, and signs the person in (creating an account if new).
 *
 * Two protections ride along in short-lived cookies:
 * - state: a random value that must come back unchanged, so another site can't start a
 *   sign-in in your browser ("login CSRF");
 * - PKCE verifier: proves the code is swapped by the same server that asked for it.
 */

export const googleEnabled = Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);

const STATE_COOKIE = 'mrd_g_state';
const VERIFIER_COOKIE = 'mrd_g_pkce';
const NEXT_COOKIE = 'mrd_g_next';
const flowCookie: CookieOptions = {
  httpOnly: true,
  secure: isProduction,
  sameSite: 'lax', // sent when Google redirects the browser back (a top-level navigation)
  path: `${API_PREFIX}/auth/google`,
  maxAge: 10 * 60 * 1000,
};

function client() {
  return new OAuth2Client({
    clientId: env.GOOGLE_CLIENT_ID,
    clientSecret: env.GOOGLE_CLIENT_SECRET,
    redirectUri: `${env.APP_ORIGIN}${API_PREFIX}/auth/google/callback`,
  });
}

/** Only same-site paths are allowed as "where to go after signing in". */
function safeNext(value: unknown): string {
  return typeof value === 'string' && /^\/(?!\/)[\w\-./?=&%]*$/.test(value) ? value : '/home';
}

/**
 * Finds or creates the Meridian account for a verified Google identity.
 * - Already linked (same Google id): that account.
 * - Same email as an existing account: link Google to it. Google has confirmed the
 *   person owns this address, which is the same proof our own email link gives.
 * - Otherwise: a new account. It gets a random password nobody knows; the person can set
 *   their own later with "Forgot password".
 */
export async function findOrCreateGoogleUser(profile: {
  sub: string;
  email: string;
  name: string;
}): Promise<UserDocument> {
  const email = profile.email.toLowerCase();
  const linked = await User.findOne({ googleId: profile.sub });
  if (linked) return linked;

  const existing = await User.findOne({ email });
  if (existing) {
    existing.googleId = profile.sub;
    existing.emailVerifiedAt ??= new Date();
    await existing.save();
    return existing;
  }

  return User.create({
    name: profile.name.slice(0, 80) || email.split('@')[0],
    email,
    googleId: profile.sub,
    emailVerifiedAt: new Date(),
    passwordHash: await hashPassword(randomToken()),
  });
}

export const googleRouter = Router();

googleRouter.get('/', loginLimiter, async (req, res) => {
  if (!googleEnabled) return res.redirect('/login?error=google-unavailable');
  const google = client();
  const { codeVerifier, codeChallenge } = await google.generateCodeVerifierAsync();
  const state = createHash('sha256').update(randomToken()).digest('base64url');
  res.cookie(STATE_COOKIE, state, flowCookie);
  res.cookie(VERIFIER_COOKIE, codeVerifier, flowCookie);
  res.cookie(NEXT_COOKIE, safeNext(req.query.next), flowCookie);
  const url = google.generateAuthUrl({
    scope: ['openid', 'email', 'profile'],
    state,
    code_challenge: codeChallenge,
    code_challenge_method: CodeChallengeMethod.S256,
    prompt: 'select_account',
  });
  res.redirect(url);
});

googleRouter.get('/callback', loginLimiter, async (req, res) => {
  const fail = (reason: string) => {
    logger.warn({ reason }, 'Google sign-in failed');
    res.redirect('/login?error=google');
  };
  const cookies = req.cookies as Record<string, string | undefined>;
  const { code, state, error } = req.query as Record<string, string | undefined>;
  const next = safeNext(cookies[NEXT_COOKIE]);
  for (const name of [STATE_COOKIE, VERIFIER_COOKIE, NEXT_COOKIE])
    res.clearCookie(name, { ...flowCookie, maxAge: undefined });

  if (!googleEnabled) return fail('not configured');
  if (error === 'access_denied') return res.redirect('/login'); // they pressed "Cancel"
  if (!code || !state || !cookies[STATE_COOKIE] || state !== cookies[STATE_COOKIE])
    return fail('state mismatch');

  try {
    const google = client();
    const { tokens } = await google.getToken({ code, codeVerifier: cookies[VERIFIER_COOKIE] });
    if (!tokens.id_token) return fail('no id token');
    const ticket = await google.verifyIdToken({
      idToken: tokens.id_token,
      audience: env.GOOGLE_CLIENT_ID!,
    });
    const p = ticket.getPayload();
    if (!p?.sub || !p.email || !p.email_verified) return fail('email not verified');

    const user = await findOrCreateGoogleUser({ sub: p.sub, email: p.email, name: p.name ?? '' });
    if (user.status !== 'active') return res.redirect('/login?error=suspended');
    const session = await auth.createSession(
      user.id as string,
      describeDevice(req.get('user-agent')),
    );
    setAuthCookies(res, session.accessToken, session.refreshToken);
    res.redirect(next);
  } catch (err) {
    logger.error({ err }, 'Google sign-in error');
    fail('exchange failed');
  }
});
