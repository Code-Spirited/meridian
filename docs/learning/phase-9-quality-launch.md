# Phase 9 — Quality and launch

> **What this lesson covers:** checking a finished product the way a professional team does before release. Real-browser journey tests, an accessibility scan, a speed pass, a security review, running the production build for real, and preparing hosting. The checks found **ten real problems**; this lesson is mostly about them.
>
> **Status:** quality work done; file storage decided (Backblaze B2), built and tested against your real bucket; payments off at launch until Razorpay KYC. Going online follows `docs/DEPLOYMENT.md`.

---

## 1. The big picture

Unit and API tests (175 of them) prove each part works. They can't prove:

- that the parts work **together** in a real browser;
- that the site is usable with a **keyboard, a screen reader or voice control**;
- that it's **fast** for a first-time visitor;
- that the **production build** behaves like development.

So this phase adds a checking layer for each of these.

---

## 2. End-to-end tests (Playwright + axe)

**End-to-end (E2E) tests** drive a real browser through whole journeys, clicking and typing as a person would. We use **Playwright** (Microsoft's free browser-automation tool). On every important page, **axe** (the standard free accessibility scanner) checks the page against the WCAG 2.2 A and AA rules.

The 7 journeys (`e2e/journeys.spec.ts`; 8 runs, as the phone journey also runs on a phone-sized screen):

| Journey                     | What it proves                                                                                                      |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| J1 · a visitor looks around | home → search → course page → free preview lesson, sign-in and sign-up pages                                        |
| J2 · a learner studies      | sign up → enroll → complete a lesson → note → question in the Q&A → My Learning                                     |
| J3 · a certificate          | finish the course → certificate listed → a stranger verifies it → PDF downloads                                     |
| J6 + J7 · publishing        | instructor creates and submits a course → admin publishes it → instructor is notified → it's in Explore → analytics |
| Dark mode                   | the main pages stay accessible in dark mode                                                                         |
| Phone                       | the bottom tab bar works on a phone-sized screen                                                                    |
| Signing in again            | a returning learner signs in                                                                                        |

**They never touch your data.** They run against their own database (`meridian-e2e`, wiped and re-seeded each run), their own API (port 4100) and website (port 5174), with no AI or payment keys. Run them with `npm run e2e`.

They passed three runs in a row: no **flaky** tests (tests that sometimes fail for no real reason, which teach people to ignore failures).

---

## 3. What the checks found

| #   | Found by                      | Problem                                                                                                                                                                                 | Fix                                                                                                       |
| --- | ----------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| 1   | Measuring the build           | **One 1 MB JavaScript file** for the whole site: every visitor downloaded the Studio, Admin and video editor                                                                            | **Code splitting**: each page's code loads when opened (67 files; the main one is 40% smaller)            |
| 2   | axe, every signed-in page     | The account menu button **shows** "LL" but its **spoken name** was "Account menu". Voice-control users say what they see ("click LL"), and it didn't work                               | Spoken name now starts with the initials: "LL: account menu for Lena Learner" (WCAG 2.5.3, Label in Name) |
| 3   | axe, Studio                   | The green "Published" badge had see-through green behind small green text; on the page background, contrast fell under 4.5 : 1                                                          | Solid "soft" badge colours (`--success-soft`, `--danger-soft`, `--warning-soft`), measured: 4.6–7.2 : 1   |
| 4   | Contrast maths                | The orange "Needs answer" badge used ember text: only **3.2 : 1**                                                                                                                       | Uses the darker warning colour on its soft background                                                     |
| 5   | Running the production build  | The security policy (below) **blocked the dark-mode script**, which was written inside the page                                                                                         | Moved to its own file, `theme-init.js`                                                                    |
| 6   | Running the production build  | The built server **couldn't find `.env`**: its path was counted from the source file, but the built file sits one folder higher                                                         | One `config/paths.ts` knows where the project root is, whichever way the code runs                        |
| 7   | Reading the code after #6     | **The same bug in file storage**: the built server would save uploads outside the project                                                                                               | Uses the same `PROJECT_ROOT`; proven by serving a file through the built server                           |
| 8   | Thinking about hosting        | Nothing served the website in production (in development, Vite does it)                                                                                                                 | The API sends the website too, with correct caching                                                       |
| 9   | A test, right after midnight  | A test completed lessons without a time zone (so the server used UTC) but read the statistics in India's time zone: between 00:00 and 05:30 in India, the lessons landed on "yesterday" | The test sends the same time zone throughout, as the website does. Learners were never affected           |
| 10  | A test failing only sometimes | Test files run at the same time and share one test-storage folder; a new test deleted the **whole** folder when it finished, wiping another test's upload                               | Each test cleans up only its own files. Then three full runs in a row, all green                          |

**Lessons:** a test that fails "only sometimes" or "only at night" is telling you something real; find the cause instead of re-running it. And from #6 and #7: "it works in development" is not "it works in production". The only way to know is to **run the production build**, which is exactly what found them.

---

## 4. Speed: code splitting

The website was one big JavaScript file: 1,036 KB (307 KB compressed). Now `router.tsx` loads each page with `lazy`:

```ts
{ path: 'studio', lazy: page(() => import('../pages/studio/StudioHomePage'), 'StudioHomePage') }
```

Vite turns each `import()` into its own small file, downloaded only when someone opens that page. The main file went to 609 KB (187 KB compressed), and it's now mostly the foundation every page needs: React, the router and the data library.

**Measured, not guessed:** `source-map-explorer` showed what fills the main file. One avoidable item remains: **zod** (the form-checking library, 82 KB), because small helpers (price formatting) live in the same shared files as form rules. Splitting those files would save about 25 KB compressed; noted as a later improvement.

**Caching:** built files have a fingerprint in their name (`index-D9BGcUov.js`), so browsers keep them for a year: a new release has new names. `index.html` is never cached, so everyone gets a new release immediately.

---

## 5. Security review

- **`npm audit`**: 0 known vulnerabilities in any library.
- Already in place: HTTPS-only login cookies in production, the server refuses to start without a login secret, the proxy setting for rate limits, a live-key guard outside production.
- **New: Content-Security-Policy (CSP).** A security header that lists where the page may load code, frames and data from. If an attacker ever slipped a script into the page, the browser would refuse to run it. Ours allows our own site, plus **only** `*.razorpay.com` for the payment window. Razorpay doesn't publish an official list, so we **proved** the policy: the production build opened Razorpay's real checkout with no policy errors.
- **No inline scripts.** Allowing them would switch off most of CSP's protection. So the dark-mode script moved into a file (fix #5).
- **Search engines are kept out** of private areas and certificate pages (`robots.txt`), because certificates show people's names.

> 🧭 **Decision: a strict CSP instead of allowing inline scripts**
>
> - **Why:** CSP's main job is stopping injected scripts. `'unsafe-inline'` would let them run.
> - **Cost:** small scripts must live in files.
> - **In an interview:** "We ship a strict CSP with no inline scripts, allow-list only the payment provider, and verified it against the real production build."

---

## 6. Search engines

- **`/robots.txt`**: which parts not to visit.
- **`/sitemap.xml`**: every public page, built live from the database, so a newly published course is listed without anyone editing a file.

---

## 7. Hosting: what's ready

- **`render.yaml`**: Render's "Blueprint" for the whole service: build command, start command, health check (`/api/v1/health`), Node 24, the Singapore region (closest to India), and the list of secret settings to fill in (never stored in the file).
- **One service:** the API also sends the website, so one address, simple cookies, no cross-site rules.
- **`docs/DEPLOYMENT.md`**: the step-by-step guide.

**The two decisions** (details in the guide):

1. **File storage: decided, Backblaze B2** (section 8). Render's free plan deletes uploaded files on every restart, so files need a separate store that can't charge you by accident.
2. **Payments.** Off at launch (free courses only) until Razorpay KYC is done, or live from day one.

---

## 8. Cloud file storage (Backblaze B2)

**In plain words.** Render rents us the "shop" where Meridian runs, but its storeroom is
emptied whenever the shop restarts. So uploaded files go to a separate **warehouse**:
Backblaze B2, an "object storage" service. A **bucket** is one named container in it, and an
**application key** is a password that lets Meridian, and only Meridian, open that bucket.

**One standard "plug".** Amazon's storage service, **S3**, came first, and the way programs talk
to it became a standard. Backblaze B2, Cloudflare R2 and many others accept the same requests.
Meridian's storage code uses that standard, which is why switching from R2 to B2 needed **no
code changes**: only the settings (address, bucket, region and key).

**Why B2: you can't be charged by accident.** The account has no card, and Backblaze's
daily **caps are at $0**: when a free daily allowance runs out, that kind of request stops until
the next day. Cloudflare R2 needed a card and would only have sent warning emails.

| Backblaze cap (per day, at $0) | Free amount | What it means for Meridian                                        |
| ------------------------------ | ----------- | ----------------------------------------------------------------- |
| Storage                        | 10 GB       | All files kept                                                    |
| Download bandwidth             | 1 GB a day  | Images barely use it; **a few video views would**                 |
| Class B transactions (reads)   | 2,500 a day | Each file fetched once by a browser (images are then kept a year) |

**Meridian's own storage budget** adds a third layer. It keeps a small record of every stored
file and its size in the database (asking Backblaze would use up the daily read allowance),
and refuses any upload that would go over `STORAGE_BUDGET_MB` (8 GB by default) with a clear
message. Admins see "File storage used" on the Overview page.

**Bucket settings you chose, and why:**

- **Private:** nobody can open a file directly; Meridian hands them out after its own checks.
- **Keep only the last version:** otherwise deleted and replaced files would be kept hidden and
  quietly use up the 10 GB.
- **Object Lock off:** it would stop Meridian from deleting old files.
- **An application key for this one bucket only:** if it ever leaked, it couldn't reach
  anything else in the account.
- **EU Central (Amsterdam):** the closest Backblaze region to India.

**How each kind of file travels:**

- **Covers and photos** (`/media/…`): our server fetches them from the bucket and passes them
  on; browsers keep them for a year.
- **Captions:** passed through our server, because the `<track>` element needs them on our own
  address.
- **Videos:** after the access check, our server answers with a **redirect** (HTTP 302) to a
  **presigned URL**: a link to the file with a signature only our server can make, valid for 6
  hours. The browser then reads the video straight from storage, so video traffic doesn't pass
  through our server.

> 🧭 **Decision: signed links for video, pass-through for small files**
>
> - **Why:** video is most of the data; it shouldn't flow through a small free server. Small
>   files pass through us to keep one address and simple security headers.
> - **Security:** the link is handed out only after the enrollment check, the bucket stays
>   private, and the link expires.
> - **In an interview:** "Large media is served via short-lived presigned URLs after
>   authorization; small assets are proxied to keep a single origin."

**Big uploads in pieces.** Videos (up to 1 GB) go up as a **multipart upload**: 8 MB pieces, four
at a time, and a failed piece is retried alone.

**Your keys stay out of `.env`.** On your computer Meridian keeps using the local `storage`
folder, so development never uses up the free daily allowance. The keys live in your keys file
(a safe backup) and will go into Render's settings form.

**How it was tested:**

1. **Moto** (a free tool that imitates S3, installed with pip) ran on your computer. A cloud
   test file checks covers, a 9 MB multipart video upload, signed links, byte ranges, privacy,
   captions and deletion. Then the **whole** API suite ran with cloud storage on.
2. **`npm run storage:check`** against **your real bucket**: save, size, a signed link reading a
   piece, an unsigned link refused (HTTP 401, the bucket is private), delete. All passed.
3. Budget tests: an upload over a 1 MB test budget is refused; deleting frees the space.

---

## 8b. Email on a free host

Programs traditionally send email through **SMTP**: a direct connection to a mail server on
ports 25, 465 or 587. Spammers abuse free servers this way, so **Render's free plan blocks
those ports** (since September 2025). Meridian's mail code would have run fine on your
computer and then silently sent nothing once online.

The fix: send through the email service's **web API** instead, an ordinary HTTPS request
(port 443, the same door every website uses). `lib/mailer.ts` now picks, in order:

| Setting         | How mail goes out                                |
| --------------- | ------------------------------------------------ |
| tests           | collected in memory, so tests can read the links |
| `BREVO_API_KEY` | Brevo's web API (production on Render)           |
| `SMTP_URL`      | an SMTP server (hosts that allow it)             |
| neither         | printed in the API log (your computer)           |

**The sender.** Brevo's free plan works with a free address (such as Gmail) as the sender, but
replaces it with one of its own and such emails land in spam more often. The website's
"we sent you an email" messages therefore say to check the spam folder. A domain of your own,
verified in Brevo, fixes this when you're ready to spend a little on it.

> 🧭 **In an interview:** "Many PaaS free tiers block outbound SMTP, so transactional email
> goes through the provider's HTTPS API; the mailer is an adapter, so the transport is a
> setting."

---

## 9. Check yourself

<details><summary>Why run tests in a real browser when we already have 175 tests?</summary>
They prove the parts work together, as a person would use them, and the accessibility scan needs a real rendered page.
</details>

<details><summary>Why did the built server look for .env in the wrong place?</summary>
The path was counted from the source file's folder, but the build bundles everything into dist/server.js, one folder higher.
</details>

<details><summary>What does a Content-Security-Policy protect against?</summary>
Injected scripts: the browser only runs code from the sources the policy lists.
</details>

<details><summary>Why must a button's spoken name contain its visible text?</summary>
Voice-control users say what they see. If the visible text isn't in the name, "click LL" does nothing (WCAG 2.5.3).
</details>

<details><summary>Why are free hosting plans risky for uploads?</summary>
Their disks are temporary: files vanish on restart. Uploads need permanent storage (a disk, or a storage service such as Backblaze B2).
</details>

<details><summary>Why redirect videos to a presigned URL instead of streaming them through our server?</summary>
Video is most of the traffic; it shouldn't flow through a small free server. The link is only given after the access check, and it expires.
</details>
