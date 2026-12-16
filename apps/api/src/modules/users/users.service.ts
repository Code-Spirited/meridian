import { isValidObjectId, trusted } from 'mongoose';
import type { ChangePasswordInput, SessionInfo, UpdateProfileInput } from '@meridian/shared';
import { processImage } from '../../lib/file-checks.js';
import { hashPassword, verifyPassword } from '../../lib/password.js';
import { deleteFile, keyFromPublicUrl, newKey, publicUrl, saveBuffer } from '../../lib/storage.js';
import { anonymizeQaByUser } from '../community/questions.service.js';
import { deleteReviewsByUser } from '../community/reviews.service.js';
import { Notification } from '../../models/notification.model.js';
import { WishlistItem } from '../../models/wishlist-item.model.js';
import { deleteCertificatesByUser } from '../certificates/certificates.service.js';
import { deleteTutorUsage } from '../tutor/tutor.service.js';
import { AppError } from '../../middleware/errors.js';
import { Session } from '../../models/session.model.js';
import { Token } from '../../models/token.model.js';
import { User, type UserDocument } from '../../models/user.model.js';
import { deleteLearningData } from '../learning/learning.service.js';
import { anonymizeOrders } from '../payments/payments.service.js';

/** Business rules for "my account": profile, password, devices, deleting the account. */

/**
 * "All sessions of this user except the current one".
 * `trusted()` marks the `$ne` ("not equal") operator as written by us: the database
 * connection blocks operators by default, because they could come from an attacker (§5.5).
 */
function otherSessionsFilter(userId: string, currentSessionId?: string) {
  return currentSessionId ? { userId, _id: trusted({ $ne: currentSessionId }) } : { userId };
}

export async function updateProfile(user: UserDocument, input: UpdateProfileInput) {
  user.set({ name: input.name, headline: input.headline ?? '', bio: input.bio ?? '' });
  await user.save();
  return user;
}

async function assertPassword(userId: string, password: string, message: string) {
  const withHash = await User.findById(userId).select('+passwordHash');
  if (!withHash || !(await verifyPassword(withHash.passwordHash, password))) {
    throw new AppError(400, 'WRONG_PASSWORD', message, [{ path: 'currentPassword', message }]);
  }
  return withHash;
}

/** Changing the password signs out every OTHER device (keeps the current one signed in). */
export async function changePassword(
  userId: string,
  currentSessionId: string | undefined,
  input: ChangePasswordInput,
) {
  const user = await assertPassword(
    userId,
    input.currentPassword,
    'Your current password is incorrect.',
  );
  user.passwordHash = await hashPassword(input.newPassword);
  await user.save();
  await Session.deleteMany(otherSessionsFilter(userId, currentSessionId));
}

export async function listSessions(
  userId: string,
  currentSessionId?: string,
): Promise<SessionInfo[]> {
  const sessions = await Session.find({ userId }).sort({ lastUsedAt: -1 });
  return sessions.map((s) => ({
    id: s.id as string,
    device: s.device,
    createdAt: (s.get('createdAt') as Date).toISOString(),
    lastUsedAt: s.lastUsedAt.toISOString(),
    current: s.id === currentSessionId,
  }));
}

export async function endSession(userId: string, sessionId: string) {
  if (!isValidObjectId(sessionId))
    throw new AppError(404, 'NOT_FOUND', 'That session no longer exists.');
  // The userId condition makes sure people can only end their OWN sessions.
  const result = await Session.deleteOne({ _id: sessionId, userId });
  if (result.deletedCount === 0)
    throw new AppError(404, 'NOT_FOUND', 'That session no longer exists.');
}

export async function endOtherSessions(userId: string, currentSessionId?: string) {
  await Session.deleteMany(otherSessionsFilter(userId, currentSessionId));
}

/**
 * Deletes the account and everything that belongs only to it.
 * Learning data (enrollments, quiz attempts, notes, activity) goes too. Records that must be kept
 * for legal reasons, such as payment records, will be anonymized instead of deleted.
 */
export async function deleteAccount(userId: string, password: string) {
  const user = await assertPassword(userId, password, 'Your password is incorrect.');
  await deleteFile('public', keyFromPublicUrl(user.avatarUrl));
  await Promise.all([
    Session.deleteMany({ userId }),
    Token.deleteMany({ userId }),
    deleteLearningData(userId),
    anonymizeOrders(userId),
    deleteReviewsByUser(userId),
    anonymizeQaByUser(userId),
    WishlistItem.deleteMany({ userId }),
    Notification.deleteMany({ userId }),
    deleteTutorUsage(userId),
    deleteCertificatesByUser(userId),
  ]);
  await User.deleteOne({ _id: userId });
}

/** Teaching requires a confirmed email, so learners can trust who is behind a course. */
export async function becomeInstructor(user: UserDocument) {
  if (!user.emailVerifiedAt) {
    throw new AppError(
      400,
      'EMAIL_NOT_VERIFIED',
      'Confirm your email address before you start teaching.',
    );
  }
  if (!user.roles.includes('instructor')) {
    user.roles.push('instructor');
    await user.save();
  }
  return user;
}

/** Profile photo: re-encoded to a 256×256 WebP (smaller, and stripped of hidden photo data). */
export async function setAvatar(user: UserDocument, image: Buffer) {
  const webp = await processImage(image, { width: 256, height: 256 });
  const key = newKey(`avatars/${user.id as string}`, 'webp');
  await saveBuffer('public', key, webp);
  await deleteFile('public', keyFromPublicUrl(user.avatarUrl));
  user.avatarUrl = publicUrl(key);
  await user.save();
  return user;
}

export async function removeAvatar(user: UserDocument) {
  await deleteFile('public', keyFromPublicUrl(user.avatarUrl));
  user.avatarUrl = null;
  await user.save();
  return user;
}
