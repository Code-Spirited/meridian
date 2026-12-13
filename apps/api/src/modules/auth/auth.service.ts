import type { Types } from 'mongoose';
import type { LoginInput, SignupInput } from '@meridian/shared';
import { randomToken, sha256 } from '../../lib/crypto.js';
import { signAccessToken } from '../../lib/jwt.js';
import { sendMail } from '../../lib/mailer.js';
import { getDummyHash, hashPassword, verifyPassword } from '../../lib/password.js';
import { AppError } from '../../middleware/errors.js';
import { Session } from '../../models/session.model.js';
import { Token, type TokenType } from '../../models/token.model.js';
import { User, type UserDocument } from '../../models/user.model.js';
import { REFRESH_TOKEN_TTL_MS } from './auth.cookies.js';
import { resetPasswordMail, verifyEmailMail } from './auth.emails.js';

/**
 * The business rules of accounts. Routes call these functions; these functions never
 * touch the HTTP request or response, which keeps them easy to test and reuse.
 */

export interface IssuedTokens {
  accessToken: string;
  refreshToken: string;
  sessionId: string;
}

const REUSE_GRACE_MS = 30_000;
const VERIFY_TTL_MS = 24 * 60 * 60 * 1000;
const RESET_TTL_MS = 60 * 60 * 1000;

// ─── Sessions ────────────────────────────────────────────────────────────────

export async function createSession(userId: string, device: string): Promise<IssuedTokens> {
  const refreshToken = randomToken();
  const session = await Session.create({
    userId,
    tokenHash: sha256(refreshToken),
    device,
    expiresAt: new Date(Date.now() + REFRESH_TOKEN_TTL_MS),
  });
  const accessToken = await signAccessToken({ sub: userId, sid: session.id as string });
  return { accessToken, refreshToken, sessionId: session.id as string };
}

/**
 * Exchanges a refresh token for a new pair of tokens ("rotation").
 * - Current token → rotate: the old one stops working.
 * - The token that was JUST replaced (within 30 s) → a harmless race between two tabs;
 *   rotate again.
 * - An older replaced token → probably stolen: sign that device out completely.
 */
export async function refreshSession(refreshToken: string): Promise<IssuedTokens> {
  const presentedHash = sha256(refreshToken);
  const newToken = randomToken();
  const now = new Date();
  const update = {
    tokenHash: sha256(newToken),
    previousTokenHash: presentedHash,
    rotatedAt: now,
    lastUsedAt: now,
    expiresAt: new Date(now.getTime() + REFRESH_TOKEN_TTL_MS),
  };

  // Atomic "find and replace": if two requests arrive together, only one can match.
  let session = await Session.findOneAndUpdate({ tokenHash: presentedHash }, update, { new: true });

  if (!session) {
    const previous = await Session.findOne({ previousTokenHash: presentedHash });
    if (
      previous &&
      previous.rotatedAt &&
      now.getTime() - previous.rotatedAt.getTime() < REUSE_GRACE_MS
    ) {
      session = await Session.findOneAndUpdate({ _id: previous._id }, update, { new: true });
    } else if (previous) {
      await previous.deleteOne();
    }
  }
  if (!session)
    throw new AppError(401, 'SESSION_EXPIRED', 'Your session has ended. Please sign in again.');

  const user = await User.findById(session.userId);
  if (!user || user.status !== 'active') {
    await session.deleteOne();
    throw new AppError(401, 'SESSION_EXPIRED', 'Your session has ended. Please sign in again.');
  }

  const accessToken = await signAccessToken({ sub: user.id as string, sid: session.id as string });
  return { accessToken, refreshToken: newToken, sessionId: session.id as string };
}

export async function endSessionByRefreshToken(refreshToken: string): Promise<void> {
  await Session.deleteOne({ tokenHash: sha256(refreshToken) });
}

// ─── Sign-up and sign-in ─────────────────────────────────────────────────────

