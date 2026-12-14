import { model, Schema, type HydratedDocument, type InferSchemaType } from 'mongoose';

/**
 * "This learner has access to this course", plus a summary of their progress.
 * One per (user, course): the unique index makes a double click on "Enroll" harmless.
 */
const enrollmentSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    courseId: { type: Schema.Types.ObjectId, ref: 'Course', required: true, index: true },
    source: { type: String, enum: ['free', 'purchase', 'admin'], default: 'free' },
    status: { type: String, enum: ['active', 'refunded'], default: 'active' },
    completedLessonIds: { type: [Schema.Types.ObjectId], default: [] },
    percent: { type: Number, default: 0, min: 0, max: 100 },
    lastLessonId: { type: Schema.Types.ObjectId, default: null },
    lastAccessedAt: { type: Date, default: () => new Date() },
    completedAt: { type: Date, default: null },
  },
  { timestamps: true },
);
enrollmentSchema.index({ userId: 1, courseId: 1 }, { unique: true });
enrollmentSchema.index({ userId: 1, lastAccessedAt: -1 });

export type EnrollmentDocument = HydratedDocument<InferSchemaType<typeof enrollmentSchema>>;
export const Enrollment = model('Enrollment', enrollmentSchema);
