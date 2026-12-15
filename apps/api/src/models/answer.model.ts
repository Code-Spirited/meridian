import { model, Schema } from 'mongoose';
import { QA_BODY_MAX } from '@meridian/shared';

/** An answer to a lesson question. `isInstructor` is decided by the server, never the browser. */
const answerSchema = new Schema(
  {
    questionId: { type: Schema.Types.ObjectId, ref: 'Question', required: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    body: { type: String, required: true, maxlength: QA_BODY_MAX },
    isInstructor: { type: Boolean, default: false },
  },
  { timestamps: true },
);
answerSchema.index({ questionId: 1, createdAt: 1 });

export const Answer = model('Answer', answerSchema);
