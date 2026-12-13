# Phase 1 — Accounts

> **What this lesson covers:** how Meridian knows who you are, keeps you signed in safely, protects passwords, and handles "forgot password" and "confirm your email", plus the signed-in sidebar frame.
>
> **How to read it:** §1–§2 give the big picture. Each later section zooms in. 🧭 boxes explain decisions (why, essential or optional, alternatives, interview answer).

---

## 1. The big picture: four questions every account system answers

| Question                                  | Name                                                            | Where it lives in Meridian                              |
| ----------------------------------------- | --------------------------------------------------------------- | ------------------------------------------------------- |
| **Who are you?**                          | _Authentication_: proving your identity (email + password)      | Sign-up, sign-in                                        |
| **Are you still you, ten minutes later?** | _Sessions_: staying signed in without typing the password again | Login cookies, access and refresh tokens                |
| **What are you allowed to do?**           | _Authorization_: permissions                                    | Roles (learner, instructor, admin) and ownership checks |
| **What if something goes wrong?**         | _Recovery_: lost password, unconfirmed email, stolen device     | Email links, "Where you're signed in", password reset   |

**What you can do now**, at http://localhost:5173:

- **Sign up**, and land in the new **sidebar frame** with your personal home page
- **Confirm your email** with a link (the API prints emails in its log until a real email server is added)
- **Edit your profile**: name, headline, bio
- **See every device** where you're signed in, and sign out any of them
- **Change your password**, **reset a forgotten one**, **delete your account**
- Open a private page while signed out, and you're asked to sign in, then **brought back to that page**

---

## 2. The map: what was added

```
packages/shared/src/auth.ts       Account rules (email, password, name…) used by BOTH sides

apps/api/src/
├─ models/                        The data
│  ├─ user.model.ts                 a person (password stored only as a hash)
│  ├─ session.model.ts              one signed-in device
│  └─ token.model.ts                one-time email links
├─ lib/                           Tools
│  ├─ password.ts                   argon2 password hashing
│  ├─ jwt.ts                        access tokens (signed, 15 minutes)
│  ├─ crypto.ts                     random tokens, SHA-256
│  ├─ mailer.ts                     sending email (or printing it in development)
│  └─ device.ts                     "Chrome on Windows" from browser information
├─ middleware/                    Checkpoints every request passes
│  ├─ auth.ts                       who is signed in? (authenticate, requireAuth, requireRole)
│  ├─ origin.ts                     block requests from other websites (CSRF)
│  ├─ rate-limit.ts                 limit attempts (password guessing, email floods)
│  └─ validate.ts                   check request bodies with the shared rules
├─ modules/auth/                  /api/v1/auth/*: sign-up, sign-in, refresh, email links
├─ modules/users/                 /api/v1/me/*: profile, password, devices, delete account
└─ scripts/set-role.ts            command to make someone an admin or instructor

apps/web/src/
├─ lib/api.ts                     talks to the API; refreshes logins automatically
├─ features/auth/                 who is signed in (useMe), guards, sign-in actions
├─ features/account/              profile, password, devices, delete
├─ components/form/               accessible text, password and text-area fields
├─ layouts/AuthLayout.tsx         frame for sign-in pages
├─ layouts/AppLayout.tsx          sidebar frame for signed-in users
└─ pages/auth, pages/app, pages/settings
```

The pattern from Phase 0 holds: **routes → middleware → service (rules) → model (data)** on the backend, and **page → feature hooks → API client** on the frontend.

---

## 3. Passwords: why we never store them

When you sign up, the server does **not** save your password. It saves a **hash**: the result of a one-way scrambling function. `quiet morning river` becomes something like `$argon2id$v=19$m=19456,t=2,p=1$…`. You cannot turn a hash back into the password. At sign-in, the server hashes what you typed and compares the two results.

Why this matters: databases do leak. If ours did, attackers would get only hashes, not passwords people may also use for their email or bank.

