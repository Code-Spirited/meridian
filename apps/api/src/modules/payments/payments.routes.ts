import express, { Router } from 'express';
import { verifyPaymentSchema } from '@meridian/shared';
import { paymentsEnabled, paymentsMode } from '../../config/env.js';
import { googleEnabled } from '../auth/google.js';
import { logger } from '../../lib/logger.js';
import { isValidWebhookSignature } from '../../lib/razorpay.js';
import { requireAuth } from '../../middleware/auth.js';
import { AppError } from '../../middleware/errors.js';
import { sensitiveLimiter } from '../../middleware/rate-limit.js';
import { validateBody } from '../../middleware/validate.js';
import * as payments from './payments.service.js';

/** Buying, confirming a payment, and the purchase history. */
export const paymentsRouter = Router();

/** Tells the website which features are switched on (no secrets, ever). */
paymentsRouter.get('/config', (_req, res) => {
  res.json({ paymentsEnabled, paymentsMode, googleSignIn: googleEnabled });
});

paymentsRouter.post('/courses/:slug/checkout', requireAuth, sensitiveLimiter, async (req, res) => {
  res.status(201).json({
    checkout: await payments.startCheckout(req.user!, String(req.params.slug).toLowerCase()),
  });
});

paymentsRouter.post(
  '/checkout/verify',
  requireAuth,
  validateBody(verifyPaymentSchema),
  async (req, res) => {
    res.json({ order: await payments.verifyPayment(req.user!, req.body) });
  },
);

paymentsRouter.get('/me/orders', requireAuth, async (req, res) => {
  res.json({ orders: await payments.listMyOrders(req.user!) });
});

/**
 * POST /api/v1/webhooks/razorpay: Razorpay calls this, not a browser.
 * It needs the RAW body (exact bytes) to check the signature, so it's mounted before the
 * JSON reader. We answer 200 only after handling the event; on an error Razorpay retries.
 */
export const razorpayWebhookRouter = Router();
razorpayWebhookRouter.post(
  '/',
  express.raw({ type: 'application/json', limit: '1mb' }),
  async (req, res) => {
    const raw = req.body as Buffer;
    if (!isValidWebhookSignature(raw, req.get('x-razorpay-signature'))) {
      throw new AppError(400, 'BAD_SIGNATURE', 'Invalid webhook signature.');
    }
    const event = JSON.parse(raw.toString('utf8')) as Parameters<
      typeof payments.handleWebhookEvent
    >[0];
    req.log?.info({ event: event.event }, 'Razorpay event received');
    try {
      await payments.handleWebhookEvent(event);
    } catch (err) {
      logger.error({ err, event: event.event }, 'Razorpay event handling failed');
      throw err; // 500 → Razorpay will retry
    }
    res.json({ received: true });
  },
);
