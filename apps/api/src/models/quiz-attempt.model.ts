import { model, Schema } from 'mongoose';

/** Every submitted quiz, so learners (and later instructors) can see progress over time. */
const quizAttemptSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    courseId: { type: Schema.Types.ObjectId, ref: 'Course', required: true },
    lessonId: { type: Schema.Types.ObjectId, ref: 'Lesson', required: true },
    answers: [{ questionId: Schema.Types.ObjectId, optionIds: [Schema.Types.ObjectId] }],
    correctCount: { type: Number, required: true },
    total: { type: Number, required: true },
    scorePercent: { type: Number, required: true },
    passed: { type: Boolean, required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);
quizAttemptSchema.index({ userId: 1, lessonId: 1, scorePercent: -1 });

export const QuizAttempt = model('QuizAttempt', quizAttemptSchema);
