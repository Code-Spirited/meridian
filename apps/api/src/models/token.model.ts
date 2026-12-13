import { model, Schema } from 'mongoose';

/**
 * One-time links sent by email ("verify your email", "reset your password").
 * Like sessions, only a hash is stored, and MongoDB deletes expired tokens automatically.
 */
export const TOKEN_TYPES = ['verify-email', 'reset-password'] as const;
export type TokenType = (typeof TOKEN_TYPES)[number];

const tokenSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: { type: String, enum: TOKEN_TYPES, required: true },
    tokenHash: { type: String, required: true, unique: true },
    expiresAt: { type: Date, required: true, index: { expires: 0 } },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

export const Token = model('Token', tokenSchema);