export async function signup(input: SignupInput): Promise<UserDocument> {
  const exists = await User.exists({ email: input.email });
  if (exists) {
    throw new AppError(
      409,
      'EMAIL_TAKEN',
      'An account with this email already exists. Try signing in.',
    );
  }
  try {
    const user = await User.create({
      name: input.name,
      email: input.email,
      passwordHash: await hashPassword(input.password),
    });
    await sendVerificationEmail(user);
    return user;
  } catch (err) {
    // Two sign-ups with the same email at the same moment: the unique index catches the second.
    if (isDuplicateKeyError(err)) {
      throw new AppError(
        409,
        'EMAIL_TAKEN',
        'An account with this email already exists. Try signing in.',
      );
    }
    throw err;
  }
}

export async function login(input: LoginInput): Promise<UserDocument> {
  const user = await User.findOne({ email: input.email }).select('+passwordHash');
  const valid = await verifyPassword(user?.passwordHash ?? (await getDummyHash()), input.password);
  // One message for both "no such email" and "wrong password", so nobody can discover
  // which email addresses have accounts.
  if (!user || !valid) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect.');
  }
  if (user.status !== 'active') {
    throw new AppError(
      403,
      'ACCOUNT_SUSPENDED',
      'This account is suspended. Please contact support.',
    );
  }
  return user;
}

// ─── Email verification and password reset ──────────────────────────────────

async function createOneTimeToken(userId: Types.ObjectId | string, type: TokenType, ttlMs: number) {
  await Token.deleteMany({ userId, type }); // only the newest link works
  const token = randomToken();
  await Token.create({
    userId,
    type,
    tokenHash: sha256(token),
    expiresAt: new Date(Date.now() + ttlMs),
  });
  return token;
}

async function consumeOneTimeToken(token: string, type: TokenType) {
  const record = await Token.findOneAndDelete({ tokenHash: sha256(token), type });
  if (!record || record.expiresAt.getTime() < Date.now()) return null;
  return record;
}

export async function sendVerificationEmail(user: UserDocument): Promise<void> {
  const token = await createOneTimeToken(user._id, 'verify-email', VERIFY_TTL_MS);
  await sendMail(verifyEmailMail(user.email, user.name, token));
}

export async function verifyEmail(token: string): Promise<UserDocument> {
  const record = await consumeOneTimeToken(token, 'verify-email');
  const user = record ? await User.findById(record.userId) : null;
  if (!user) {
    throw new AppError(400, 'INVALID_TOKEN', 'This confirmation link is invalid or has expired.');
  }
  user.emailVerifiedAt ??= new Date();
  await user.save();
  return user;
}

/** Always succeeds from the outside, so it can't be used to discover registered emails. */
export async function requestPasswordReset(email: string): Promise<void> {
  const user = await User.findOne({ email, status: 'active' });
  if (!user) return;
  const token = await createOneTimeToken(user._id, 'reset-password', RESET_TTL_MS);
  await sendMail(resetPasswordMail(user.email, user.name, token));
}

export async function resetPassword(token: string, password: string): Promise<UserDocument> {
  const record = await consumeOneTimeToken(token, 'reset-password');
  const user = record ? await User.findById(record.userId) : null;
  if (!user || user.status !== 'active') {
    throw new AppError(
      400,
      'INVALID_TOKEN',
      'This reset link is invalid or has expired. Please request a new one.',
    );
  }
  user.passwordHash = await hashPassword(password);
  // Opening the link proves they own the inbox, so the email counts as verified.
  user.emailVerifiedAt ??= new Date();
  await user.save();
  // A reset often follows a suspected break-in: sign out every device.
  await Session.deleteMany({ userId: user._id });
  return user;
}

function isDuplicateKeyError(err: unknown): boolean {
  return (
    typeof err === 'object' &&
    err !== null &&
    'code' in err &&
    (err as { code: unknown }).code === 11000
  );
}
