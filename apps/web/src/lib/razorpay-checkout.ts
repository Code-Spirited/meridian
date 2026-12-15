import type { CheckoutStart } from '@meridian/shared';

/**
 * Razorpay's payment window ("Standard Checkout"). It's a script hosted by Razorpay that
 * opens a secure pop-up on our page. Card, UPI and bank details are typed into Razorpay's
 * window, never into Meridian.
 */
const SCRIPT_URL = 'https://checkout.razorpay.com/v1/checkout.js';

interface RazorpaySuccess {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}

interface RazorpayInstance {
  open(): void;
  on(
    event: 'payment.failed',
    handler: (response: { error: { description?: string } }) => void,
  ): void;
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => RazorpayInstance;
  }
}

let loading: Promise<void> | null = null;

/** Loads Razorpay's script once, the first time someone buys. */
function loadScript(): Promise<void> {
  if (window.Razorpay) return Promise.resolve();
  loading ??= new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = SCRIPT_URL;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      loading = null;
      reject(
        new Error('The payment window could not be loaded. Check your connection and try again.'),
      );
    };
    document.head.appendChild(script);
  });
  return loading;
}

export type PaymentOutcome =
  | { kind: 'paid'; paymentId: string; providerOrderId: string; signature: string }
  | { kind: 'dismissed' };

/** Opens the payment window and resolves when the learner pays or closes it. */
export async function openRazorpayCheckout(
  checkout: CheckoutStart,
  accentColor: string,
): Promise<PaymentOutcome> {
  await loadScript();
  const Razorpay = window.Razorpay;
  if (!Razorpay) throw new Error('The payment window could not be loaded.');

  return new Promise<PaymentOutcome>((resolve) => {
    const instance = new Razorpay({
      key: checkout.keyId, // public key id
      order_id: checkout.providerOrderId,
      amount: checkout.amountCents,
      currency: checkout.currency,
      name: 'Meridian',
      description: checkout.courseTitle,
      prefill: checkout.prefill,
      theme: { color: accentColor },
      handler: (response: RazorpaySuccess) =>
        resolve({
          kind: 'paid',
          paymentId: response.razorpay_payment_id,
          providerOrderId: response.razorpay_order_id,
          signature: response.razorpay_signature,
        }),
      modal: { ondismiss: () => resolve({ kind: 'dismissed' }) },
    });
    // A failed attempt (e.g. a declined card) keeps the window open so the learner can retry.
    instance.on('payment.failed', () => undefined);
    instance.open();
  });
}
