import { Router } from 'express';
import { noteSchema, quizSubmissionSchema, videoPositionSchema } from '@meridian/shared';
import { z } from 'zod';
import { readTimeZone } from '../../lib/time-zone.js';
import { optionalAuth, requireAuth } from '../../middleware/auth.js';
import { validateBody } from '../../middleware/validate.js';
import * as learning from './learning.service.js';

/**
 * Learning endpoints. Visitors may open free-preview lessons; everything that saves
 * progress requires sign-in and enrollment (checked in the service).
 */
export const learningRouter = Router();
learningRouter.use(readTimeZone);

const slugOf = (value: unknown) => String(value).toLowerCase();

learningRouter.post('/courses/:slug/enroll', requireAuth, async (req, res) => {
  const enrollment = await learning.enroll(req.user!.id as string, slugOf(req.params.slug));
  res.status(201).json({ enrollment });
});

learningRouter.get('/learn/:slug', optionalAuth, async (req, res) => {
  res.json(await learning.getPlayerOutline(slugOf(req.params.slug), req.user));
});

learningRouter.get('/learn/:slug/lessons/:lessonId', optionalAuth, async (req, res) => {
  res.json(
    await learning.getLesson(slugOf(req.params.slug), String(req.params.lessonId), req.user),
  );
});

learningRouter.post('/learn/:slug/lessons/:lessonId/visit', requireAuth, async (req, res) => {
  await learning.markVisited(
    req.user!.id as string,
    slugOf(req.params.slug),
    String(req.params.lessonId),
  );
  res.status(204).end();
});

learningRouter.post('/learn/:slug/lessons/:lessonId/complete', requireAuth, async (req, res) => {
  res.json(
    await learning.completeLesson(
      req.user!.id as string,
      res.locals.timeZone,
      slugOf(req.params.slug),
      String(req.params.lessonId),
    ),
  );
});

learningRouter.post(
  '/learn/:slug/lessons/:lessonId/quiz-attempts',
  optionalAuth,
  validateBody(quizSubmissionSchema),
  async (req, res) => {
    res.json(
      await learning.submitQuiz(
        req.user,
        res.locals.timeZone,
        slugOf(req.params.slug),
        String(req.params.lessonId),
        req.body,
      ),
    );
  },
);

learningRouter.get('/learn/:slug/lessons/:lessonId/notes', requireAuth, async (req, res) => {
  res.json({
    notes: await learning.listNotes(
      req.user!.id as string,
      slugOf(req.params.slug),
      String(req.params.lessonId),
    ),
  });
});

learningRouter.post(
  '/learn/:slug/lessons/:lessonId/notes',
  requireAuth,
  validateBody(noteSchema),
  async (req, res) => {
    const note = await learning.addNote(
      req.user!.id as string,
      slugOf(req.params.slug),
      String(req.params.lessonId),
      req.body.body,
    );
    res.status(201).json({ note });
  },
);

learningRouter.patch('/notes/:id', requireAuth, validateBody(noteSchema), async (req, res) => {
  res.json({
    note: await learning.updateNote(req.user!.id as string, String(req.params.id), req.body.body),
  });
});

learningRouter.delete('/notes/:id', requireAuth, async (req, res) => {
  await learning.deleteNote(req.user!.id as string, String(req.params.id));
  res.status(204).end();
});

learningRouter.get('/me/courses', requireAuth, async (req, res) => {
  res.json({ courses: await learning.listMyCourses(req.user!.id as string) });
});

learningRouter.get('/me/learning-stats', requireAuth, async (req, res) => {
  res.json({ stats: await learning.getLearningStats(req.user!.id as string, res.locals.timeZone) });
});

/**
 * The video itself. `sendFile` supports "range requests": the browser asks for one piece at a
 * time ("bytes 5,000,000–6,000,000"), so learners can jump anywhere without downloading the
 * whole file. Every piece passes the same access check as the lesson.
 */
learningRouter.get('/learn/:slug/lessons/:lessonId/video', optionalAuth, async (req, res, next) => {
  const path = await learning.getVideoPath(
    slugOf(req.params.slug),
    String(req.params.lessonId),
    req.user,
  );
  res.setHeader('Cache-Control', 'private, max-age=3600');
  res.sendFile(path, (err) => {
    if (err && !res.headersSent) next(err);
  });
});

learningRouter.get(
  '/learn/:slug/lessons/:lessonId/captions/:index',
  optionalAuth,
  async (req, res, next) => {
    const index = z.coerce.number().int().min(0).parse(req.params.index);
    const path = await learning.getCaptionPath(
      slugOf(req.params.slug),
      String(req.params.lessonId),
      index,
      req.user,
    );
    res.setHeader('Cache-Control', 'private, max-age=3600');
    res.type('text/vtt');
    res.sendFile(path, (err) => {
      if (err && !res.headersSent) next(err);
    });
  },
);

learningRouter.put(
  '/learn/:slug/lessons/:lessonId/position',
  requireAuth,
  validateBody(videoPositionSchema),
  async (req, res) => {
    await learning.saveVideoPosition(
      req.user!.id as string,
      slugOf(req.params.slug),
      String(req.params.lessonId),
      req.body.positionSec,
    );
    res.status(204).end();
  },
);