**Why argon2id, and why slow on purpose?** Attackers who steal hashes try billions of guesses per second. argon2id is designed to be **slow** (about a tenth of a second) and to **need a lot of memory** for each guess. One guess is instant for a real user signing in, and ruinously expensive for an attacker making billions. It also adds a random **salt** (an extra random value per password) automatically, so two people with the same password get different hashes.

> 🧭 **Decision: argon2id for passwords**
>
> - **Why:** it is the algorithm recommended by OWASP, the best-known web security organization. We use its minimum recommended settings: 19 MB memory, 2 iterations.
> - **Essential?** Hashing is essential. argon2id specifically is a choice.
> - **Alternatives:** bcrypt (older, still acceptable, very common), scrypt. Never plain SHA-256 or MD5 for passwords: they are built to be fast, which is exactly wrong here.
> - **In an interview:** "Passwords are hashed with argon2id using OWASP parameters, so a database leak doesn't expose them and offline guessing is expensive."

**Two quieter protections in `login()`:**

1. **One message for both mistakes.** "Email or password is incorrect" appears whether the email is unknown or the password is wrong. Otherwise the sign-in form would tell anyone which emails have accounts (called _account enumeration_).
2. **Equal timing.** Checking a password takes about 100 ms. If unknown emails answered instantly, an attacker could tell them apart by timing alone (a _timing attack_). So for unknown emails we check against a dummy hash anyway (`getDummyHash()` in `password.ts`).

**Password rules:** at least 8 characters, up to 128, and not the same as your email. No forced symbols or digits. Current guidance (NIST SP 800-63B, the US standards body) says length matters most, and forced complexity pushes people toward predictable patterns like `Password1!`. The sign-up form suggests a short phrase instead.

---

## 4. Staying signed in: cookies and two kinds of token

After you sign in, every later request must prove it's still you. Meridian uses **two tokens**, kept in **cookies**.

### 4.1 Two tokens, two jobs

|            | **Access token**                                                                | **Refresh token**                                |
| ---------- | ------------------------------------------------------------------------------- | ------------------------------------------------ |
| What it is | A **JWT** (_JSON Web Token_): a small signed message saying "user X, session Y" | A long random value (256 bits)                   |
| Lives for  | 15 minutes                                                                      | 30 days                                          |
| Sent with  | Every request                                                                   | Only requests to `/api/v1/auth`                  |
| Checked by | Its signature, plus a quick look-up that the user and session still exist       | Its hash, looked up in the `sessions` collection |
| Job        | Prove who you are on each request                                               | Get a new access token when the old one expires  |

A JWT is **signed** with a secret only the server knows (`JWT_ACCESS_SECRET` in `.env`). Anyone can read what's inside, but nobody can change it without breaking the signature.

**The flow:**

```
Sign in ─▶ server creates a session ─▶ sends both cookies
   │
   ├─ requests for 15 minutes: access token accepted
   │
   ├─ access token expires ─▶ API answers 401 TOKEN_EXPIRED
   │      └─▶ website quietly calls /auth/refresh with the refresh cookie
   │             └─▶ server ROTATES: new refresh token + new access token
   │                    └─▶ website repeats the original request. The user notices nothing.
   │
   └─ 30 days without any visit ─▶ session expires ─▶ sign in again
```

### 4.2 Rotation and theft detection

Every time a refresh token is used, it is **replaced** (rotated). The old one stops working. Suppose an attacker copies your refresh token and uses it. Later, _you_ use your copy, which is now outdated. The server sees an **old token used again**, concludes one of the two copies was stolen, and ends that session for both. The thief is locked out.

**The two-tab problem.** If two browser tabs refresh at the same moment, the second one presents a token that was replaced a millisecond earlier. That looks exactly like theft. So we allow a **30-second grace period**: an old token used within 30 seconds of its replacement is treated as a harmless race, not an attack. The website also makes sure only **one** refresh runs at a time, even if five requests fail together (`refreshInFlight` in `lib/api.ts`).

### 4.3 Why cookies, and which settings

