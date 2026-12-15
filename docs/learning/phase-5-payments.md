# Phase 5 — Payments with Razorpay

> **What this lesson covers:** how a purchase works from click to access, why the browser is never trusted with payments, how signatures prove a payment is real, idempotency, refunds, keeping financial records, and why we switched from Stripe to Razorpay halfway through.
>
> **Status:** the code and tests are complete. The live test-mode purchase is tried out once your Razorpay test keys are in `.env` (§10).

---

## 1. Why Razorpay (and what happened to Stripe)

The plan said Stripe. When you started signing up, Stripe showed: _available by invite only in India_. Choosing another country to get around it would misrepresent where you are, and could get the account closed later. So we switched to **Razorpay**: built for India, open to sign-ups, and with a free test mode that needs no business checks.

**The switch was small, because of a design decision made at the start.** All payment code talks to the provider through one file, an **adapter** (`lib/razorpay.ts`, which replaced `lib/stripe.ts`). Orders, refunds, the Purchases and Admin Orders pages, the price field and the security rules all stayed. What changed is the adapter, the order's field names (now provider-neutral: `providerOrderId`, `providerPaymentId`), and how the payment window opens.

> 🧭 **Decision: isolate third-party services behind adapters**
>
> - **Why:** providers change: prices, countries, outages, business decisions. When the rest of the code asks for "a payment order" or "a refund" rather than "a Stripe Checkout Session", changing provider is contained.
> - **This phase proved it:** most of the work carried over unchanged.
> - **In an interview:** "Payments sit behind an adapter, so when Stripe turned out to be invite-only in India, switching to Razorpay touched one integration module, the order's field names and the checkout UI. The business rules and their tests carried over."

### Stripe vs Razorpay: two common designs

|                              | Stripe Checkout (first version)          | Razorpay Standard Checkout (now)                                                              |
| ---------------------------- | ---------------------------------------- | --------------------------------------------------------------------------------------------- |
| Where you pay                | You're **sent to** Stripe's page         | A Razorpay **window opens on our page**                                                       |
| How our server learns "paid" | Mainly a **webhook** from Stripe         | A **signature** the browser forwards (verified on our server), plus a webhook as a safety net |
| Local development            | Needs the Stripe CLI to forward webhooks | Works without webhooks: the signature path is enough                                          |
| Payment methods              | Cards, wallets                           | Cards, **UPI**, net banking, wallets                                                          |
| Currency                     | Any (we used USD)                        | INR (rupees, counted in **paise**)                                                            |

---

## 2. The big picture: one purchase

```
 Learner's browser              Meridian (our server)                 Razorpay
       │ "Buy for ₹499"                │                                  │
       ├──────────────────────────────▶│ 1. pending order, price from      │
       │                               │    OUR database                   │
       │                               ├──── 2. create Razorpay order ───▶│
       │◀── 3. order id + PUBLIC key ──┤                                  │
       │──── 4. Razorpay window opens on our page; learner pays ─────────▶│
       │◀──────────── 5. payment id + SIGNATURE ──────────────────────────┤
       ├── 6. "please verify" ────────▶│ 7. check signature with SECRET    │
       │                               ├──── 8. confirm payment (amount) ─▶│
       │                               │ 9. order paid, course unlocked    │
       │◀──────── 10. "You're enrolled" → Start learning ─────────────────┤
       │                               │◀── (safety net) signed webhook ───┤
```

---

## 3. Never trust the browser: four rules

1. **The price comes from our database.** The browser only says _which_ course. A price sent by the browser could be edited to ₹1.
2. **The secret never leaves the server.** The browser gets Razorpay's **public key id** (`rzp_test_…`), which is designed to be public. The **key secret** stays in `.env`. A test checks that it never appears in a response.
3. **A "success" message from the browser proves nothing by itself.** Anyone can send "I paid". What matters is the **signature** Razorpay attaches. Razorpay computes it as **HMAC-SHA256** of `order_id|payment_id`, keyed with our secret. An **HMAC** is a fingerprint that only someone holding the secret can produce. The browser can pass the signature along, but can't forge it. Our server recomputes it and compares, using a **constant-time comparison**, so timing doesn't reveal how many characters matched.
4. **Double-check with Razorpay.** After the signature, the server asks Razorpay's API for the payment and checks:
   - it belongs to this order;
   - the **amount matches**;
   - its status is `captured` (money taken). If it's only `authorized` (money reserved), we capture it.

   A test sends a payment for the wrong amount and checks that it's refused.

---

## 4. Idempotency: confirmed twice, unlocked once

The same payment can be confirmed **twice**: once by the browser, and once by Razorpay's webhook. Messages can also be repeated. So fulfilment is **idempotent**:

```
Order.findOneAndUpdate(
  { providerOrderId, status: 'pending' },     ← only a PENDING order matches
  { status: 'paid', … })
```

This is one atomic database operation. Whoever arrives second finds the order already paid, and nothing happens. A test confirms through the browser path twice and the webhook once, then checks there's exactly **one** enrollment and a learner count of **1**.

---

## 5. Webhooks: the safety net

A **webhook** is a message a service sends straight to _your_ server when something happens. If a learner pays and immediately closes the tab, the browser never sends "please verify". Razorpay's `payment.captured` webhook still reaches us and unlocks the course (tested).

- Webhooks are signed with a **different secret** (`RAZORPAY_WEBHOOK_SECRET`), computed over the **exact raw bytes** of the message. That's why the webhook route is mounted **before** the JSON reader: parsing and re-writing the JSON could change a single byte and break the check. Forged webhooks are rejected (tested).
- Razorpay can only call a **public** address, so on your own computer webhooks don't arrive. That's fine: the signature path covers local testing. In production they're switched on with the webhook secret.

