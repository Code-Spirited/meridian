import { model, Schema } from 'mongoose';

/** Where a learner stopped in a video, so it can resume at that exact second. */
const lessonProgressSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    courseId: { type: Schema.Types.ObjectId, ref: 'Course', required: true },
    lessonId: { type: Schema.Types.ObjectId, ref: 'Lesson', required: true },
    positionSec: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true },
);
lessonProgressSchema.index({ userId: 1, lessonId: 1 }, { unique: true });

export const LessonProgress = model('LessonProgress', lessonProgressSchema);