| Cookie setting                     | Meaning                                               | Protects against                                    |
| ---------------------------------- | ----------------------------------------------------- | --------------------------------------------------- |
| `httpOnly`                         | JavaScript in the page cannot read the cookie         | A malicious script (XSS) stealing your login        |
| `secure` (production)              | Only sent over HTTPS                                  | Someone on the same Wi-Fi reading it                |
| `sameSite=lax`                     | Not sent with most requests started by other websites | Cross-site request forgery (CSRF)                   |
| `path=/api/v1/auth` (refresh only) | Only sent to the sign-in endpoints                    | The long-lived secret riding along on every request |

> 🧭 **Decision: tokens in httpOnly cookies, not in localStorage**
>
> - **Why:** many tutorials store tokens in `localStorage` (browser storage that JavaScript can read). Then any injected script can steal them. httpOnly cookies are invisible to JavaScript.
> - **Trade-off:** cookies are sent automatically, which opens the door to CSRF. We close that door with `sameSite` and the Origin check (§6).
> - **In an interview:** "Tokens live in httpOnly, SameSite=Lax cookies so XSS can't exfiltrate them, and an Origin check handles CSRF."

> 🧭 **Decision: short JWT + rotating refresh token (instead of classic sessions)**
>
> - **What classic sessions are:** the cookie holds just a random ID, and the server looks it up on every request. Very simple and secure.
> - **Why ours:** the access token proves identity and expiry by itself. The rotating refresh token adds theft detection. It is also the pattern most interviewers expect you to explain.
> - **Honest note:** we _also_ look up the user and session on every request (two fast look-ups by ID). That makes suspensions, role changes and "sign out this device" take effect **immediately**, which a pure JWT approach cannot do. We decided immediate revocation is worth a few milliseconds.
> - **Alternatives:** classic server sessions (express-session plus a store); managed services like Auth0 or Clerk.

---

## 5. Following a sign-up through the system

1. **Form (browser).** `SignupPage.tsx` uses **React Hook Form** with the shared `signupSchema`. Mistakes are shown instantly under each field, before anything is sent.
2. **API client.** `useSignup()` calls `api.post('/auth/signup', values)`.
3. **Middleware chain (server)**, in order:
   - `requireSameOrigin`: is the request from our own website?
   - `authenticate`: is anyone signed in? (No.)
   - `signupLimiter`: fewer than 10 sign-ups from this network in the last hour?
   - `validateBody(signupSchema)`: the **same** rules again, because the server must never trust the browser. Unknown fields are dropped, so sending `"roles": ["admin"]` does nothing. A test proves it.
4. **Service** `auth.signup()`: is the email free? Hash the password. Create the user. Create an email-confirmation token and send the email.
5. **Route**: create a session, set both cookies, reply `201 { user }`. The reply never includes the password hash (`toPublicUser()` chooses exactly which fields leave the server).
6. **Browser**: TanStack Query stores the user under the key `['me']`. Every component that calls `useMe()` updates at once: the guard lets you in, and the sidebar shows your initials. Then the browser goes to the page you originally wanted (`?next=`).

**The race condition.** Two sign-ups with the same email at the same millisecond could both pass the "is the email free?" check. The **unique index** on `email` in MongoDB catches the second one, and the service turns that database error into the same friendly "already exists" message. In general, the check in code gives the nice message, and the database index gives the guarantee.

---

## 6. Security layers, one table

