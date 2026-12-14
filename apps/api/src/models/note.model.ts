import { model, Schema } from 'mongoose';
import { NOTE_MAX } from '@meridian/shared';

/** A learner's private note on a lesson. (Video timestamps join in Phase 4.) */
const noteSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    courseId: { type: Schema.Types.ObjectId, ref: 'Course', required: true },
    lessonId: { type: Schema.Types.ObjectId, ref: 'Lesson', required: true },
    body: { type: String, required: true, maxlength: NOTE_MAX },
    videoTimeSec: { type: Number, default: null },
  },
  { timestamps: true },
);
noteSchema.index({ userId: 1, lessonId: 1, createdAt: 1 });

export const Note = model('Note', noteSchema);
