import { model, Schema, type HydratedDocument, type InferSchemaType } from 'mongoose';
import { ROLES, type PublicUser } from '@meridian/shared';

/**
 * A person with a Meridian account (ARCHITECTURE.md §10.3).
 * The password is never stored, only its argon2 hash, and even the hash is excluded
 * from query results unless explicitly requested (`select: false`).
 */
const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    roles: { type: [{ type: String, enum: ROLES }], default: ['learner'] },
    headline: { type: String, default: '', maxlength: 120 },
    bio: { type: String, default: '', maxlength: 1000 },
    avatarUrl: { type: String, default: null },
    emailVerifiedAt: { type: Date, default: null },
    /** Set when the account is linked to a Google account ("Continue with Google"). */
    googleId: { type: String, default: undefined, unique: true, sparse: true },
    status: { type: String, enum: ['active', 'suspended'], default: 'active' },
  },
  { timestamps: true },
);

export type UserFields = InferSchemaType<typeof userSchema>;
export type UserDocument = HydratedDocument<UserFields>;
export const User = model('User', userSchema);

/** The safe, public shape of a user: what the API is allowed to send. */
export function toPublicUser(user: UserDocument): PublicUser {
  return {
    id: user.id as string,
    name: user.name,
    email: user.email,
    roles: user.roles as PublicUser['roles'],
    emailVerified: user.emailVerifiedAt != null,
    headline: user.headline,
    bio: user.bio,
    avatarUrl: user.avatarUrl ?? null,
    createdAt: user.createdAt.toISOString(),
  };
}
