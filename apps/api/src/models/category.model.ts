import { model, Schema, type InferSchemaType } from 'mongoose';
import { CATEGORY_COLORS } from '@meridian/shared';

/** A subject area such as "Web Development". Admins manage them (Phase 4). */
const categorySchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 60 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    description: { type: String, default: '', maxlength: 300 },
    color: { type: String, enum: CATEGORY_COLORS, default: 'slate' },
    /** Name of a Lucide icon, e.g. "code" (drawn by the website). */
    icon: { type: String, default: 'shapes' },
    order: { type: Number, default: 0 },
  },
  { timestamps: true },
);

export type CategoryFields = InferSchemaType<typeof categorySchema>;
export const Category = model('Category', categorySchema);
