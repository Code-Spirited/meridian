import { model, Schema, type HydratedDocument, type InferSchemaType } from 'mongoose';
import { REVIEW_BODY_MAX } from '@meridian/shared';

/**
 * A learner's rating (1–5 stars) and optional words about a course, with an optional public
 * reply from the instructor. One per (user, course): writing again updates the same review.
 */
const reviewSchema = new Schema(
  {
    courseId: { type: Schema.Types.ObjectId, ref: 'Course', required: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    body: { type: String, default: '', maxlength: REVIEW_BODY_MAX },
    instructorReply: {
      type: new Schema(
        {
          body: { type: String, required: true, maxlength: REVIEW_BODY_MAX },
          repliedAt: { type: Date, required: true },
        },
        { _id: false },
      ),
      default: null,
    },
  },
  { timestamps: true },
);
reviewSchema.index({ userId: 1, courseId: 1 }, { unique: true });
reviewSchema.index({ courseId: 1, createdAt: -1 }); // a course's reviews, newest first

export type ReviewDocument = HydratedDocument<InferSchemaType<typeof reviewSchema>>;
export const Review = model('Review', reviewSchema);
