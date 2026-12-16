import { isValidObjectId, trusted, type Types } from 'mongoose';
import type {
  AdminOrderInfo,
  CheckoutStart,
  OrderInfo,
  OrderStatus,
  VerifyPaymentInput,
} from '@meridian/shared';
import { env } from '../../config/env.js';
import { logger } from '../../lib/logger.js';
import {
  capturePayment,
  createProviderOrder,
  fetchPayment,
  isValidPaymentSignature,
  ProviderRequestError,
  refundPayment,
} from '../../lib/razorpay.js';
import { revokeFor } from '../certificates/certificates.service.js';
import { removeReviewFor } from '../community/reviews.service.js';
import { AppError } from '../../middleware/errors.js';
import { Course } from '../../models/course.model.js';
import { Enrollment } from '../../models/enrollment.model.js';
import { Order, type OrderDocument } from '../../models/order.model.js';
import type { UserDocument } from '../../models/user.model.js';

/**
 * Buying courses with Razorpay:
 * 1. start checkout → a "pending" order here and a matching Razorpay order;
 * 2. the browser opens Razorpay's payment window; card/UPI details go to Razorpay only;
 * 3. after paying, the browser forwards Razorpay's SIGNATURE; we verify it with our secret
 *    (and confirm the payment with Razorpay's API) → "paid" → access granted.
 *    Razorpay's signed webhook (when configured) does the same as a safety net, e.g. if the
 *    learner closes the window right after paying.
 * 4. refunds remove access.
 */

function toOrderInfo(order: OrderDocument, course?: { slug: string } | null): OrderInfo {
  return {
    id: order.id as string,
    course: { id: order.courseId.toString(), slug: course?.slug ?? '', title: order.courseTitle },
    amountCents: order.amountCents,
    currency: order.currency,
    status: order.status as OrderStatus,
    createdAt: order.createdAt.toISOString(),
    paidAt: order.paidAt?.toISOString() ?? null,
    refundedAt: order.refundedAt?.toISOString() ?? null,
  };
}

// ─── 1. Starting checkout ────────────────────────────────────────────────────

export async function startCheckout(user: UserDocument, slug: string): Promise<CheckoutStart> {
  const course = await Course.findOne({ slug, status: 'published' });
  if (!course)
    throw new AppError(404, 'COURSE_NOT_FOUND', 'This course doesn’t exist or isn’t available.');
  if (course.priceCents === 0)
    throw new AppError(400, 'COURSE_IS_FREE', 'This course is free: enroll directly.');
  if (await Enrollment.exists({ userId: user._id, courseId: course._id, status: 'active' })) {
    throw new AppError(409, 'ALREADY_ENROLLED', 'You already have this course.');
  }

  // The price is read from OUR database, never from the browser, so it can't be tampered with.
  const order = await Order.create({
    userId: user._id,
    courseId: course._id,
    courseTitle: course.title,
    amountCents: course.priceCents,
    currency: course.currency,
  });
  try {
    const providerOrder = await createProviderOrder({
      amount: course.priceCents,
      currency: course.currency,
      receipt: order.id as string,
    });
    order.providerOrderId = providerOrder.id;
    await order.save();
    return {
      orderId: order.id as string,
      providerOrderId: providerOrder.id,
      keyId: env.RAZORPAY_KEY_ID!, // the PUBLIC key id; the secret never leaves the server
      amountCents: course.priceCents,
      currency: course.currency,
      courseTitle: course.title,
      prefill: { name: user.name, email: user.email },
    };
  } catch (err) {
    order.status = 'failed';
    await order.save();
    throw err;
  }
}

// ─── 2. Confirming a payment ─────────────────────────────────────────────────

/** Grants access for a paid order. Safe to run any number of times for the same payment. */
async function fulfillOrder(
  providerOrderId: string,
  paymentId: string,
): Promise<OrderDocument | null> {
  // Atomic "pending → paid": whether the browser or the webhook arrives first (or twice),
  // only one call can win.
  const order = await Order.findOneAndUpdate(
    { providerOrderId, status: 'pending' },
    { status: 'paid', paidAt: new Date(), providerPaymentId: paymentId },
    { new: true },
  );
  if (!order) return null; // already fulfilled, refunded, or not ours
  if (!order.userId) return order; // the buyer deleted their account in the meantime

  const result = await Enrollment.findOneAndUpdate(
    { userId: order.userId, courseId: order.courseId },
    {
      $set: { status: 'active', source: 'purchase' },
      $setOnInsert: { userId: order.userId, courseId: order.courseId },
    },
    { upsert: true, new: true, includeResultMetadata: true },
  );
  if (!result.lastErrorObject?.updatedExisting) {
    await Course.updateOne({ _id: order.courseId }, { $inc: { 'stats.enrollmentCount': 1 } });
  }
  logger.info({ orderId: order.id }, 'Order paid and course unlocked');
  return order;
}

/**
 * Called by the browser right after Razorpay's window reports success. Three checks:
 * the order is this learner's; the signature is genuine (only Razorpay can make it with our
 * secret); and Razorpay's API confirms the payment is real, for the right amount.
 */
