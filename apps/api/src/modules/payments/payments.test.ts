import { createHmac } from 'node:crypto';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type * as RazorpayAdapter from '../../lib/razorpay.js';

// Switch payments on for this test file, before the app reads its settings.
const secrets = vi.hoisted(() => {
  const keySecret = 'test_key_secret_for_tests';
  const webhookSecret = 'test_webhook_secret_for_tests';
  process.env.RAZORPAY_KEY_ID = 'rzp_test_fakekeyid';
  process.env.RAZORPAY_KEY_SECRET = keySecret;
  process.env.RAZORPAY_WEBHOOK_SECRET = webhookSecret;
  return { keySecret, webhookSecret };
});

// Stand-ins for the calls that would reach Razorpay's servers. Signature checks stay real.
const razorpay = vi.hoisted(() => ({
  createProviderOrder: vi.fn(),
  fetchPayment: vi.fn(),
  capturePayment: vi.fn(),
  refundPayment: vi.fn(),
}));
vi.mock('../../lib/razorpay.js', async (importOriginal) => ({
  ...(await importOriginal<typeof RazorpayAdapter>()),
  ...razorpay,
}));

const { createApp } = await import('../../app.js');
const { Course } = await import('../../models/course.model.js');
const { Enrollment } = await import('../../models/enrollment.model.js');
const { Order } = await import('../../models/order.model.js');
const { User } = await import('../../models/user.model.js');
const { seedStarterContent } = await import('../../seed/seed.js');
const { useTestDatabase } = await import('../../test/database.js');

useTestDatabase();
const app = createApp();
const SLUG = 'how-the-web-works';
const PRICE = 290_000; // ₹2,900 in paise
const password = 'correct horse battery';

beforeEach(async () => {
  await seedStarterContent();
  await Course.updateOne({ slug: SLUG }, { priceCents: PRICE });
  for (const fn of Object.values(razorpay)) fn.mockReset();
  let n = 0;
  razorpay.createProviderOrder.mockImplementation(async () => ({ id: `order_test_${(n += 1)}` }));
  razorpay.fetchPayment.mockImplementation(async (id: string) => ({
    id,
    order_id: 'order_test_1',
    status: 'captured',
    amount: PRICE,
    currency: 'INR',
  }));
});

async function account(email: string, roles = ['learner']) {
  const agent = request.agent(app);
  await agent
    .post('/api/v1/auth/signup')
    .send({ name: email.split('@')[0], email, password })
    .expect(201);
  await User.updateOne({ email }, { roles });
  return agent;
}

/** Signs like Razorpay does: HMAC-SHA256 of "order_id|payment_id" with the key secret. */
const paymentSignature = (orderId: string, paymentId: string, secret = secrets.keySecret) =>
  createHmac('sha256', secret).update(`${orderId}|${paymentId}`).digest('hex');

function sendWebhook(
  event: string,
  payload: Record<string, unknown>,
  secret = secrets.webhookSecret,
) {
  const body = JSON.stringify({ event, payload });
  return request(app)
    .post('/api/v1/webhooks/razorpay')
    .set('Content-Type', 'application/json')
    .set('X-Razorpay-Signature', createHmac('sha256', secret).update(body).digest('hex'))
    .send(body);
}

async function startCheckout(agent: request.Agent) {
  const res = await agent.post(`/api/v1/courses/${SLUG}/checkout`).expect(201);
  return res.body.checkout as {
    orderId: string;
    providerOrderId: string;
    keyId: string;
    amountCents: number;
  };
}

async function pay(agent: request.Agent, status = 200) {
  const checkout = await startCheckout(agent);
  const paymentId = 'pay_test_1';
  return agent
    .post('/api/v1/checkout/verify')
    .send({
      orderId: checkout.orderId,
      providerOrderId: checkout.providerOrderId,
      paymentId,
      signature: paymentSignature(checkout.providerOrderId, paymentId),
    })
    .expect(status);
}

