import { model, Schema } from 'mongoose';

/**
 * One row per learner per calendar day on which they learned something.
 * "day" is the date in the LEARNER's time zone ("2026-12-13"), so a lesson finished at
 * 11 pm in Mumbai counts for that evening, not for the next day in London.
 * Streaks and "time learned" are calculated from these rows.
 */
const learningDaySchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  day: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
  minutes: { type: Number, default: 0 },
  lessonsCompleted: { type: Number, default: 0 },
});
learningDaySchema.index({ userId: 1, day: -1 }, { unique: true });

export const LearningDay = model('LearningDay', learningDaySchema);
