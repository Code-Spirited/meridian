import { model, Schema, type HydratedDocument, type InferSchemaType } from 'mongoose';
import { QA_BODY_MAX, QUESTION_TITLE_MAX } from '@meridian/shared';

/**
 * A question asked under a lesson. `answerCount` and `hasInstructorAnswer` are ready-made
 * copies (denormalized) so lists and the instructor's inbox don't count answers every time.
 * `userId` becomes null when the author deletes their account: the discussion stays useful.
 */
const questionSchema = new Schema(
  {
    courseId: { type: Schema.Types.ObjectId, ref: 'Course', required: true },
    lessonId: { type: Schema.Types.ObjectId, ref: 'Lesson', required: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    title: { type: String, required: true, maxlength: QUESTION_TITLE_MAX },
    body: { type: String, default: '', maxlength: QA_BODY_MAX },
    answerCount: { type: Number, default: 0 },
    hasInstructorAnswer: { type: Boolean, default: false },
  },
  { timestamps: true },
);
questionSchema.index({ lessonId: 1, createdAt: -1 });
questionSchema.index({ courseId: 1, hasInstructorAnswer: 1, createdAt: -1 }); // the inbox

export type QuestionDocument = HydratedDocument<InferSchemaType<typeof questionSchema>>;
export const Question = model('Question', questionSchema);