export async function verifyPayment(
  user: UserDocument,
  input: VerifyPaymentInput,
): Promise<OrderInfo> {
  const order = await Order.findOne({
    _id: input.orderId,
    userId: user._id,
    providerOrderId: input.providerOrderId,
  });
  if (!order) throw new AppError(404, 'ORDER_NOT_FOUND', 'We couldn’t find this payment.');

  if (order.status === 'pending') {
    if (!isValidPaymentSignature(input.providerOrderId, input.paymentId, input.signature)) {
      logger.warn({ orderId: order.id }, 'Invalid payment signature');
      throw new AppError(400, 'INVALID_PAYMENT', 'This payment couldn’t be verified.');
    }
    let payment = await fetchPayment(input.paymentId);
    if (payment.order_id !== input.providerOrderId || payment.amount !== order.amountCents) {
      throw new AppError(400, 'INVALID_PAYMENT', 'This payment doesn’t match the order.');
    }
    // If the account is set to capture manually, take the reserved money now.
    if (payment.status === 'authorized')
      payment = await capturePayment(payment.id, order.amountCents, order.currency);
    if (payment.status !== 'captured') {
      throw new AppError(
        400,
        'PAYMENT_NOT_COMPLETE',
        'The payment hasn’t completed. You haven’t been charged.',
      );
    }
    await fulfillOrder(input.providerOrderId, input.paymentId);
  }
  const fresh = (await Order.findById(order._id))!;
  const course = await Course.findById(fresh.courseId, { slug: 1 }).lean();
  return toOrderInfo(fresh, course);
}

// ─── Webhooks (safety net) ───────────────────────────────────────────────────

interface RazorpayEvent {
  event: string;
  payload: {
    payment?: { entity: { id: string; order_id: string; status: string } };
    refund?: { entity: { payment_id: string } };
  };
}

async function revokeForRefund(order: OrderDocument, reason: string): Promise<void> {
  order.status = 'refunded';
  order.refundedAt ??= new Date();
  if (reason) order.refundReason = reason;
  await order.save();
  if (order.userId) {
    await Enrollment.updateOne(
      { userId: order.userId, courseId: order.courseId, source: 'purchase' },
      { status: 'refunded' },
    );
    // A review must be backed by a kept enrollment, so it goes with the refund.
    await removeReviewFor(order.userId, order.courseId);
    await revokeFor(order.userId, order.courseId, 'Refunded');
  }
}

export async function handleWebhookEvent(event: RazorpayEvent): Promise<void> {
  switch (event.event) {
    case 'payment.captured':
    case 'order.paid': {
      const payment = event.payload.payment?.entity;
      if (payment?.status === 'captured') await fulfillOrder(payment.order_id, payment.id);
      break;
    }
    case 'payment.failed': {
      const payment = event.payload.payment?.entity;
      if (payment)
        await Order.updateOne(
          { providerOrderId: payment.order_id, status: 'pending' },
          { status: 'failed' },
        );
      break;
    }
    case 'refund.processed': {
      // Refunds made directly in Razorpay's dashboard also remove access.
      const paymentId = event.payload.refund?.entity.payment_id;
      const order = paymentId
        ? await Order.findOne({ providerPaymentId: paymentId, status: 'paid' })
        : null;
      if (order) await revokeForRefund(order, 'Refunded in Razorpay');
      break;
    }
    default:
      break; // other events are acknowledged and ignored
  }
}

// ─── Reading orders ──────────────────────────────────────────────────────────

export async function listMyOrders(user: UserDocument): Promise<OrderInfo[]> {
  // Abandoned checkouts are noise for the learner; show real purchases and refunds.
  const orders = await Order.find({
    userId: user._id,
    status: trusted({ $in: ['paid', 'refunded'] }),
  }).sort({
    createdAt: -1,
  });
  return withSlugs(orders);
}

async function withSlugs(orders: OrderDocument[]): Promise<OrderInfo[]> {
  const ids = [...new Set(orders.map((o) => o.courseId.toString()))];
  const courses = await Course.find({ _id: trusted({ $in: ids }) }, { slug: 1 }).lean();
  const slugById = new Map(courses.map((c) => [c._id.toString(), c]));
  return orders.map((o) => toOrderInfo(o, slugById.get(o.courseId.toString())));
}

// ─── 3. Admin: orders and refunds ────────────────────────────────────────────

export async function listOrdersForAdmin(): Promise<AdminOrderInfo[]> {
  const orders = await Order.find({ status: trusted({ $in: ['paid', 'refunded'] }) })
    .sort({ createdAt: -1 })
    .limit(200)
    .populate<{ userId: { _id: Types.ObjectId; name: string; email: string } | null }>(
      'userId',
      'name email',
    );
  const infos = await withSlugs(orders as unknown as OrderDocument[]);
  return orders.map((o, i) => ({
    ...infos[i]!,
    buyer: o.userId
      ? { id: o.userId._id.toString(), name: o.userId.name, email: o.userId.email }
      : { id: '', name: 'Deleted account', email: '' },
  }));
}

export async function refundOrder(orderId: string, reason: string): Promise<void> {
  const order = isValidObjectId(orderId) ? await Order.findById(orderId) : null;
  if (!order) throw new AppError(404, 'ORDER_NOT_FOUND', 'This order doesn’t exist.');
  if (order.status !== 'paid' || !order.providerPaymentId) {
    throw new AppError(400, 'NOT_REFUNDABLE', 'Only paid orders can be refunded.');
  }
  try {
    await refundPayment(order.providerPaymentId);
  } catch (err) {
    if (err instanceof ProviderRequestError) {
      // Admin-only page, so Razorpay's own reason is shown to help fix it.
      throw new AppError(
        502,
        'REFUND_REFUSED',
        `Razorpay refused this refund (“${err.description}”). Nothing was changed. If refunds are disabled for your account, they usually need the Razorpay account activation (KYC) or Razorpay support.`,
      );
    }
    throw err;
  }
  await revokeForRefund(order, reason);
}

/** When an account is deleted, its orders stay (financial records) but lose the personal link. */
export async function anonymizeOrders(userId: string): Promise<void> {
  await Order.updateMany({ userId }, { userId: null });
}