| Event                            | What we do                                                                       |
| -------------------------------- | -------------------------------------------------------------------------------- |
| `payment.captured`, `order.paid` | Unlock (idempotently)                                                            |
| `payment.failed`                 | Order → `failed`                                                                 |
| `refund.processed`               | Order → `refunded`, access removed (covers refunds made in Razorpay's dashboard) |

---

## 6. The buying experience

- **Course page:** "Buy for ₹499" with the note "Secure payment by Razorpay. Card and UPI details never reach Meridian."
- Razorpay's window opens **on our page**, colored with Meridian's accent. Its script loads only the first time someone buys, so other pages stay fast.
- **Paid:** "You're enrolled in …" and straight into the course player.
- **Closed the window:** "Payment cancelled. You haven't been charged."
- **Declined card:** the window stays open, so the learner can try another method.
- **Payments not configured:** "Purchasing opens soon", with the reason.
- **Studio → Price:** Free, or ₹1 to ₹99,999, stored in **paise** (₹499.50 → 49950: whole numbers avoid rounding errors).

---

## 7. Refunds and records

- **Admin → Orders → Refund:** Razorpay returns the money, the order becomes `refunded`, and the enrollment becomes `refunded`. Every lesson check requires an _active_ enrollment, so access ends immediately (tested).
- **When Razorpay says no:** the admin sees Razorpay's own reason, and **nothing changes on our side**. The order stays `paid` and the learner keeps access. We only remove access _after_ Razorpay confirms the money is going back, never before. (Admins see the reason; learners never see provider errors.)
- **Deleted accounts:** orders are **kept** (financial records are usually required for tax and accounting) but **anonymized**: the link to the person is removed.

---

## 8. Safety nets in the settings

- Payments switch on only when both `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` are set. Otherwise the website shows "Purchasing opens soon".
- The server **refuses to start** with a **live** key (`rzp_live_…`) outside production, so tests can't take real money by accident.

---

## 9. Tests: 127 in total

The 16 payment tests use **real HMAC signatures** and replace only the calls to Razorpay's servers. They prove:

- payments are switched on;
- the price comes from the database and only the public key is shared;
- paid courses can't be enrolled in for free;
- free courses, visitors and existing owners are refused;
- a genuine payment unlocks exactly once, even when confirmed by the browser twice and by the webhook;
- forged signatures are rejected;
- a wrong amount is rejected;
- authorized payments are captured;
- only the buyer can confirm their order;
- the webhook unlocks the course if the window was closed;
- forged webhooks are rejected;
- failed payments are recorded;
- admin refunds remove access (learners can't refund, and refunds can't run twice);
- a refund Razorpay refuses changes nothing and shows the reason;
- dashboard refunds remove access;
- deleted accounts keep anonymized orders;
- prices are validated in rupees.

---

## 10. Connecting Razorpay (your part)

1. Create a free Razorpay account and switch to **Test Mode**.
2. Generate **test API keys** (Account & Settings → API Keys) and paste the **Key Id** and **Key Secret** into `.env`.
3. Restart the server; then buy a course with one of Razorpay's test cards or test UPI IDs, and try a refund from Admin → Orders.

Keys go into `.env`, typed by you, never into chat. They're never printed or committed.

---

## 10b. What the real test run taught us

We ran a real purchase against Razorpay's test servers. Three lessons that tests with fake network calls could never show:

1. **Antivirus can break server connections.** Our first "Buy" failed with _"unable to verify the first certificate"_. Avast's Web Shield checks secure (HTTPS) traffic by putting **its own certificate** in the middle. A **certificate** is a digital ID card that proves a website is who it claims to be. Browsers trust Avast's ID card because it's installed in Windows, but Node.js uses its **own** list of trusted IDs and refused.
   - **Fix:** `node --use-system-ca` tells Node to also trust the Windows list. This is why the project now needs **Node 22.15+**.
   - **Wrong fix (never do this):** turning certificate checks off (`NODE_TLS_REJECT_UNAUTHORIZED=0`). That would accept _any_ fake server, including an attacker's.
   - **Interview line:** "TLS interception by corporate proxies or antivirus is a common cause of certificate errors; trust the system store, never disable verification."
2. **Checkout screens change.** Razorpay's window asked for a phone number first, and its newest version hides "enter UPI ID". Test cards (e.g. Visa `4100 2800 0000 1007`, any future expiry, any CVV) were the reliable path. Lesson: never hard-code assumptions about a provider's screens; their window is theirs.
3. **Some features need an activated account.** The purchase worked, but Razorpay refused the **refund** with "invalid request sent". Test accounts without completed KYC (identity verification) can have refunds disabled. Our code did the right thing: it showed the reason and changed nothing.

**Before launch (deployment checklist):** finish Razorpay KYC, create **live** keys, turn on the **IP whitelist** (only our server's address may use the keys), and set up the **webhook** with its own secret.

---

## 11. Check yourself

<details><summary>Why can the browser forward Razorpay's signature, but not forge it?</summary>
The signature is an HMAC of order_id|payment_id keyed with our secret, which only Razorpay and our server know.
</details>

<details><summary>Why check the payment with Razorpay's API after the signature?</summary>
Defense in depth: it confirms the payment exists, belongs to this order, is for the right amount, and is captured.
</details>

<details><summary>What happens if the learner closes the tab right after paying?</summary>
The webhook (payment.captured) unlocks the course. The atomic pending → paid update makes the two paths safe together.
</details>

<details><summary>Why does the webhook need the raw body?</summary>
Its signature is computed over the exact bytes; re-serialized JSON may differ.
</details>

<details><summary>Why did switching from Stripe to Razorpay only take a small change?</summary>
All provider-specific code sat behind one adapter; business rules, data model and tests mostly carried over.
</details>
