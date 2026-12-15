import { Router } from 'express';
import {
  answerInputSchema,
  questionInputSchema,
  reviewInputSchema,
  reviewReplySchema,
} from '@meridian/shared';
import { z } from 'zod';
import { optionalAuth, requireAuth, requireRole } from '../../middleware/auth.js';
import { postingLimiter } from '../../middleware/rate-limit.js';
import { validateBody } from '../../middleware/validate.js';
import * as notifications from './notifications.service.js';
import * as questions from './questions.service.js';
import * as reviews from './reviews.service.js';
import * as wishlist from './wishlist.service.js';

/** Community endpoints: reviews, wishlist, lesson Q&A and notifications. */
export const communityRouter = Router();

const slugOf = (value: unknown) => String(value).toLowerCase();
const pageSchema = z.coerce.number().int().min(1).max(500).catch(1);

// ─── Reviews ─────────────────────────────────────────────────────────────────

communityRouter.get('/courses/:slug/reviews', optionalAuth, async (req, res) => {
  res.json(
    await reviews.listReviews(slugOf(req.params.slug), pageSchema.parse(req.query.page), req.user),
  );
});

communityRouter.get('/courses/:slug/reviews/mine', requireAuth, async (req, res) => {
  res.json(await reviews.getMyReview(slugOf(req.params.slug), req.user!));
});

communityRouter.put(
  '/courses/:slug/reviews/mine',
  requireAuth,
  postingLimiter,
  validateBody(reviewInputSchema),
  async (req, res) => {
    res.json({ review: await reviews.saveMyReview(slugOf(req.params.slug), req.user!, req.body) });
  },
);

communityRouter.delete('/courses/:slug/reviews/mine', requireAuth, async (req, res) => {
  await reviews.deleteMyReview(slugOf(req.params.slug), req.user!);
  res.status(204).end();
});

communityRouter.put(
  '/reviews/:id/reply',
  requireAuth,
  postingLimiter,
  validateBody(reviewReplySchema),
  async (req, res) => {
    res.json({
      review: await reviews.replyToReview(String(req.params.id), req.user!, req.body.body),
    });
  },
);

communityRouter.delete('/reviews/:id/reply', requireAuth, async (req, res) => {
  res.json({ review: await reviews.replyToReview(String(req.params.id), req.user!, null) });
});

// ─── Wishlist ────────────────────────────────────────────────────────────────

communityRouter.get('/me/wishlist', requireAuth, async (req, res) => {
  res.json(await wishlist.getWishlist(req.user!.id as string));
});

communityRouter.put('/me/wishlist/:courseId', requireAuth, async (req, res) => {
  await wishlist.addToWishlist(req.user!.id as string, String(req.params.courseId));
  res.status(204).end();
});

communityRouter.delete('/me/wishlist/:courseId', requireAuth, async (req, res) => {
  await wishlist.removeFromWishlist(req.user!.id as string, String(req.params.courseId));
  res.status(204).end();
});

// ─── Lesson Q&A ──────────────────────────────────────────────────────────────

communityRouter.get('/learn/:slug/lessons/:lessonId/questions', requireAuth, async (req, res) => {
  res.json({
    questions: await questions.listQuestions(
      slugOf(req.params.slug),
      String(req.params.lessonId),
      req.user!,
    ),
  });
});

communityRouter.post(
  '/learn/:slug/lessons/:lessonId/questions',
  requireAuth,
  postingLimiter,
  validateBody(questionInputSchema),
  async (req, res) => {
    const question = await questions.askQuestion(
      slugOf(req.params.slug),
      String(req.params.lessonId),
      req.user!,
      req.body,
    );
    res.status(201).json({ question });
  },
);

communityRouter.get('/questions/:id', requireAuth, async (req, res) => {
  res.json({ question: await questions.getQuestion(String(req.params.id), req.user!) });
});

communityRouter.post(
  '/questions/:id/answers',
  requireAuth,
  postingLimiter,
  validateBody(answerInputSchema),
  async (req, res) => {
    const question = await questions.answerQuestion(
      String(req.params.id),
      req.user!,
      req.body.body,
    );
    res.status(201).json({ question });
  },
);

communityRouter.delete('/questions/:id', requireAuth, async (req, res) => {
  await questions.deleteQuestion(String(req.params.id), req.user!);
  res.status(204).end();
});

communityRouter.delete('/answers/:id', requireAuth, async (req, res) => {
  await questions.deleteAnswer(String(req.params.id), req.user!);
  res.status(204).end();
});

communityRouter.get(
  '/studio/questions',
  requireAuth,
  requireRole('instructor', 'admin'),
  async (req, res) => {
    const filter = req.query.filter === 'all' ? 'all' : 'unanswered';
    res.json({ questions: await questions.listStudioQuestions(req.user!, filter) });
  },
);

// ─── Notifications ───────────────────────────────────────────────────────────

communityRouter.get('/me/notifications', requireAuth, async (req, res) => {
  // Never cached: the bell must show what's true right now.
  res.setHeader('Cache-Control', 'no-store');
  res.json(await notifications.listNotifications(req.user!.id as string));
});

communityRouter.post('/me/notifications/read-all', requireAuth, async (req, res) => {
  await notifications.markAllRead(req.user!.id as string);
  res.status(204).end();
});

communityRouter.post('/me/notifications/:id/read', requireAuth, async (req, res) => {
  await notifications.markRead(req.user!.id as string, String(req.params.id));
  res.status(204).end();
});