| Risk                                               | Protection                                                                                                               | File                         |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ | ---------------------------- |
| Password guessing                                  | 10 attempts per 15 minutes per network + email                                                                           | `middleware/rate-limit.ts`   |
| Another site acting as you (CSRF)                  | SameSite cookies + Origin check on every data-changing request                                                           | `middleware/origin.ts`       |
| Fields you shouldn't control (`roles`)             | Shared Zod schemas drop unknown fields                                                                                   | `middleware/validate.ts`     |
| Database query injection                           | Mongoose `sanitizeFilter` (Phase 0)                                                                                      | `db/connect.ts`              |
| Discovering who has an account                     | Same message and same timing on sign-in; "forgot password" always says "if an account exists…"                           | `auth.service.ts`            |
| Stolen refresh token                               | Rotation + reuse detection                                                                                               | `auth.service.ts`            |
| Open redirect (`/login?next=https://evil.example`) | `safeNext()` only allows addresses on our own site                                                                       | `features/auth/guards.tsx`   |
| Secret token leaking from the address bar          | Email-link pages read the token, then remove it from the URL                                                             | `lib/useUrlToken.ts`         |
| Lost device                                        | "Where you're signed in" with per-device sign-out; password change signs out other devices; password reset signs out all | settings, `users.service.ts` |

**One-time email links.** Confirmation and reset links contain a random token. Like refresh tokens, only its **hash** is stored. Each link works **once** (`findOneAndDelete`), only the **newest** link works, and MongoDB deletes expired ones automatically (a TTL index). Reset links last 1 hour, confirmation links 24 hours.

---

## 7. The frontend: auth state, guards and forms

### 7.1 "Who is signed in" is server state

There is no separate "auth store". `useMe()` is a TanStack Query query for `GET /auth/me`. For visitors it answers `{ user: null }` with status 200 rather than an error, so the browser console stays clean. Sign-in, sign-up and profile saves put the fresh user straight into that cache (`setQueryData`). Sign-out **clears the whole cache**, so the next person using the browser sees nothing from the previous one.

### 7.2 Guards

- `RequireAuth` wraps signed-in pages. Visitors are redirected to `/login?next=<where they were going>`.
- `GuestOnly` wraps sign-in and sign-up. Already signed-in people skip ahead.
- `/reset-password` and `/verify-email` sit in neither group: people arrive at them from an email, signed in or not.

> 📘 **Learn — guards are for comfort, the API is for security.** A guard only decides which page to _show_. Anyone could change the website's code in their own browser. The real protection is the API refusing requests without a valid session. Front-end guards give a smooth experience; back-end checks give safety.

### 7.3 Forms

Every form uses the **same Zod schema** as the API, through `zodResolver`. Field components (`components/form/fields.tsx`) connect the label, hint and error message to the input (`htmlFor`, `aria-describedby`, `aria-invalid`), so a screen reader announces "Email, invalid entry, Enter a valid email address". Errors that only the server can know, such as "Your current password is incorrect", come back with a field name, and `applyServerErrors()` places them under the right input.

### 7.4 The sidebar frame (`AppLayout.tsx`)

One component, three layouts. Tailwind's screen-size prefixes switch between them:

- **Large screens** (`lg:`, 1024 px and up): a 256 px sidebar with labels; the theme switch and sign-out at the bottom.
- **Tablets** (`md:` to `lg:`): an 88 px sidebar with icons only. Labels stay available to screen readers (`sr-only`) and appear as tooltips.
- **Phones**: a top bar, plus a **bottom tab bar** where thumbs naturally reach.

The sidebar shows only pages that exist: Home and Settings. Explore, My Learning and the rest arrive with their phases.

---

## 8. Tests: what is now proven

**51 automated tests** in total: 7 shared, 31 API, 13 website.

The API tests run against a **temporary in-memory MongoDB** (`mongodb-memory-server`). Each test file gets a fresh, empty database, so tests never touch your real data and run on any computer. They prove, among other things:

- the password is stored only as an argon2id hash;
- `roles: ["admin"]` sent at sign-up is ignored;
- a wrong password and an unknown email get identical answers;
- refresh tokens rotate; a reused old token ends the session; two tabs refreshing together are fine;
- email links work once, and only the newest works;
- a password reset signs out other devices; the old password stops working;
- a signed-out device loses access **immediately**, even with an unexpired access token;
- a request from another website is blocked.

The website tests check the API client (one shared refresh for several failing requests; "session expired" when refresh fails), the open-redirect protection, and the theme switch.

