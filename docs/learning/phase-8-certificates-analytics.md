# Phase 8 — Certificates and analytics

> **What this lesson covers:** turning "I finished" into something people can trust (certificates with a public check page and a PDF), and turning raw records into honest numbers (instructor analytics and an admin overview). Along the way: random codes, generating PDFs, fonts for many alphabets, database aggregations, and charts people can actually read.

---

## 1. The big picture

```
 Learner finishes the last lesson ──► certificate issued (once) ──► "See your certificate"
                                              │
                              ┌───────────────┴────────────────┐
                    /certificates/MRD-NASN-QK7B          Download PDF
                    (public check page: anyone            (drawn on the server
                     with the link can verify)             with PDFKit)

 Enrollments, orders, reviews, questions ──► aggregations ──► Studio → Analytics (per course)
                                                          └─► Admin → Overview (whole platform)
```

New pieces: a `certificates` collection, `lib/certificate-pdf.ts` (the PDF adapter), `modules/certificates`, `modules/analytics`, four pages, and two chart components.

---

## 2. Certificates

### When one is issued

The moment a course reaches 100%: every lesson done **and** every quiz passed (quizzes only count as complete when passed, since Phase 3). It happens inside the same step that saves progress, so the learner can't "finish" without getting it. The completion dialog now says **"See your certificate"**.

It's issued **once** per learner per course (a unique index on the pair). Finishing again returns the same code. If two requests finish at the same moment, the second one finds the first one's certificate.

Courses completed **before** certificates existed aren't forgotten: opening Certificates issues any that are missing.

### The code

`MRD-NASN-QK7B`: two blocks of four characters from an alphabet **without look-alikes** (no 0/O, no 1/I/L), so a code read from paper or over the phone is hard to get wrong.

- **31⁸ ≈ 850 billion** possible codes, drawn with Node's secure random generator (`crypto.randomInt`). Guessing someone's certificate code is not realistic.
- The code is checked against a pattern before touching the database, so junk input never reaches a query.

> 🧭 **Decision: random codes instead of database ids in the link**
>
> - **Why:** database ids are partly predictable (they contain a timestamp) and look technical. A short random code is safe to share and easy to read.
> - **In an interview:** "Public verification links use a separate random, human-friendly code from a look-alike-free alphabet, generated with a CSPRNG and protected by a unique index."

### What it records

The learner's name, the course title and the instructor's name are **copied** into the certificate when it's issued. If the course is renamed later, or the learner changes their display name, the certificate still shows what was true on the day it was earned (a test checks this). A certificate is a record of a moment.

### The public check page

`/certificates/MRD-…` shows **Verified by Meridian**, the name, course, instructor, date and code. It's what makes a certificate worth sharing: an employer can confirm it in seconds.

It shows **nothing else**: no email, no account id (tested). Only people who have the link see the name, and the learner chooses who gets it.

### When a certificate stops counting

| Event                           | What happens                                                                                                    |
| ------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| The course is refunded          | The certificate is **withdrawn**: the check page says so, and the PDF is no longer available (HTTP 410, "gone") |
| The learner deletes the account | The certificate is **deleted** (it carries their name); the link shows "No certificate found"                   |

---

## 3. The PDF

`lib/certificate-pdf.ts` draws the certificate with **PDFKit**, a free library that writes PDF files from drawing commands: "rectangle here", "text there". A4 landscape is 842 × 595 **points** (1 point = 1/72 inch).

The design reuses the website's: warm off-white background, white card, saffron edge, the Meridian logo drawn as shapes, and the same Plus Jakarta Sans font.

> 🧭 **Decision: PDFKit, not a headless browser**
>
> - **Alternative:** Puppeteer, which renders an HTML page to PDF with a full hidden Chrome.
> - **Why PDFKit:** tiny, fast (a certificate takes milliseconds), no 100+ MB browser to install and run on the server.
> - **Cost:** we position everything ourselves instead of using CSS.

### Fonts for every name

Names aren't only English. The font files come **split by alphabet**: basic Latin, extended Latin (ā, ł, ő…) and Devanagari (Hindi, Marathi…). So the code looks at each character, picks the font that has it, and draws the line as several pieces ("runs") placed side by side.

We tested `Ananya Łukasz Śharma` and `अनन्या शर्मा`. Devanagari letters join in complex ways (न्य, र्मा), and they came out right.

Also handled:

- **Long names shrink** to fit on one line; long course titles wrap onto two centered lines.
- **Ligatures off for Latin text.** Fonts often draw "fi" as one joined shape. The PDF then didn't know that shape means two letters, so copying "certifies" gave "certifes". We turn that off for Latin text, so copying, searching and screen readers get the right words. (Devanagari keeps its joining rules: it needs them.)
- **The font files** come from npm packages (`@fontsource/…`), the official registry, and are free to use.

---

## 4. Analytics

### Aggregations: let the database do the counting

