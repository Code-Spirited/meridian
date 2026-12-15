import { model, Schema, type HydratedDocument, type InferSchemaType } from 'mongoose';
import { ORDER_STATUSES } from '@meridian/shared';

/**
 * A purchase attempt. Created as "pending" when checkout starts. Only a payment proven by
 * Razorpay (its signature, checked on our server, or its signed webhook) can mark it "paid".
 * The unique provider order id makes fulfilment idempotent: one payment can never grant
 * access twice. Orders are kept even if an account is deleted (they're financial records);
 * the link to the buyer is then removed ("anonymized").
 */
const orderSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    courseId: { type: Schema.Types.ObjectId, ref: 'Course', required: true },
    courseTitle: { type: String, required: true },
    amountCents: { type: Number, required: true, min: 0 },
    currency: { type: String, required: true },
    status: { type: String, enum: ORDER_STATUSES, default: 'pending' },
    provider: { type: String, default: 'razorpay' },
    /** The payment provider's order id (Razorpay "order_…"). */
    providerOrderId: { type: String, default: null },
    /** The provider's payment id (Razorpay "pay_…"), known once paid. */
    providerPaymentId: { type: String, default: null },
    paidAt: { type: Date, default: null },
    refundedAt: { type: Date, default: null },
    refundReason: { type: String, default: '' },
  },
  { timestamps: true },
);
// Unique, but only for orders that have a session id (sparse-like partial index).
orderSchema.index(
  { providerOrderId: 1 },
  { unique: true, partialFilterExpression: { providerOrderId: { $type: 'string' } } },
);
orderSchema.index({ status: 1, createdAt: -1 });

export type OrderDocument = HydratedDocument<InferSchemaType<typeof orderSchema>>;
export const Order = model('Order', orderSchema);
