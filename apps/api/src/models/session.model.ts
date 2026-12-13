import { model, Schema, type HydratedDocument, type InferSchemaType } from 'mongoose';

/**
 * One signed-in device. The refresh token itself is never stored, only its SHA-256 hash,
 * so a database leak would not let anyone sign in as our users.
 *
 * Rotation: every time the refresh token is used, it is replaced by a new one.
 * The previous hash is kept briefly to recognize harmless races (two tabs refreshing at
 * once) and to detect theft (an old token used again later).
 */
const sessionSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    tokenHash: { type: String, required: true, unique: true },
    previousTokenHash: { type: String, default: null, index: true },
    rotatedAt: { type: Date, default: null },
    device: { type: String, default: 'Unknown device' },
    lastUsedAt: { type: Date, default: () => new Date() },
    // TTL index: MongoDB deletes the session automatically once this date passes.
    expiresAt: { type: Date, required: true, index: { expires: 0 } },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

export type SessionDocument = HydratedDocument<InferSchemaType<typeof sessionSchema>>;
export const Session = model('Session', sessionSchema);