describe('starting a checkout', () => {
  it('reports that payments are switched on, in test mode (the key starts with rzp_test_)', async () => {
    expect((await request(app).get('/api/v1/config').expect(200)).body).toEqual({
      paymentsEnabled: true,
      paymentsMode: 'test',
      googleSignIn: false,
    });
  });

  it('creates a pending order with the price from our database, and shares only the public key', async () => {
    const ana = await account('ana@example.com');
    const checkout = await startCheckout(ana);
    expect(checkout).toMatchObject({
      providerOrderId: 'order_test_1',
      keyId: 'rzp_test_fakekeyid',
      amountCents: PRICE,
    });
    expect(JSON.stringify(checkout)).not.toContain(secrets.keySecret);
    expect(razorpay.createProviderOrder).toHaveBeenCalledWith(
      expect.objectContaining({ amount: PRICE, currency: 'INR' }),
    );
    expect((await Order.findOne())!.status).toBe('pending');
    await ana.post(`/api/v1/courses/${SLUG}/enroll`).expect(402); // paying is required
  });

  it('refuses free courses, visitors and people who already own the course', async () => {
    await request(app).post(`/api/v1/courses/${SLUG}/checkout`).expect(401);
    const ana = await account('ana@example.com');
    await ana.post('/api/v1/courses/study-smarter/checkout').expect(400);
    await pay(ana, 200);
    const again = await ana.post(`/api/v1/courses/${SLUG}/checkout`).expect(409);
    expect(again.body.error.code).toBe('ALREADY_ENROLLED');
  });
});

describe('confirming a payment', () => {
  it('unlocks the course after a genuine payment, exactly once', async () => {
    const ana = await account('ana@example.com');
    const res = await pay(ana);
    expect(res.body.order.status).toBe('paid');

    // The same confirmation again, and Razorpay's webhook as well: still one enrollment.
    const order = (await Order.findOne())!;
    await ana
      .post('/api/v1/checkout/verify')
      .send({
        orderId: order.id,
        providerOrderId: 'order_test_1',
        paymentId: 'pay_test_1',
        signature: paymentSignature('order_test_1', 'pay_test_1'),
      })
      .expect(200);
    await sendWebhook('payment.captured', {
      payment: { entity: { id: 'pay_test_1', order_id: 'order_test_1', status: 'captured' } },
    }).expect(200);

    expect(await Enrollment.countDocuments({ source: 'purchase', status: 'active' })).toBe(1);
    expect((await Course.findOne({ slug: SLUG }))!.stats!.enrollmentCount).toBe(1);
    expect((await ana.get('/api/v1/me/orders').expect(200)).body.orders).toHaveLength(1);
  });

  it('rejects a forged signature', async () => {
    const ana = await account('ana@example.com');
    const checkout = await startCheckout(ana);
    const res = await ana
      .post('/api/v1/checkout/verify')
      .send({
        orderId: checkout.orderId,
        providerOrderId: checkout.providerOrderId,
        paymentId: 'pay_x',
        signature: paymentSignature(checkout.providerOrderId, 'pay_x', 'attacker_guess'),
      })
      .expect(400);
    expect(res.body.error.code).toBe('INVALID_PAYMENT');
    expect((await Order.findOne())!.status).toBe('pending');
    expect(await Enrollment.countDocuments()).toBe(0);
  });

  it('rejects a payment for a different amount', async () => {
    razorpay.fetchPayment.mockResolvedValueOnce({
      id: 'pay_test_1',
      order_id: 'order_test_1',
      status: 'captured',
      amount: 100,
      currency: 'INR',
    });
    const ana = await account('ana@example.com');
    await pay(ana, 400);
    expect(await Enrollment.countDocuments()).toBe(0);
  });

  it('captures payments that are only reserved ("authorized")', async () => {
    razorpay.fetchPayment.mockResolvedValueOnce({
      id: 'pay_test_1',
      order_id: 'order_test_1',
      status: 'authorized',
      amount: PRICE,
      currency: 'INR',
    });
    razorpay.capturePayment.mockResolvedValueOnce({
      id: 'pay_test_1',
      order_id: 'order_test_1',
      status: 'captured',
      amount: PRICE,
      currency: 'INR',
    });
    const ana = await account('ana@example.com');
    await pay(ana, 200);
    expect(razorpay.capturePayment).toHaveBeenCalledWith('pay_test_1', PRICE, 'INR');
  });

  it('only lets the buyer confirm their own order', async () => {
    const ana = await account('ana@example.com');
    const checkout = await startCheckout(ana);
    const bob = await account('bob@example.com');
    await bob
      .post('/api/v1/checkout/verify')
      .send({
        orderId: checkout.orderId,
        providerOrderId: checkout.providerOrderId,
        paymentId: 'pay_test_1',
        signature: paymentSignature(checkout.providerOrderId, 'pay_test_1'),
      })
      .expect(404);
  });
});

