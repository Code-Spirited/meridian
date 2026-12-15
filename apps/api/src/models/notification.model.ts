import { model, Schema } from 'mongoose';
import { NOTIFICATION_TYPES } from '@meridian/shared';

/**
 * An in-app message such as "Your question was answered". Old ones are deleted automatically
 * after 90 days by MongoDB itself (a "TTL index": TTL means time to live).
 */
const notificationSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    type: { type: String, enum: NOTIFICATION_TYPES, required: true },
    title: { type: String, required: true, maxlength: 200 },
    body: { type: String, default: '', maxlength: 300 },
    link: { type: String, required: true },
    readAt: { type: Date, default: null },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);
notificationSchema.index({ userId: 1, createdAt: -1 });
notificationSchema.index({ createdAt: 1 }, { expireAfterSeconds: 90 * 24 * 60 * 60 });

export const Notification = model('Notification', notificationSchema);
