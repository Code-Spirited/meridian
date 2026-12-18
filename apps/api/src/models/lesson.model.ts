import { model, Schema, type InferSchemaType } from 'mongoose';
import { LESSON_TYPES, YOUTUBE_LICENSES } from '@meridian/shared';

/**
 * One lesson: a video, an article (Markdown text) or a quiz.
 * Quiz answers (`correctOptionIds`) are hidden from normal queries (`select: false`)
 * and are checked only on the server, so they can never be read from the browser.
 */
const optionSchema = new Schema({ text: { type: String, required: true } });

const questionSchema = new Schema({
  prompt: { type: String, required: true },
  kind: { type: String, enum: ['single', 'multiple'], default: 'single' },
  options: { type: [optionSchema], required: true },
  correctOptionIds: { type: [Schema.Types.ObjectId], required: true, select: false },
  explanation: { type: String, default: '' },
});

const lessonSchema = new Schema(
  {
    courseId: { type: Schema.Types.ObjectId, ref: 'Course', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    type: { type: String, enum: LESSON_TYPES, required: true },
    isPreview: { type: Boolean, default: false },
    durationSec: { type: Number, default: 0, min: 0 },
    video: {
      fileKey: { type: String, default: null },
      captions: [{ language: String, label: String, fileKey: String }],
      transcript: { type: String, default: '' },
      // A YouTube video instead of an uploaded file (see @meridian/shared youtube.ts).
      youtube: {
        type: new Schema(
          {
            videoId: { type: String, required: true },
            title: { type: String, required: true },
            channel: { type: String, required: true },
            channelUrl: { type: String, required: true },
            license: { type: String, enum: YOUTUBE_LICENSES, required: true },
          },
          { _id: false },
        ),
        default: null,
      },
    },
    article: { body: { type: String, default: '' } }, // Markdown
    quiz: {
      passPercent: { type: Number, default: 70, min: 0, max: 100 },
      questions: { type: [questionSchema], default: [] },
    },
    resources: [{ name: String, fileKey: String, sizeBytes: Number }],
  },
  { timestamps: true },
);

export type LessonFields = InferSchemaType<typeof lessonSchema>;
export const Lesson = model('Lesson', lessonSchema);