describe('webhooks (safety net)', () => {
  it('unlocks the course even if the learner closed the window after paying', async () => {
    const ana = await account('ana@example.com');
    await startCheckout(ana);
    await sendWebhook('payment.captured', {
      payment: { entity: { id: 'pay_test_9', order_id: 'order_test_1', status: 'captured' } },
    }).expect(200);
    expect((await Order.findOne())!.status).toBe('paid');
    expect(await Enrollment.countDocuments({ status: 'active' })).toBe(1);
  });

  it('rejects webhooks with a forged signature', async () => {
    const ana = await account('ana@example.com');
    await startCheckout(ana);
    await sendWebhook(
      'payment.captured',
      { payment: { entity: { id: 'pay_x', order_id: 'order_test_1', status: 'captured' } } },
      'attacker_guess',
    ).expect(400);
    expect(await Enrollment.countDocuments()).toBe(0);
  });

  it('marks failed payments', async () => {
    const ana = await account('ana@example.com');
    await startCheckout(ana);
    await sendWebhook('payment.failed', {
      payment: { entity: { id: 'pay_f', order_id: 'order_test_1', status: 'failed' } },
    }).expect(200);
    expect((await Order.findOne())!.status).toBe('failed');
  });
});

describe('refunds', () => {
  it('lets admins refund, which removes access', async () => {
    const ana = await account('ana@example.com');
    await pay(ana, 200);
    const course = await Course.findOne({ slug: SLUG });
    const locked = course!.sections[0]!.lessonIds[1]!; // not a free preview
    await ana.get(`/api/v1/learn/${SLUG}/lessons/${locked}`).expect(200);
    await ana.get('/api/v1/admin/orders').expect(403);

    const admin = await account('admin@example.com', ['learner', 'admin']);
    const list = await admin.get('/api/v1/admin/orders').expect(200);
    expect(list.body.orders[0]).toMatchObject({
      status: 'paid',
      buyer: { email: 'ana@example.com' },
    });
    await admin
      .post(`/api/v1/admin/orders/${list.body.orders[0].id}/refund`)
      .send({ reason: 'Asked within 7 days' })
      .expect(204);

    expect(razorpay.refundPayment).toHaveBeenCalledWith('pay_test_1');
    expect((await Order.findOne())!.status).toBe('refunded');
    await ana.get(`/api/v1/learn/${SLUG}/lessons/${locked}`).expect(403);
    await admin.post(`/api/v1/admin/orders/${list.body.orders[0].id}/refund`).send({}).expect(400);
  });

  it('also removes access when the refund is made in Razorpay’s dashboard', async () => {
    const ana = await account('ana@example.com');
    await pay(ana, 200);
    await sendWebhook('refund.processed', {
      refund: { entity: { payment_id: 'pay_test_1' } },
    }).expect(200);
    expect((await Order.findOne())!.status).toBe('refunded');
    expect((await Enrollment.findOne())!.status).toBe('refunded');
  });
});

describe('records and prices', () => {
  it('keeps orders when an account is deleted, without the personal link', async () => {
    const ana = await account('ana@example.com');
    await pay(ana, 200);
    await ana.delete('/api/v1/me').send({ password }).expect(204);
    expect(await Order.findOne()).toMatchObject({
      status: 'paid',
      userId: null,
      courseTitle: 'How the Web Works',
    });
  });

  it('only accepts sensible prices in the Studio', async () => {
    const ines = await account('ines@example.com', ['learner', 'instructor']);
    const created = await ines
      .post('/api/v1/studio/courses')
      .send({ title: 'Pricing test', categorySlug: 'business' });
    const base = {
      title: 'Pricing test',
      subtitle: '',
      description: '',
      categorySlug: 'business',
      level: 'beginner',
      tags: [],
      outcomes: [],
      requirements: [],
      audience: [],
    };
    await ines
      .put(`/api/v1/studio/courses/${created.body.course.id}`)
      .send({ ...base, priceCents: 50 })
      .expect(400);
    const ok = await ines
      .put(`/api/v1/studio/courses/${created.body.course.id}`)
      .send({ ...base, priceCents: 199_900 })
      .expect(200);
    expect(ok.body.course).toMatchObject({ priceCents: 199_900, currency: 'INR' });
  });
});

describe('a refund the provider refuses', () => {
  it('changes nothing and explains why', async () => {
    const { ProviderRequestError } = await import('../../lib/razorpay.js');
    razorpay.refundPayment.mockRejectedValueOnce(new ProviderRequestError('invalid request sent'));
    const ana = await account('ana@example.com');
    await pay(ana, 200);
    const admin = await account('admin@example.com', ['learner', 'admin']);
    const list = await admin.get('/api/v1/admin/orders').expect(200);
    const res = await admin
      .post(`/api/v1/admin/orders/${list.body.orders[0].id}/refund`)
      .send({})
      .expect(502);
    expect(res.body.error.code).toBe('REFUND_REFUSED');
    expect(res.body.error.message).toContain('invalid request sent');
    expect(await Order.findOne({ status: 'paid' })).not.toBeNull();
    expect((await Enrollment.findOne())!.status).toBe('active');
  });
});