Then I walked through every journey by hand in the browser, in light and dark mode, at desktop, tablet and phone sizes. I deleted the test accounts afterwards.

---

## 9. Real problems we hit, and how they were solved

**1. Our own safety feature blocked our own query.**
"Sign out other devices" uses MongoDB's `$ne` ("not equal": every session _except_ this one). The Phase 0 protection `sanitizeFilter` treats any `$` operator as a possible attack and neutralized ours. The test failed with a server error.
_Fix:_ `trusted({ $ne: … })` marks an operator **we wrote** as safe, while operators arriving from users stay blocked.
_Lesson:_ security defaults should be strict, with explicit, visible exceptions.

**2. A signed-out device kept working for up to 15 minutes.**
While writing this lesson, I noticed that "sign out this device" deleted the session, but that device's access token was still valid until it expired.
_Fix:_ the server now also checks that the session exists on every request, and answers `TOKEN_EXPIRED`. The device then tries to refresh, fails, and is signed out. There is a test for it.
_Lesson:_ "what happens in the 15 minutes before a token expires?" is a classic interview question about JWTs.

**3. The tablet sidebar showed a cut-off "Meric…".**
Two CSS classes, `hidden` and `inline-flex`, were applied to the same element. Both set `display`, and the one that comes later in the stylesheet won.
_Fix:_ each logo version sits in its own wrapper, which decides whether it shows.
_Lesson:_ never give one element two classes that set the same property.

---

## 10. Limitations (honest list)

- **Emails are printed in the API log**, not sent, until an email server is configured (`SMTP_URL` in `.env`). Everything else about email works.
- **Profile photos** arrive in Phase 3, together with all file uploads. Until then, avatars show initials.
- **Rate-limit counts are kept in memory**: they reset when the server restarts, and aren't shared between several servers. A shared store (Redis or MongoDB) solves this when scaling.
- **No two-factor authentication or "Sign in with Google"** in version 1 (see ARCHITECTURE.md §4).
- **Account deletion** removes the account, sessions and links. Later phases will add their own data to the deletion (enrollments, notes). Payment records will be anonymized rather than deleted, because the law usually requires keeping them.

**Making an admin.** There is no admin until someone makes one, so it's done from the command line (after signing up normally):

```powershell
npm run set-role -w @meridian/api -- you@example.com admin
```

---

## 11. Check yourself

<details><summary>Why hash passwords instead of encrypting them?</summary>
Encryption can be reversed with a key; if the key leaks, every password leaks. A hash can't be reversed at all. We only ever need to compare, never to read the password back.
</details>

<details><summary>Why two tokens instead of one long-lived token?</summary>
A short access token limits the damage if it leaks (15 minutes). The long refresh token is sent only to the auth endpoints, is stored only as a hash, and rotates on every use, so theft can be detected.
</details>

<details><summary>What is refresh-token reuse detection?</summary>
Each refresh replaces the token. If an already-replaced token shows up again later, one copy must have been stolen, so the whole session is ended. A 30-second grace period avoids false alarms from two tabs refreshing at once.
</details>

<details><summary>Why does "forgot password" always say "if an account exists"?</summary>
Otherwise the form would reveal which emails are registered (account enumeration).
</details>

<details><summary>If the website already checks the form, why does the API check again?</summary>
Anyone can send requests straight to the API, skipping the website. The browser check is for a good experience; the server check is for security. Sharing one Zod schema keeps them identical.
</details>

<details><summary>Why httpOnly cookies rather than localStorage for tokens?</summary>
JavaScript can't read httpOnly cookies, so an injected script can't steal the login. The CSRF risk that cookies bring is handled with SameSite=Lax and an Origin check.
</details>

---

## 12. What's next: Phase 2, the Catalog

Categories, courses and lessons in the database; the public home page with real courses; **Explore** with search, filters and sorting; course detail pages; instructor profiles. I'll also write the genuine starter courses. You'll learn about database relationships, indexes for fast search, and building pages from API data.
