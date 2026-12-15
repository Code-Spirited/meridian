import { model, Schema } from 'mongoose';

/**
 * How many tutor questions a person asked on one day (UTC, "2026-12-15"). Protects the free AI
 * quota. Old days are deleted automatically after a week (TTL index).
 */
const tutorUsageSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    day: { type: String, required: true },
    count: { type: Number, default: 0 },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);
tutorUsageSchema.index({ userId: 1, day: 1 }, { unique: true });
tutorUsageSchema.index({ createdAt: 1 }, { expireAfterSeconds: 7 * 24 * 60 * 60 });

export const TutorUsage = model('TutorUsage', tutorUsageSchema);