To count learners, completions and revenue, we don't download thousands of records and add them up in JavaScript. We send MongoDB an **aggregation pipeline**: a list of steps it runs inside the database, and only the totals come back.

```js
Enrollment.aggregate([
  { $match: { courseId, status: 'active' } }, // like WHERE
  {
    $group: {
      // like GROUP BY
      _id: null,
      enrollments: { $sum: 1 }, // COUNT(*)
      averageProgress: { $avg: '$percent' }, // AVG(percent)
    },
  },
]);
```

**Drop-off** uses a neat trick, `$unwind`: an enrollment with 7 completed lessons becomes 7 rows, one per lesson. Counting rows per lesson then answers "how many learners completed each lesson?"

**Weeks** use `$dateTrunc` (round each date down to its Monday). Weeks with nobody enrolling still appear as 0, because the server lists the last 12 weeks itself instead of relying on the data.

### What instructors see (Studio → a course → Analytics)

- **Learners** (active in the last 30 days), **completion rate**, **average progress**, **revenue** (after refunds), **rating**, **questions asked**.
- **New learners per week**, for the last 12 weeks.
- **How far learners get**: each lesson's share of learners who completed it. The **biggest drop** (10 points or more) is called out in words: "that lesson may be worth a look." It's the most useful number for improving a course.

Refunded learners don't count as learners. Revenue counts only paid orders, with refunds shown separately. A course nobody has taken yet shows dashes (–), not invented zeros-as-percentages.

### What admins see (Overview)

Accounts (new in the last 30 days), instructors, courses by status, enrollments, completions, certificates, revenue and refunds, reviews, lesson questions, and tutor questions today.

---

## 5. Charts people can read

We followed a charting checklist, and it caught real problems.

**Colour, measured, not guessed.** The brand saffron (#F5B21B) looks great on buttons, but as a bar on white it has only **1.9 : 1** contrast. Thin data marks need at least **3 : 1** to be seen. We ran the palette checker (a small script that computes contrast and lightness) and picked darker steps of the same amber that pass:

| Theme | Chart colour | Result                          |
| ----- | ------------ | ------------------------------- |
| Light | `#B87800`    | passes contrast and lightness   |
| Dark  | `#CC8F0F`    | passes against the dark surface |

They're a design token, `--chart`, next to the other colours.

**Other rules we applied:**

- **One series, so no legend:** the title says what's plotted.
- **Thin bars with 4px rounded ends,** one hairline baseline, no heavy gridlines.
- **Few numbers on the chart:** only the highest and the latest week carry a label. Every other value is in a tooltip (on hover **and** keyboard focus) and in a **"Show as table"** view, so nothing depends on seeing colour or using a mouse.
- **Words beat colour for warnings:** "Biggest drop" is a text label with an icon, not a red bar.
- **One-number facts are stat tiles, not charts.** "Completion rate 50%" doesn't need a pie.

---

## 6. Bugs the browser check caught

| What we saw                         | Cause and fix                                                                                                                                                             |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Revenue showed **"Free"**           | The price formatter turns 0 into "Free" (right for a price tag, wrong for money earned). New `formatMoney` always shows the currency: ₹0                                  |
| Revenue showed **"$0"**             | Two courses saved in Phase 2 still said USD. Revenue now always uses the platform currency (orders are always in rupees), and those two local records were updated to INR |
| "1 certificates", "your 1 learners" | Singular and plural are now chosen by the number                                                                                                                          |

---

## 7. Tests: 173 in total

- **Certificates (7):** readable codes; issued exactly at completion and only once; public check shows nothing private; a real PDF downloads; names frozen at issue time; missing ones issued later; withdrawn after a refund and deleted with the account.
- **Analytics (5):** Monday-based weeks including empty ones; only the instructor or an admin; correct totals, drop-off and revenue (refunds and failed orders handled); honest empty numbers; the admin overview is admin-only.
- **Website and shared code (3):** "biggest drop" detection (2), and money formatting (1).

---

## 8. Check yourself

<details><summary>Why copy names into the certificate instead of linking to the user and course?</summary>
A certificate records a moment. Later renames shouldn't change what was earned.
</details>

<details><summary>Why can't someone guess other people's certificate links?</summary>
Codes are random from about 850 billion possibilities, made with a secure random generator.
</details>

<details><summary>What does `$unwind` do in the drop-off query?</summary>
It turns one enrollment with many completed lessons into one row per lesson, so counting rows per lesson gives "learners who completed it".
</details>

<details><summary>Why not use the brand saffron for chart bars?</summary>
It's too light on white (1.9:1). Thin data marks need at least 3:1 to be seen, so charts use a darker step of the same hue.
</details>

<details><summary>Why PDFKit instead of turning an HTML page into a PDF?</summary>
It's small and fast, with no hidden browser to run on the server. The cost is positioning things by hand.
</details>

---

## What's next

**Phase 9: quality and launch.** Accessibility and speed checks across the site, security review, real email sending, and deploying Meridian to the internet (with live Razorpay keys, the IP whitelist and the webhook).
