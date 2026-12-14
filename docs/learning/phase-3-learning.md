# Phase 3 — Learning

> **What this lesson covers:** how a learner joins a course, how the lesson player decides what you may see, how progress, quizzes and streaks work, and why the important decisions all happen on the server.
>
> **How to read it:** §1–§2 give the big picture. Later sections zoom in. 🧭 boxes explain decisions.

---

## 1. The big picture: from "interested" to "finished"

```
Course page ──Enroll──▶ Player (lesson 1) ──Complete──▶ lesson 2 … ──Pass final quiz──▶ 🎉 Finished
     ▲                                                                                  │
     └──────────── My Learning: "Continue: Status codes · 60%" ◀─────────────────────────┘
```

**What you can do now:**

- **Preview** a course's free lessons without an account (lesson 1 of each starter course).
- **Enroll for free** with one click. You land straight in the right lesson.
- Learn in the **course player**: a focused full-screen layout, with the curriculum beside the lesson (on phones, behind a "Contents" button).
- **Read** article lessons and mark them complete; the player moves you on automatically.
- **Take quizzes** that are graded on the server, with an explanation for every answer, and retry as often as you like.
- Keep **private notes** on any lesson.
- **My Learning**: your streak, lessons completed, time learned, courses completed, a "Continue learning" card, and all your courses with progress.
- **Finish** a course and get a calm celebration.

---

## 2. The map: what was added

```
packages/shared/src/learning.ts         Shapes: enrollment, player lesson, quiz result, notes, stats

apps/api/src/
├─ models/enrollment.model.ts           who may learn what, plus progress (unique per user + course)
├─ models/quiz-attempt.model.ts         every submitted quiz
├─ models/note.model.ts                 private notes
├─ models/learning-day.model.ts         one row per learner per active day (for streaks)
├─ lib/time-zone.ts                     "today" in the learner's time zone, streak calculation
└─ modules/learning/                    enroll, player, progress, quizzes, notes, My Learning

apps/web/src/
├─ features/learning/                   data hooks, "where to resume", cards, stat tiles
├─ features/learning/player/            curriculum, quiz, notes, completion dialog
└─ pages/learn/                         PlayerPage, ResumePage, MyLearningPage
```

---

## 3. Enrolling

An **enrollment** is the record that says "this person has access to this course". It also holds a summary of their progress: which lessons are done, the percentage, the last lesson opened, and when they finished.

**One click, one enrollment, even when clicked twice.** Two protections work together:

1. The service uses an **upsert** (_update or insert_): "find this person's enrollment in this course; if none exists, create it; if one exists, change nothing".
2. A **unique index** on (user, course) in MongoDB makes a duplicate impossible, even if two requests arrive at the same millisecond.

The course's `enrollmentCount` goes up **only when a new enrollment is actually created**. A test clicks Enroll twice and checks that the count is 1.

**Paid courses** return `402 Payment Required` ("this course needs to be purchased"). The course page says "Purchasing opens soon" instead of showing a button that can't work. Payments arrive in Phase 5.

---

## 4. Who may open which lesson

Every lesson request is checked on the server, in this order:

| Check                                                   | If it fails                                                             |
| ------------------------------------------------------- | ----------------------------------------------------------------------- |
| Is the course published?                                | 404                                                                     |
| Is this lesson part of **this** course's curriculum?    | 404 (you can't read another course's lesson through this one's address) |
| Are you enrolled, **or** is this a free-preview lesson? | 403 `NOT_ENROLLED`, and the player shows an "Enroll for free" panel     |

The answer also says **how** you're seeing it: `access: "enrolled"` (progress is saved) or `access: "preview"` (you can read and even try the quiz, but nothing is saved).

> 📘 **Learn — the website can't be trusted, so the server decides.** The website hides locked lessons and shows a lock icon, but that's only for comfort. Someone could change the website's code in their own browser. The real protection is the API refusing to send the lesson. This is the same idea as the guards in Phase 1.

---

## 5. Progress: one source of truth

When you complete a lesson, the server:

1. **Atomically** adds the lesson to `completedLessonIds` with `$addToSet` ("add to the list, unless it's already there"). Completing twice is harmless: the minutes and lesson count are added only the first time.
2. Recalculates the **percentage**: completed lessons that are still in the curriculum ÷ all lessons in the curriculum. If an instructor later removes a lesson, progress stays correct.
3. If the percentage just reached 100 and the course wasn't finished before, it sets `completedAt` and answers `courseJustCompleted: true`. That's what makes the celebration appear **once**, never on a re-visit.
4. Records **learning activity** for today (§7).

