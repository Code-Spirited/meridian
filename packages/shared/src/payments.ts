import { z } from 'zod';

/** Payments: prices, orders and refunds. */

/**
 * Meridian sells in Indian rupees (Razorpay's home currency). Amounts are stored in the
 * smallest unit, paise (₹1 = 100 paise), just as dollars would be stored in cents.
 */
export const PLATFORM_CURRENCY = 'INR';
export const PRICE_MIN_CENTS = 100; // ₹1 (Razorpay's minimum)
export const PRICE_MAX_CENTS = 9_999_900; // ₹99,999

/** 0 means free; otherwise between ₹1 and ₹99,999, in paise. */
export const priceCentsSchema = z
  .number()
  .int()
  .refine((v) => v === 0 || (v >= PRICE_MIN_CENTS && v <= PRICE_MAX_CENTS), {
    error: 'Use 0 for free, or a price between ₹1 and ₹99,999.',
  });

export const ORDER_STATUSES = ['pending', 'paid', 'failed', 'refunded'] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export interface OrderInfo {
  id: string;
  course: { id: string; slug: string; title: string };
  amountCents: number;
  currency: string;
  status: OrderStatus;
  createdAt: string;
  paidAt: string | null;
  refundedAt: string | null;
}

export interface AdminOrderInfo extends OrderInfo {
  buyer: { id: string; name: string; email: string };
}

export interface PublicConfig {
  paymentsEnabled: boolean;
  /** 'test' = Razorpay's sandbox: checkout works fully, but no real money is charged. */
  paymentsMode: 'off' | 'test' | 'live';
  /** Whether "Continue with Google" is set up on this server. */
  googleSignIn: boolean;
}

/** What the browser needs to open Razorpay's payment window. Contains no secrets. */
export interface CheckoutStart {
  orderId: string; // ours
  providerOrderId: string; // Razorpay's order id
  keyId: string; // Razorpay's PUBLIC key id
  amountCents: number;
  currency: string;
  courseTitle: string;
  prefill: { name: string; email: string };
}

/** What Razorpay hands back after a successful payment, for the server to verify. */
export const verifyPaymentSchema = z.object({
  orderId: z.string().regex(/^[a-f0-9]{24}$/),
  providerOrderId: z.string().min(5).max(100),
  paymentId: z.string().min(5).max(100),
  signature: z.string().regex(/^[a-f0-9]{64}$/),
});
export type VerifyPaymentInput = z.infer<typeof verifyPaymentSchema>;

export const refundSchema = z.object({
  reason: z.string().trim().max(500, { error: 'Use at most 500 characters.' }).default(''),
});
