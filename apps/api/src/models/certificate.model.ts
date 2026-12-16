import { model, Schema, type HydratedDocument, type InferSchemaType } from 'mongoose';

/**
 * A certificate of completion. The names are COPIES taken when it was issued: if the course is
 * renamed later, the certificate still shows what was true when it was earned.
 * One per (learner, course). The public `code` is what people share and check.
 */
const certificateSchema = new Schema(
  {
    code: { type: String, required: true, unique: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    courseId: { type: Schema.Types.ObjectId, ref: 'Course', required: true },
    learnerName: { type: String, required: true },
    courseTitle: { type: String, required: true },
    courseSlug: { type: String, required: true },
    instructorName: { type: String, required: true },
    issuedAt: { type: Date, required: true },
    revokedAt: { type: Date, default: null },
    revokedReason: { type: String, default: '' },
  },
  { timestamps: true },
);
certificateSchema.index({ userId: 1, courseId: 1 }, { unique: true });
certificateSchema.index({ courseId: 1 });

export type CertificateDocument = HydratedDocument<InferSchemaType<typeof certificateSchema>>;
export const Certificate = model('Certificate', certificateSchema);
