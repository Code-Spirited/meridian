import { createHmac, timingSafeEqual } from 'node:crypto';
import { env, paymentsEnabled } from '../config/env.js';
import { logger } from './logger.js';
import { AppError } from '../middleware/errors.js';

/**
 * The ONE place that talks to Razorpay (an "adapter"). The rest of the code asks for
 * "an order", "a payment's status" or "a refund", never for Razorpay details, so tests can
 * replace these functions, and the provider could change again without touching the rest.
 *
 * Razorpay's REST API is called directly with `fetch` (no extra library): HTTPS requests
 * signed in with the key id and key secret ("Basic authentication").
 */
const API = 'https://api.razorpay.com/v1';

function requireEnabled() {
  if (!paymentsEnabled) {
    throw new AppError(
      503,
      'PAYMENTS_DISABLED',
      'Purchasing isn’t switched on yet. Please try again later.',
    );
  }
}

/** Razorpay said no; `description` is Razorpay's own explanation (safe to show to admins). */
export class ProviderRequestError extends AppError {
  constructor(public readonly description: string) {
    super(
      502,
      'PAYMENT_PROVIDER_ERROR',
      'The payment service refused the request. Please try again.',
    );
  }
}

async function call<T>(method: 'GET' | 'POST', path: string, body?: unknown): Promise<T> {
  requireEnabled();
  const auth = Buffer.from(`${env.RAZORPAY_KEY_ID}:${env.RAZORPAY_KEY_SECRET}`).toString('base64');
  let response: Response;
  try {
    response = await fetch(`${API}${path}`, {
      method,
      headers: { Authorization: `Basic ${auth}`, 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(15_000),
    });
  } catch (err) {
    logger.error({ err, path }, 'Razorpay could not be reached');
    throw new AppError(
      502,
      'PAYMENT_PROVIDER_UNAVAILABLE',
      'The payment service is not responding. Please try again.',
    );
  }
  const data = (await response.json().catch(() => ({}))) as T & {
    error?: { description?: string };
  };
  if (!response.ok) {
    logger.error({ status: response.status, path, error: data.error }, 'Razorpay request failed');
    throw new ProviderRequestError(data.error?.description ?? 'unknown reason');
  }
  return data;
}

export interface ProviderOrder {
  id: string;
}

/** A Razorpay order: "this amount, for this purchase". The payment window is opened for it. */
export function createProviderOrder(input: { amount: number; currency: string; receipt: string }) {
  return call<ProviderOrder>('POST', '/orders', {
    amount: input.amount, // in paise
    currency: input.currency,
    receipt: input.receipt, // our order id, to find it in Razorpay's dashboard
    notes: { meridianOrderId: input.receipt },
  });
}

export interface ProviderPayment {
  id: string;
  order_id: string;
  status: 'created' | 'authorized' | 'captured' | 'refunded' | 'failed';
  amount: number;
  currency: string;
}

export function fetchPayment(paymentId: string) {
  return call<ProviderPayment>('GET', `/payments/${encodeURIComponent(paymentId)}`);
}

/** "Authorized" means the money is reserved; "captured" means it's actually taken. */
export function capturePayment(paymentId: string, amount: number, currency: string) {
  return call<ProviderPayment>('POST', `/payments/${encodeURIComponent(paymentId)}/capture`, {
    amount,
    currency,
  });
}

export async function refundPayment(paymentId: string): Promise<void> {
  await call('POST', `/payments/${encodeURIComponent(paymentId)}/refund`, {});
}

/** Compares two signatures in constant time, so timing can't reveal how much matched. */
function sameSignature(expected: string, received: string): boolean {
  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(received, 'utf8');
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * The payment signature the browser receives after paying. Razorpay computes it with OUR
 * key secret over "order_id|payment_id", so only Razorpay (and we) can produce it: the
 * browser can pass it along, but can't forge it.
 */
export function isValidPaymentSignature(
  providerOrderId: string,
  paymentId: string,
  signature: string,
): boolean {
  requireEnabled();
  const expected = createHmac('sha256', env.RAZORPAY_KEY_SECRET!)
    .update(`${providerOrderId}|${paymentId}`)
    .digest('hex');
  return sameSignature(expected, signature);
}

/** Webhook messages are signed with a DIFFERENT secret, over the exact raw body. */
export function isValidWebhookSignature(rawBody: Buffer, signature: string | undefined): boolean {
  if (!env.RAZORPAY_WEBHOOK_SECRET || !signature) return false;
  const expected = createHmac('sha256', env.RAZORPAY_WEBHOOK_SECRET).update(rawBody).digest('hex');
  return sameSignature(expected, signature);
}
