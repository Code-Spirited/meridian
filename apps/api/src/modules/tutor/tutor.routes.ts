import { Router } from 'express';
import { tutorRequestSchema, type TutorStreamEvent } from '@meridian/shared';
import { logger } from '../../lib/logger.js';
import { requireAuth } from '../../middleware/auth.js';
import { tutorLimiter } from '../../middleware/rate-limit.js';
import { validateBody } from '../../middleware/validate.js';
import * as tutor from './tutor.service.js';

/** The AI tutor. Answers are STREAMED: written to the response piece by piece as they arrive. */
export const tutorRouter = Router();

const slugOf = (value: unknown) => String(value).toLowerCase();

tutorRouter.get('/learn/:slug/lessons/:lessonId/tutor', requireAuth, async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.json({
    status: await tutor.getStatus(slugOf(req.params.slug), String(req.params.lessonId), req.user!),
  });
});

tutorRouter.post(
  '/learn/:slug/lessons/:lessonId/tutor',
  requireAuth,
  tutorLimiter,
  validateBody(tutorRequestSchema),
  async (req, res) => {
    // If the learner presses Stop or leaves, the connection closes: stop the AI too.
    const controller = new AbortController();
    res.on('close', () => {
      if (!res.writableEnded) controller.abort();
    });

    // Errors up to here (no access, daily limit, AI unavailable) become normal JSON errors.
    const { stream, remaining } = await tutor.startAnswer(
      slugOf(req.params.slug),
      String(req.params.lessonId),
      req.user!,
      req.body,
      controller.signal,
    );

    res.status(200);
    res.setHeader('Content-Type', 'application/x-ndjson; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Accel-Buffering', 'no'); // tells proxies such as nginx not to hold it back
    res.flushHeaders();
    const send = (event: TutorStreamEvent) => res.write(`${JSON.stringify(event)}\n`);

    send({ type: 'start', remaining });
    try {
      for await (const text of stream.chunks) send({ type: 'delta', text });
      send({ type: 'done' });
    } catch (err) {
      if (!controller.signal.aborted) {
        logger.warn({ reason: (err as Error).message }, 'Tutor answer cut off');
        send({ type: 'error', message: 'The answer was cut off. Please ask again.' });
      }
    }
    res.end();
  },
);
