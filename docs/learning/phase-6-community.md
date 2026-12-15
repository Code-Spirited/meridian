# Phase 6 — Community: reviews, wishlist, Q&A and notifications

> **What this lesson covers:** how people talk to each other on Meridian. Honest reviews, saving courses for later, asking questions under a lesson, and being told when something happens. Along the way: ready-made counters, "who may do what" rules, optimistic updates, polling, and what happens to someone's posts when they delete their account.

---

## 1. The big picture

Until now, every learner was alone with the course. This phase connects people:

```
 Learner ──► ★ Review ─────────────► Course rating (on every card)
    │                                     ▲
    │                                     └── Instructor replies ──► 🔔 "Teo replied to your review"
    │
    ├──► ♡ Wishlist (private list of saved courses)
    │
    └──► ? Question under a lesson ──► 🔔 instructor: "New question"
                    │
                    └── answers (instructor's are highlighted) ──► 🔔 asker: "Your question was answered"

 Admin approves / rejects a course ──► 🔔 instructor
```

Four new collections (MongoDB's word for a table): `reviews`, `wishlistitems`, `questions` + `answers`, and `notifications`.

---

## 2. Reviews that can be trusted

Fake reviews are the fastest way to lose trust (ARCHITECTURE.md §3, "Honest data"). Our rules, all checked **on the server**:

| Rule                                                    | Why                                                                    |
| ------------------------------------------------------- | ---------------------------------------------------------------------- |
| You must be enrolled                                    | Only people who took the course can judge it                           |
| You must have done **20%** of it (`REVIEW_MIN_PERCENT`) | Stops "rate after one minute" reviews; someone who finished counts too |
| Instructors can't review their own course               | Obvious conflict of interest                                           |
| **One review per person per course**                    | A unique index on (user, course); writing again _updates_ your review  |
| A refund removes your review                            | A review must be backed by an enrollment you kept                      |

A new course shows **"No reviews yet"**, never invented stars.

### The rating is a ready-made copy

Every course card shows the average rating. Instead of calculating it from all reviews on every page view, we store `stats.ratingAvg` and `stats.ratingCount` on the course and **recalculate them whenever a review is added, changed or deleted** (`refreshCourseRating`).

We recalculate from scratch (a MongoDB **aggregation**: a query that groups and computes, like `AVG()` in SQL) instead of adjusting the old number with maths. It's slightly slower, but always exactly right, even after deletes or a crash halfway through.

> 🧭 **Decision: denormalized rating, recalculated on write**
>
> - **What:** "denormalized" means storing a copy of data that could be computed (the average) next to other data (the course).
> - **Essential?** Optional at our size, essential at scale: ratings are read thousands of times for every one time they change.
> - **Without it:** each catalog page would run one aggregation per course.
> - **Alternatives:** compute on every read (simple, slow at scale); adjust the average with maths (fast, can drift if anything goes wrong).
> - **In an interview:** "Reads vastly outnumber writes for ratings, so I store the average on the course and recompute it from the reviews whenever one changes."

**Instructor replies** are public and one per review. The first reply sends the reviewer a notification.

**"Highest rated"** is now a sort option on Explore. Courses with no rating come last.

---

## 3. Wishlist, and a change to the plan

The architecture plan said: store the wishlist as a list inside the user record (`users.wishlist: [courseId]`). We changed that to its **own small collection**, `wishlistitems`, with one document per saved course.

> 🧭 **Decision: wishlist as its own collection**
>
> - **Why:** the user record is loaded on **every** request (to check who you are), so it should stay small. A separate collection also records _when_ each course was saved ("most recent first").
> - **Without it:** an ever-growing list loaded with every request.
> - **Alternatives:** an array in the user record (fine for small, bounded lists).
> - **In an interview:** "I keep unbounded or independently queried lists out of the user document; a separate collection with a unique compound index gives idempotent add/remove and ordering."

### Optimistic updates: the heart feels instant

When you tap ♡, the heart fills **immediately**, and the request runs in the background. If the server says no, the heart goes back and a message explains. This is called an **optimistic update**: we assume success because it almost always happens.

In `useToggleWishlist`: `onMutate` changes the cached list right away and remembers the old one; `onError` puts the old one back; `onSettled` re-fetches the truth from the server.

We **never** do this for payments: there, you must see the real result.

### A button inside a link is invalid

A course card is one big link. The heart is a button. Putting a button **inside** a link is invalid HTML (one click would mean two things, and screen readers get confused). So the heart is a **sibling** laid on top of the card with `position: absolute`.

---

## 4. Lesson Q&A

Under every lesson there's now **Questions & answers**, shared by everyone taking the course.

- **Who can take part:** the same door as the lesson itself: enrolled learners, the course's instructor, and admins. Everyone else gets `403 NOT_ENROLLED`. The server also checks that the lesson really belongs to that course.
- **Instructor answers are highlighted.** The server decides `isInstructor`, never the browser. (A test sends `isInstructor: false` from the instructor and checks the server ignores it.)
- **Deleting:** you can delete your own posts. The instructor and admins can delete any post in their course (this is called **moderation**).
- **Ready-made counters again:** `answerCount` and `hasInstructorAnswer` are stored on the question, so lists and the inbox don't count answers every time.

**The instructor's inbox** (Studio → Learner questions) lists questions across all their courses, with "Needs your answer" first. Clicking one opens the **lesson itself** with that question open (`?question=…` in the address), so the instructor sees exactly what the learner saw.

---

## 5. Notifications

Something happens → a small document goes into `notifications` for the person who should know:

| Event                           | Who is told    |
| ------------------------------- | -------------- |
| A new question on your course   | The instructor |
| An answer to your question      | The asker      |
| A reply to your review          | The reviewer   |
| Your course approved / rejected | The instructor |

Each notification has a **link** inside the app. Opening it marks it as read.

**Two safety rules:**

1. **Sending a notification never breaks the action.** If saving it fails, we log it and carry on: the answer was still posted.
2. **Old notifications delete themselves after 90 days.** MongoDB does this with a **TTL index** (TTL means "time to live"): an index that tells the database to remove documents once a date field is old enough. No clean-up job needed.

### Polling: how the bell finds out

The bell asks the server for news **once a minute**, and again whenever you come back to the tab. This is called **polling**.

> 🧭 **Decision: polling instead of a live connection**
>
> - **Why:** simple, works everywhere, needs nothing extra on the server. A minute's delay is fine for "your question was answered".
> - **Alternatives:** **WebSockets** (a connection that stays open, so the server can push news instantly) or **Server-Sent Events** (a one-way stream from server to browser). Better for chat or live dashboards, but more moving parts (connections to keep alive, more server memory, harder with several servers).
> - **In an interview:** "For low-urgency notifications I poll every 60 seconds and on window focus; I'd move to SSE or WebSockets if we needed real-time features like chat."

The notifications answer is sent with `Cache-Control: no-store`, so no browser or proxy ever shows an old count.

---

## 6. When someone deletes their account

| Data                    | What happens                                        | Why                                                                  |
| ----------------------- | --------------------------------------------------- | -------------------------------------------------------------------- |
| Reviews                 | **Deleted**, course ratings recalculated            | A review is a personal opinion; it leaves with the person            |
| Wishlist, notifications | **Deleted**                                         | Private to them                                                      |
| Questions and answers   | **Kept, but anonymized**: shown as "Former learner" | Other people's answers would lose their meaning without the question |
| Orders (Phase 5)        | Kept, anonymized                                    | Financial records                                                    |

This was tested twice: by an automated test, and in the browser with two real test accounts.

---

## 7. Abuse protection

Posting reviews, questions and answers has a **rate limit**: 30 posts per 10 minutes per person (`postingLimiter`). Generous for people, a wall for spam scripts. All text has length limits, checked in the shared rules that both the website and the server use.

---

## 8. Small things that make it feel finished

- **Container queries.** The rating summary sits in a narrow column next to the enroll card. Normal "responsive" CSS looks at the **screen** width, so on a wide screen the summary tried to lay out side by side inside a narrow box and squeezed the bars. A **container query** (`@container` in Tailwind) looks at the **box's own** width instead. Found during the browser check.
- **Your review isn't shown twice:** it appears in "Your review" (with edit/delete), and the list below skips it.
- **Star input is real radio buttons**, so it works with arrow keys and screen readers ("4 stars, Very good").
- **"5 minutes ago"** times come from the browser's built-in `Intl.RelativeTimeFormat`, so they're automatically in the person's language.
- **Admin's "Reviews" became "Approvals"** in the sidebar. With learner reviews arriving, two different things called "Reviews" would confuse admins.

---

## 9. Tests: 144 in total

15 new API tests prove the rules above: progress needed to review, one review per person, exact averages after edits and deletes, ratings outside 1–5 rejected, only the instructor replies, instructors can't self-review, wishlist idempotency and hidden unpublished courses, Q&A access, server-decided instructor badge, delete permissions, lessons from other courses rejected, notifications for each event, read/unread only on your own, and the account-deletion rules. Plus a small test for "time ago" wording.

---

## 10. Check yourself

<details><summary>Why recalculate the average from all reviews instead of adjusting it?</summary>
Recalculating is always exactly right, even after deletes or a failure halfway through. Adjusting with maths is faster but can drift.
</details>

<details><summary>Why is the wishlist heart not inside the card's link?</summary>
A button inside a link is invalid HTML: one click would mean two things. The heart is a separate button placed on top.
</details>

<details><summary>Why does the server, not the browser, decide if an answer is from the instructor?</summary>
Anything the browser sends can be faked. The server knows who is signed in and who teaches the course.
</details>

<details><summary>Why keep questions when someone deletes their account?</summary>
Other people's answers would be meaningless without the question. We remove the link to the person instead.
</details>

<details><summary>When would you replace polling with WebSockets?</summary>
When updates must be instant, like chat or live collaboration. For "your question was answered", a minute's delay is fine.
</details>

---

## What's next

**Phase 7: the AI tutor.** Inside each lesson, ask a question in your own words and get an answer based on that lesson's content. It will use Gemini, with Groq as a backup if Gemini is busy or out of free credits.
