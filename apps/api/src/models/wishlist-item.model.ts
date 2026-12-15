import { model, Schema } from 'mongoose';

/**
 * "This person saved this course for later." A small collection of its own (rather than a
 * list inside the user record) keeps the user record small and remembers WHEN it was saved.
 */
const wishlistItemSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    courseId: { type: Schema.Types.ObjectId, ref: 'Course', required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);
wishlistItemSchema.index({ userId: 1, courseId: 1 }, { unique: true });
wishlistItemSchema.index({ userId: 1, createdAt: -1 });

export const WishlistItem = model('WishlistItem', wishlistItemSchema);
