import { Router } from 'express';
import {
  captionUploadSchema,
  createCourseSchema,
  createLessonSchema,
  moveSchema,
  sectionTitleSchema,
  updateCourseSchema,
  updateLessonSchema,
  youtubeInputSchema,
} from '@meridian/shared';
import { z } from 'zod';
import { requireAuth, requireRole } from '../../middleware/auth.js';
import { AppError } from '../../middleware/errors.js';
import { captionUpload, imageUpload, videoUpload } from '../../middleware/upload.js';
import { validateBody } from '../../middleware/validate.js';
import * as studio from './studio.service.js';

/** /api/v1/studio — instructors (and admins). Ownership is checked in the service. */
export const studioRouter = Router();
studioRouter.use(requireAuth, requireRole('instructor', 'admin'));

const id = (value: unknown) => String(value);
function requireFile(file: Express.Multer.File | undefined): Express.Multer.File {
  if (!file) throw new AppError(400, 'NO_FILE', 'Choose a file to upload.');
  return file;
}

// Courses
studioRouter.get('/courses', async (req, res) => {
  res.json({ courses: await studio.listMyCourses(req.user!) });
});
studioRouter.post('/courses', validateBody(createCourseSchema), async (req, res) => {
  res.status(201).json({ course: await studio.createCourse(req.user!, req.body) });
});
studioRouter.get('/courses/:id', async (req, res) => {
  res.json({ course: await studio.getStudioCourse(req.user!, id(req.params.id)) });
});
studioRouter.put('/courses/:id', validateBody(updateCourseSchema), async (req, res) => {
  res.json({ course: await studio.updateCourse(req.user!, id(req.params.id), req.body) });
});
studioRouter.delete('/courses/:id', async (req, res) => {
  await studio.deleteCourse(req.user!, id(req.params.id));
  res.status(204).end();
});
studioRouter.post('/courses/:id/cover', imageUpload, async (req, res) => {
  res.json({
    course: await studio.setCover(req.user!, id(req.params.id), requireFile(req.file).buffer),
  });
});
studioRouter.delete('/courses/:id/cover', async (req, res) => {
  res.json({ course: await studio.removeCover(req.user!, id(req.params.id)) });
});
studioRouter.post('/courses/:id/submit', async (req, res) => {
  res.json({ course: await studio.submitForReview(req.user!, id(req.params.id)) });
});

// Sections
studioRouter.post('/courses/:id/sections', validateBody(sectionTitleSchema), async (req, res) => {
  res
    .status(201)
    .json({ course: await studio.addSection(req.user!, id(req.params.id), req.body.title) });
});
studioRouter.patch(
  '/courses/:id/sections/:sectionId',
  validateBody(sectionTitleSchema),
  async (req, res) => {
    res.json({
      course: await studio.renameSection(
        req.user!,
        id(req.params.id),
        id(req.params.sectionId),
        req.body.title,
      ),
    });
  },
);
studioRouter.delete('/courses/:id/sections/:sectionId', async (req, res) => {
  res.json({
    course: await studio.deleteSection(req.user!, id(req.params.id), id(req.params.sectionId)),
  });
});
studioRouter.post(
  '/courses/:id/sections/:sectionId/move',
  validateBody(moveSchema),
  async (req, res) => {
    res.json({
      course: await studio.moveSection(
        req.user!,
        id(req.params.id),
        id(req.params.sectionId),
        req.body.direction,
      ),
    });
  },
);

// Lessons
studioRouter.post(
  '/courses/:id/sections/:sectionId/lessons',
  validateBody(createLessonSchema),
  async (req, res) => {
    const result = await studio.addLesson(
      req.user!,
      id(req.params.id),
      id(req.params.sectionId),
      req.body.title,
      req.body.type,
    );
    res.status(201).json(result);
  },
);
studioRouter.get('/lessons/:lessonId', async (req, res) => {
  res.json({ lesson: await studio.getStudioLesson(req.user!, id(req.params.lessonId)) });
});
studioRouter.patch('/lessons/:lessonId', validateBody(updateLessonSchema), async (req, res) => {
  res.json({ lesson: await studio.updateLesson(req.user!, id(req.params.lessonId), req.body) });
});
studioRouter.delete('/lessons/:lessonId', async (req, res) => {
  res.json({ course: await studio.deleteLesson(req.user!, id(req.params.lessonId)) });
});
studioRouter.post('/lessons/:lessonId/move', validateBody(moveSchema), async (req, res) => {
  res.json({
    course: await studio.moveLesson(req.user!, id(req.params.lessonId), req.body.direction),
  });
});

// Video and captions
studioRouter.post('/lessons/:lessonId/video', videoUpload, async (req, res) => {
  const file = requireFile(req.file);
  const durationSec = Number((req.body as { durationSec?: string }).durationSec);
  res.json({
    lesson: await studio.uploadVideo(req.user!, id(req.params.lessonId), file.path, durationSec),
  });
});
studioRouter.delete('/lessons/:lessonId/video', async (req, res) => {
  res.json({ lesson: await studio.removeVideo(req.user!, id(req.params.lessonId)) });
});
studioRouter.put(
  '/lessons/:lessonId/youtube',
  validateBody(youtubeInputSchema),
  async (req, res) => {
    res.json({
      lesson: await studio.setYouTubeVideo(req.user!, id(req.params.lessonId), req.body),
    });
  },
);
studioRouter.delete('/lessons/:lessonId/youtube', async (req, res) => {
  res.json({ lesson: await studio.removeYouTubeVideo(req.user!, id(req.params.lessonId)) });
});

studioRouter.post('/lessons/:lessonId/captions', captionUpload, async (req, res) => {
  const file = requireFile(req.file);
  const { language, label } = captionUploadSchema.parse(req.body);
  res.json({
    lesson: await studio.addCaption(
      req.user!,
      id(req.params.lessonId),
      file.buffer,
      language,
      label,
    ),
  });
});
studioRouter.delete('/lessons/:lessonId/captions/:index', async (req, res) => {
  const index = z.coerce.number().int().min(0).parse(req.params.index);
  res.json({ lesson: await studio.removeCaption(req.user!, id(req.params.lessonId), index) });
});