> 🧭 **Decision: the server calculates progress; the website only displays it**
>
> - **Why:** if the website calculated "60%", a bug or a tampered browser could show wrong numbers, and different devices could disagree. Calculating on the server gives one source of truth, the same on every device.
> - **Trade-off:** each click waits for a short server round trip. We keep it fast by updating the cached progress immediately with the server's answer (`setQueryData`), so the progress bar moves without reloading the page.
> - **In an interview:** "Progress is derived server-side from completed lesson IDs against the current curriculum, so it's consistent across devices and robust to curriculum changes."

**Quizzes complete themselves.** A quiz lesson can't be marked complete by hand (`QUIZ_NOT_PASSED`): you complete it by passing it.

**"Continue where you left off."** When you open a lesson, the player tells the server (`POST …/visit`), and the enrollment remembers `lastLessonId`. "Continue" goes to that lesson if it's unfinished, otherwise to the next unfinished one, wrapping around to earlier gaps. The same rule exists on both sides: the API uses it for My Learning, and the website uses it for `/learn/:slug`. Both are tested.

---

## 6. Quizzes: graded on the server

1. The player shows the questions. The **correct answers are not in what the browser receives**, and a test checks this.
2. You answer and press **Check my answers**. The answers go to the server.
3. The server loads the answers (they're hidden from every other query with `select: false`) and grades:
   - single-answer: correct if you chose the right option;
   - multiple-answer: correct only if you chose **exactly** the right set, no more and no fewer (tested).
4. Score = correct ÷ total. **Pass** at the course's pass mark (70%).
5. The attempt is saved. If you passed, the lesson is completed (§5).
6. The answer comes back with, for every question: right or wrong, the correct option(s), and the **explanation**.

> 🧭 **Decision: reveal correct answers after an attempt**
>
> - **Why:** these quizzes exist to help people learn, not to certify them. Retrieval practice works best when you get **feedback right after trying** (it's in the _Study Smarter_ course!). Hiding answers would make the quizzes less useful.
> - **Trade-off:** someone could retry with the revealed answers. For a learning check, that's fine: the explanations still teach. If Meridian later adds graded exams for certificates, those would use a different rule: limited attempts, shuffled options, answers revealed only at the end.
> - **Alternative:** show only right/wrong, never the correct answer (more exam-like, less helpful).

**Accessibility in the quiz:** each question is a `fieldset` with real radio buttons or checkboxes. "Choose all that apply" tells people when several answers are allowed. After checking, keyboard and screen-reader focus moves to the score, so you hear "Passed: 100%" straight away. Right and wrong are shown with **words and icons** ("Correct answer", "Your answer"), not color alone.

---

## 7. Streaks and time zones

A **streak** counts the days in a row on which you learned something (completed a lesson or tried a quiz).

The hard part is **"what is today?"** For a learner in Mumbai, 11 pm on Monday is still Monday. On a server running in UTC (the world's reference time), it's already 5:30 pm, still Monday. But 1 am Tuesday in Mumbai is Monday evening in UTC. If the server used its own clock, a late-night learner's streak would break for no reason.

So:

1. The website sends the learner's time zone with every request (`X-Time-Zone: Asia/Kolkata`), read from the browser's `Intl` settings.
2. The server checks that it's a real time zone (unknown values fall back to UTC).
3. Activity is stored per **local calendar day** in `learningDays` (`"2026-12-13"`).
4. The current streak counts back from **today or yesterday**: your streak isn't broken until a whole day passes without learning. The longest streak is also kept.

These rules are tested with real time zones, including a moment that falls on different dates in London and Kolkata.

**"Time learned"** adds up the length of the lessons you completed. It's an **estimate**, and the interface says so ("Estimated from lesson lengths"). Measuring real reading time would need tracking every scroll and pause: invasive, and not much more accurate.

> 🧭 **Decision: motivation without pressure**
>
> - **What:** the streak appears quietly on My Learning and as a small badge on Home. No guilt messages, no "you'll lose your streak!" pop-ups, no notifications pushing you back.
> - **Why:** your design brief asked for a premium, calm product, and learning research favors steady, self-directed practice over anxiety. Duolingo-style pressure works for some people and drives others away.
> - **Alternative:** stronger gamification (badges, leaderboards, reminders). Possible later as an **opt-in** setting.

---

## 8. Notes

Notes are private: every note query includes your user ID, so nobody can read, change or delete someone else's note, even by guessing its ID (the API answers 404, revealing nothing). You need to be enrolled to take notes. There's a limit of 100 notes per lesson to protect the database from abuse. Video timestamps on notes arrive with video in Phase 4.

---

## 9. The player, piece by piece

| Part                          | What it does                                                           | Why                                                                        |
| ----------------------------- | ---------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| Top bar                       | Back to course, progress %, "Contents" (smaller screens), theme switch | Only what's needed while learning (design principle: learning comes first) |
| Lesson header                 | Section, "Lesson 3 of 10", length, title                               | You always know where you are                                              |
| Preview banner / locked panel | Explains what you're seeing and offers "Enroll for free"               | No dead ends                                                               |
| Article / quiz                | The lesson itself, in a comfortable reading width                      | Focus                                                                      |
| Complete card                 | "Complete and continue" moves you to the next lesson                   | Fewer clicks to keep going                                                 |
| Previous / Next               | Always visible, with titles that shorten when needed                   | Easy navigation                                                            |
| Notes                         | Below the lesson                                                       | Available, but never in the way                                            |
| Curriculum                    | Beside the lesson on large screens, a side panel on small ones         | Reference design 3                                                         |

**Focus management:** when a new lesson opens, focus moves to its title. Keyboard and screen-reader users start reading at the top of the new lesson instead of being left on the link they clicked. A "Skip to lesson" link jumps past the top bar.

**`key` instead of reset code:** each quiz gets `key={lessonId}`. When the lesson changes, React throws the old quiz away and creates a fresh one, so there are no stale answers. The first version reset its state inside an effect instead; React's code checker flagged that as an anti-pattern (an extra render, and a moment of stale state), and `key` is the idiomatic fix.

---

## 10. Problems we hit, and how they were solved

**1. A learner could be mistaken for a visitor after 15 minutes (a bug from Phase 1).**
The access cookie was set to disappear after 15 minutes, the same moment its token expired. After that, the browser simply stopped sending it, and the API couldn't tell "expired" from "never signed in". On a free-preview lesson, an enrolled learner would suddenly have been treated as a visitor.
_Fix (two parts):_

- The cookie now lives as long as the session. The **token inside** still expires after 15 minutes, so security is unchanged, but the server now sees "expired" and asks the website to refresh.
- The website also tries one quiet refresh when the API says "not signed in", before concluding that you are.

_Lesson:_ "cookie lifetime" and "token lifetime" are two different things. This came up while designing the optional-sign-in endpoints, before any user hit it.

**2. Previous/Next links collided** on medium screens when titles were long. They now share the row in two equal halves, and long titles shorten with "…".

**3. React code checker findings.** One counter was changed while drawing the list (a "variable reassigned after render" error), and one quiz reset was done in an effect. Both were replaced with the idiomatic patterns: precomputed numbers, and `key`.

---

## 11. Tests: 96 in total

- **API (64):** 19 new tests (15 learning tests and 4 streak and time-zone tests). The learning tests check: enrolling requires sign-in and happens once; paid courses refuse enrollment; visitors see only previews; quiz answers never sent; another course's lesson rejected; completing twice counts once; quizzes can't be completed by hand; "continue" goes to the right lesson; finishing all 10 lessons announces completion exactly once; streak and stats in a real time zone; multiple-answer questions need exactly the right set; notes are private; deleting an account removes all learning data and corrects the enrollment count. Plus streak and time-zone unit tests.
- **Website (20):** including the "where to resume" rules.
- **Shared (12).**

In the browser: preview as a visitor, the locked lesson, enrolling from the course page, completing an article, failing and then passing a quiz, saving a note, My Learning, the dashboard, finishing the course with the celebration, and the phone layout. The test account and all its learning data were deleted afterwards (enrollment counts back to 0).

---

## 12. Check yourself

<details><summary>How do we make sure double-clicking "Enroll" creates only one enrollment?</summary>
An upsert that only inserts when nothing exists, backed by a unique index on (user, course). The count increases only when a new document was actually created.
</details>

<details><summary>Why is the quiz graded on the server?</summary>
If the browser had the answers, anyone could read them with developer tools, and a modified browser could report a fake pass. The server holds the answers and decides.
</details>

<details><summary>Why does the website send the learner's time zone?</summary>
"Today" depends on where you are. Streaks are counted per local calendar day; with the server's clock, late-night learners would lose streaks they actually kept.
</details>

<details><summary>What's the difference between the access cookie's lifetime and the access token's lifetime?</summary>
The cookie is how long the browser keeps sending it; the token's own expiry is how long the server accepts it. Keeping the cookie lets the server recognize "expired" and trigger a refresh, while the token still expires every 15 minutes.
</details>

<details><summary>Why does the celebration appear only once?</summary>
The server sets completedAt the first time progress reaches 100% and reports courseJustCompleted only at that moment.
</details>

---

## 13. What's next: Phase 4, the Instructor Studio

Instructors build their own courses: course details, sections and lessons, a Markdown article editor, a quiz builder, **video uploads** with captions and a video player that remembers your position, profile photos, "Become an instructor", and the admin review queue that publishes courses.
