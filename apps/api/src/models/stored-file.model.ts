import { model, Schema } from 'mongoose';

/**
 * A record of every file Meridian keeps in storage, with its size. Adding these up tells us
 * how much storage is used without asking the storage service (whose requests are limited
 * per day on the free plan). It powers the storage budget in lib/storage.ts.
 */
const storedFileSchema = new Schema(
  {
    area: { type: String, enum: ['public', 'private'], required: true },
    key: { type: String, required: true },
    bytes: { type: Number, required: true, min: 0 },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);
storedFileSchema.index({ area: 1, key: 1 }, { unique: true });

export const StoredFile = model('StoredFile', storedFileSchema);
