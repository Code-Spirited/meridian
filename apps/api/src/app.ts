import { randomUUID } from 'node:crypto';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import cookieParser from 'cookie-parser';
import express from 'express';
import helmet from 'helmet';
import { pinoHttp } from 'pino-http';
import { API_PREFIX } from '@meridian/shared';
import { env, isProduction } from './config/env.js';
import { logger } from './lib/logger.js';
import { authenticate } from './middleware/auth.js';
import { errorHandler, notFound } from './middleware/errors.js';
import { requireSameOrigin } from './middleware/origin.js';
import { authRouter } from './modules/auth/auth.routes.js';
import { catalogRouter } from './modules/catalog/catalog.routes.js';
import { communityRouter } from './modules/community/community.routes.js';
import { tutorRouter } from './modules/tutor/tutor.routes.js';
import { certificatesRouter } from './modules/certificates/certificates.routes.js';
import { analyticsRouter } from './modules/analytics/analytics.routes.js';
import { healthRouter } from './modules/health/health.routes.js';
import { learningRouter } from './modules/learning/learning.routes.js';
import { adminRouter } from './modules/admin/admin.routes.js';
import { paymentsRouter, razorpayWebhookRouter } from './modules/payments/payments.routes.js';
import { studioRouter } from './modules/studio/studio.routes.js';
import { publicFiles, PUBLIC_URL_PREFIX } from './lib/storage.js';
import { meRouter } from './modules/users/users.routes.js';
import { seoRouter } from './modules/seo/seo.routes.js';

/**
 * Builds the Express application: the chain of "middleware" every request passes through,
 * then the routes, then the error handlers. Building it in a function (instead of starting
 * the server here) lets tests create the app without opening a network port.
 */
export function createApp() {
  const app = express();

  // Behind a hosting platform's proxy, trust its information about the real visitor IP.
  app.set('trust proxy', 1);

  // 1. Security headers (and hides the "X-Powered-By: Express" header).
  //    Content-Security-Policy lists where the page may load code, frames and data from.
  //    Everything is our own site, except Razorpay's payment window (*.razorpay.com).
  app.use(
    helmet({
      // Payment windows (Razorpay's bank and 3-D Secure pages) open as pop-ups and must keep
      // their link to the page that opened them. The stricter default ("same-origin") cuts
      // that link, so the pop-up stays blank and the payment fails.
      crossOriginOpenerPolicy: { policy: 'same-origin-allow-popups' },
      contentSecurityPolicy: {
        directives: {
          'default-src': ["'self'"],
          'script-src': ["'self'", 'https://*.razorpay.com'],
          // Razorpay's payment window, and YouTube's privacy-enhanced player for video lessons.
          'frame-src': ["'self'", 'https://*.razorpay.com', 'https://www.youtube-nocookie.com'],
          'connect-src': ["'self'", 'https://*.razorpay.com'],
          'img-src': ["'self'", 'data:', 'blob:', 'https://*.razorpay.com'],
          // Videos in the cloud play from signed links to the storage service itself.
          'media-src': [
            "'self'",
            'blob:',
            ...(env.S3_ENDPOINT ? [new URL(env.S3_ENDPOINT).origin] : []),
          ],
          'style-src': ["'self'", "'unsafe-inline'"], // React's style={…} attributes
          'font-src': ["'self'", 'data:'],
          'object-src': ["'none'"],
          'base-uri': ["'self'"],
          'form-action': ["'self'", 'https://*.razorpay.com'],
          'frame-ancestors': ["'self'"],
        },
      },
    }),
  );

  // Public files (course covers, profile photos): from the local folder or the cloud bucket.
  app.use(PUBLIC_URL_PREFIX, publicFiles());

  // 2. Request logging, with an ID per request so one request can be traced in the logs.
  app.use(
    pinoHttp({
      logger,
      genReqId: (req, res) => {
        const id = (req.headers['x-request-id'] as string | undefined) ?? randomUUID();
        res.setHeader('X-Request-Id', id);
        return id;
      },
      autoLogging: { ignore: (req) => req.url === `${API_PREFIX}/health` },
    }),
  );

  // Payment webhooks need the raw, unparsed body to verify the signature: before the JSON reader.
  app.use(`${API_PREFIX}/webhooks/razorpay`, razorpayWebhookRouter);

  // 3. Read JSON request bodies, with a size limit so nobody can send huge payloads.
  app.use(express.json({ limit: '100kb' }));

  // 4. Read cookies; block cross-site requests that change data (CSRF protection).
  app.use(cookieParser());
  app.use(requireSameOrigin);

  // 5. Find out who is signed in (sets req.user when the login cookie is valid).
  app.use(authenticate);

  // 6. Routes. Each area of the product gets its own router.
  app.use(`${API_PREFIX}/health`, healthRouter);
  app.use(`${API_PREFIX}/auth`, authRouter);
  app.use(API_PREFIX, paymentsRouter);
  app.use(API_PREFIX, learningRouter); // before meRouter: it also serves /me/courses
  app.use(API_PREFIX, analyticsRouter); // before the studio and admin routers
  app.use(API_PREFIX, certificatesRouter);
  app.use(API_PREFIX, tutorRouter);
  app.use(API_PREFIX, communityRouter); // also before meRouter: /me/wishlist, /me/notifications
  app.use(`${API_PREFIX}/me`, meRouter);
  app.use(API_PREFIX, catalogRouter);
  app.use(`${API_PREFIX}/studio`, studioRouter);
  app.use(`${API_PREFIX}/admin`, adminRouter);
  app.use(seoRouter); // /robots.txt and /sitemap.xml, at the site's root

  // 7. In production, this same server also sends the website (one service to host).
  //    Built files have a fingerprint in their name, so browsers may keep them for a year;
  //    index.html is never cached, so a new release reaches everyone immediately.
  const webDist = fileURLToPath(new URL('../../web/dist', import.meta.url));
  if (isProduction && existsSync(webDist)) {
    app.use(
      '/assets',
      express.static(join(webDist, 'assets'), { immutable: true, maxAge: '365d', index: false }),
    );
    app.use(express.static(webDist, { index: false, maxAge: '1h' }));
    // Every other page address (/courses/…, /learn/…) gets the app, which shows the right page.
    app.get(/^(?!\/api\/|\/media\/).*/, (_req, res) => {
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(join(webDist, 'index.html'));
    });
  }

  // 8. Nothing matched → 404. Any error → one standard error shape.
  app.use(notFound);
  app.use(errorHandler);

  return app;
}
