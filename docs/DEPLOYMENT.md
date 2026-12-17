# Putting Meridian online

This guide takes Meridian from your computer to a public web address. Each step is something
you do in a browser (creating accounts is always yours to do); the code side is already
prepared.

## The big picture

```
  Visitor ──HTTPS──► Render (one web service)                 ──► MongoDB Atlas (database)
                     ├─ sends the website (apps/web/dist)     ──► Brevo (emails)
                     └─ answers /api/… (apps/api)             ──► Gemini / Groq (AI tutor)
                                                               ──► Razorpay (payments, later)
                                                               ──► file storage (see decision 1)
```

**One service, not two.** In production the API also sends the website (see
`apps/api/src/app.ts`, step 7). One address means login cookies stay simple and there are no
cross-site (CORS) rules to configure.

`render.yaml` in the project root describes the service for Render (a "Blueprint"), so Render
sets everything up from it: build command, start command, health check and the list of
settings to fill in.

## Two decisions before launch

### Decision 1: where uploaded files live ✅ decided: Backblaze B2

Render's **free** plan has no permanent disk: anything saved to it (course covers, profile
photos, videos) is deleted when the service restarts, redeploys or goes to sleep after 15
idle minutes. So files live in **Backblaze B2** instead.

**Why B2 (and not Cloudflare R2):** the priority is that nothing can ever be charged by
accident. B2's account was created without a card, and its **daily caps are set to $0**: when
a free daily allowance is used up, B2 stops that kind of request until the next day instead
of charging. Cloudflare R2 needs a card and only sends warning emails.

**Three layers of protection:**

1. No card on the Backblaze account.
2. Backblaze caps at $0 (10 GB stored, 1 GB downloaded per day, 2,500 reads per day).
3. Meridian's own **storage budget** (`STORAGE_BUDGET_MB`, 8 GB by default): uploads that
   would go over it are refused with a clear message, so storage never gets near 10 GB.

**The one real limit:** 1 GB of downloads a day is only a handful of video views. For
lesson videos, prefer **YouTube** (planned lesson type); B2 then mostly holds small images.

### Decision 2: payments at launch

| Option                        | What it means                                                                                                               |
| ----------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| **Off for now** (recommended) | Leave the Razorpay settings empty: paid courses show "Purchasing opens soon". Switch on later, no code change               |
| **Live**                      | Finish Razorpay KYC, create **live** keys, add Render's outbound IP addresses to the key's IP whitelist, set up the webhook |
| **Test mode online**          | Possible for a demo, but real visitors could think they bought something                                                    |

## Step by step

Each step is done once. We'll go through them one at a time.

1. **Put the code on GitHub.** Create an empty private repository on github.com; then the
   project is pushed to it (Render deploys from GitHub).
2. **MongoDB Atlas** (mongodb.com/atlas): create a free cluster in the **Singapore** region (the same region as the Render service:
   every page makes several database requests, so a short distance between them matters most), a database
   user, and allow access from anywhere (`0.0.0.0/0`: Render's addresses change). Copy the
   connection string (it starts with `mongodb+srv://`).
3. **Backblaze B2** ✅ done: bucket `meridian-files-se3r` (private, EU Central, "keep only
   the last version", object lock off), caps at $0, and an application key that can reach
   only this bucket. The key is saved in your keys file, and `npm run storage:check` passed
   against the bucket. The values for Render:
   - `S3_ENDPOINT`: `https://s3.eu-central-003.backblazeb2.com`
   - `S3_BUCKET`: `meridian-files-se3r`
   - `S3_REGION`: `eu-central-003`
   - `S3_ACCESS_KEY_ID` and `S3_SECRET_ACCESS_KEY`: the keyID and applicationKey from your keys
     file (secret: typed into Render's form only, never into chat)
4. **Brevo** ✅ done: free plan (300 emails a day, no card), phone verified, and a
   **restricted API key** that can only send transactional email (no expiry; Brevo disables
   keys unused for 90 days). It's saved in your keys file as `BREVO_API_KEY`. Meridian sends
   through Brevo's **web API** because Render's free plan blocks the SMTP ports. The sender
   `meridian.learning.app@gmail.com` is verified, and test emails reached the inbox. The values
   for Render:
   - `BREVO_API_KEY`: from your keys file (secret: Render's form only)
   - `MAIL_FROM`: `Meridian <meridian.learning.app@gmail.com>`

   A free (Gmail) sender is more likely to land in spam than your own domain; the website's
   messages say to check the spam folder. A domain of your own, authenticated in Brevo, fixes
   that later without code changes.

5. **Render** (render.com): New → Blueprint → choose the GitHub repository. Render reads
   `render.yaml` and asks for each secret setting. Type them into Render's form (never into
   chat):
   - `MONGODB_URI`: from step 2
   - `S3_ENDPOINT`, `S3_BUCKET`, `S3_REGION`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`: from step 3
   - `BREVO_API_KEY`, `MAIL_FROM`: from step 4
   - `GEMINI_API_KEY`, `GROQ_API_KEY`: your existing keys
   - Razorpay settings: leave empty for now (decision 2)
   - `JWT_ACCESS_SECRET` is generated by Render automatically.
6. **First deploy.** Render builds and starts the service, then checks `/api/v1/health`.
   The address looks like `https://meridian-xxxx.onrender.com`.
7. **Load the starter courses** into Atlas (once), from your computer:
   in PowerShell: `$env:MONGODB_URI = "…"; npm run seed -w @meridian/api` (the connection
   string goes in your terminal only, never into chat or a file that's committed).
8. **Make yourself admin:** sign up on the live site, then
   in the same PowerShell window: `npm run set-role -w @meridian/api -- you@example.com admin`.
9. **Check it live:** upload a course cover, then restart the service in Render and confirm
   the cover is still there (it lives in Backblaze B2 now). Then sign up, confirm the email, enroll,
   finish a lesson, ask the tutor, open a
   certificate link, and look at `/sitemap.xml`.

## After launch

- **Every push to `main` deploys automatically.** Run `npm run check` and `npm run e2e` before
  pushing.
- **Free plan sleep:** the first visit after 15 quiet minutes takes about a minute while
  the service wakes.
- **Backups:** the free Atlas cluster has no automatic backups. Export important data with
  `mongodump` from time to time, or upgrade when it matters.
- **Search engines:** add the site in Google Search Console and submit `/sitemap.xml`.
- **Your own domain** (optional): buy a domain, add it in Render's settings, and set
  `APP_ORIGIN` to it.

## Checklist for switching payments on later

1. Finish Razorpay KYC (business details, bank account).
2. Generate **live** keys (`rzp_live_…`). Add Render's outbound IP addresses (shown in the
   service's "Connect" panel) to the key's IP whitelist.
3. In Razorpay's dashboard, add a webhook for `https://<your-site>/api/v1/webhooks/razorpay`
   with the events `payment.captured`, `order.paid`, `payment.failed` and `refund.processed`, and a
   webhook secret.
4. Put `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` and `RAZORPAY_WEBHOOK_SECRET` into Render.
   The service restarts, and "Buy" appears on paid courses.
