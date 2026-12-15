import { model, Schema, type HydratedDocument, type InferSchemaType } from 'mongoose';
import { COURSE_LEVELS, COURSE_STATUSES, PLATFORM_CURRENCY } from '@meridian/shared';

/**
 * A course (ARCHITECTURE.md §10.3).
 * Sections live INSIDE the course (small, always shown with it); lessons live in their own
 * collection (they can be large, and are loaded only when opened).
 * `stats` holds ready-made numbers for the catalog cards ("denormalized", §10.4).
 */
const sectionSchema = new Schema({
  title: { type: String, required: true, trim: true, maxlength: 120 },
  lessonIds: [{ type: Schema.Types.ObjectId, ref: 'Lesson' }],
});

const courseSchema = new Schema(
  {
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    subtitle: { type: String, default: '', maxlength: 200 },
    description: { type: String, default: '' }, // Markdown
    instructorId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    categoryId: { type: Schema.Types.ObjectId, ref: 'Category', required: true },
    tags: { type: [String], default: [] },
    level: { type: String, enum: COURSE_LEVELS, default: 'beginner' },
    language: { type: String, default: 'en' },
    coverImageUrl: { type: String, default: null },
    priceCents: { type: Number, default: 0, min: 0 },
    currency: { type: String, default: PLATFORM_CURRENCY },
    outcomes: { type: [String], default: [] },
    requirements: { type: [String], default: [] },
    audience: { type: [String], default: [] },
    status: { type: String, enum: COURSE_STATUSES, default: 'draft' },
    reviewNote: { type: String, default: '' },
    submittedAt: { type: Date, default: null },
    publishedAt: { type: Date, default: null },
    sections: { type: [sectionSchema], default: [] },
    stats: {
      lessonCount: { type: Number, default: 0 },
      totalDurationSec: { type: Number, default: 0 },
      enrollmentCount: { type: Number, default: 0 },
      ratingAvg: { type: Number, default: null },
      ratingCount: { type: Number, default: 0 },
    },
  },
  { timestamps: true },
);

// Search: words in the title count most, then subtitle and tags, then the description.
courseSchema.index(
  { title: 'text', subtitle: 'text', tags: 'text', description: 'text' },
  { weights: { title: 10, subtitle: 5, tags: 5, description: 1 }, name: 'course_text_search' },
);
// One index per common way the catalog lists courses.
courseSchema.index({ status: 1, publishedAt: -1 });
courseSchema.index({ status: 1, categoryId: 1, publishedAt: -1 });
courseSchema.index({ status: 1, 'stats.enrollmentCount': -1 });
courseSchema.index({ status: 1, priceCents: 1 });
courseSchema.index({ status: 1, 'stats.ratingAvg': -1, 'stats.ratingCount': -1 });
courseSchema.index({ status: 1, submittedAt: 1 }); // the admin review queue

export type CourseFields = InferSchemaType<typeof courseSchema>;
export type CourseDocument = HydratedDocument<CourseFields>;
export const Course = model('Course', courseSchema);
