# Phase 2 — The Catalog

> **What this lesson covers:** how courses are stored, how search and filters work from the database to the address bar, how the starter courses were loaded, and the design decisions behind the course pages.
>
> **How to read it:** §1–§2 give the big picture; later sections zoom in. 🧭 boxes explain decisions.

---

## 1. The big picture: the shop window

The catalog is everything a visitor sees **before** they start learning: what courses exist, how to find the right one, and enough detail to decide. It answers three questions:

| Question                       | Page                                                                         |
| ------------------------------ | ---------------------------------------------------------------------------- |
| _What's here?_                 | **Home**: search box, categories, newest courses                             |
| _Which course fits me?_        | **Explore** (`/explore`) and **category pages**: search, filters, sorting    |
| _Is this course right for me?_ | **Course page**: outcomes, curriculum, requirements, description, instructor |

Plus an **instructor page** showing who teaches and what else they teach.

**What exists now:** three genuine starter courses, written for Meridian, with 28 lessons in total (articles and quizzes):

| Course                                        | Category        | Lessons                |
| --------------------------------------------- | --------------- | ---------------------- |
| How the Web Works                             | Web Development | 7 articles + 3 quizzes |
| Study Smarter: Evidence-Based Learning Habits | Personal Growth | 6 articles + 3 quizzes |
| Visual Design Fundamentals                    | Design          | 6 articles + 3 quizzes |

They have **no invented reviews, ratings or learner counts**. Ratings appear on a course card only once real reviews exist (Phase 6).

**Not yet:** taking a course. The course page says "Enrollment opens soon" because the lesson player is built in the next phase (§9 explains why we show it this way).

---

## 2. The map: what was added

```
packages/shared/src/catalog.ts     Course/category shapes, search rules, formatting helpers

apps/api/src/
├─ models/category.model.ts        a subject area (name, color, icon)
├─ models/course.model.ts          a course, with sections INSIDE it, and ready-made stats
├─ models/lesson.model.ts          one lesson: article, quiz or video (answers hidden)
├─ modules/catalog/                GET /categories, /courses, /courses/:slug, /instructors/:id
├─ seed/                           the starter courses, written as data
└─ scripts/seed.ts                 npm run seed: loads them into the database

apps/web/src/
├─ features/catalog/               data hooks, address-bar parsing, home sections
├─ components/course/              CourseCard, generated CourseCover, category colors
├─ components/ui/markdown.tsx      safe formatted text
├─ layouts/ContentLayout.tsx       public pages in the right frame for each visitor
└─ pages/catalog/                  Explore, Category, Course, Instructor pages
```

---

## 3. Storing courses: three collections, two key decisions

```
categories ──< courses ──< lessons
                 │
                 └─ sections: [ { title, lessonIds: [...] } ]   ← inside the course
```

### Decision 1: sections inside the course, lessons in their own collection

> 🧭 **Decision: embed sections, reference lessons**
>
> - **The MongoDB question:** related data can be **embedded** (stored inside another document) or **referenced** (stored separately, linked by ID). It is the most important design question in MongoDB.
> - **Sections are embedded:** they are tiny (a title and a list of lesson IDs), always shown together with the course, and never needed on their own. Embedding means one read gets the whole course outline.
> - **Lessons are referenced:** they can be large (a full article, quiz questions, later a video transcript). Embedding them would make every catalog card load every lesson's text. Separately, they are loaded only when needed.
> - **Rule of thumb:** embed what is small and always read together; reference what is large, grows, or is read on its own.
> - **In an interview:** "I embedded sections in the course because they're small and always read with it, and kept lessons in their own collection because they're large and loaded on demand."

### Decision 2: ready-made numbers on the course

Every course card shows the lesson count and total length. Instead of adding these up from the lessons on every page view, the course stores them in `stats`. `recomputeCourseStats()` refreshes them whenever lessons change. This is **denormalization** (ARCHITECTURE.md §10.4): a little extra work when writing, much less when reading. Reads happen thousands of times more often.

### Indexes: one per common question

| Index                                                                      | Answers                                                                |
| -------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| Text index on title, subtitle, tags, description (weighted 10 / 5 / 5 / 1) | "Which courses mention _typography_?" A match in the title counts most |
| `status + publishedAt`                                                     | "Newest published courses"                                             |
| `status + categoryId + publishedAt`                                        | "Newest courses in Design"                                             |
| `status + stats.enrollmentCount`                                           | "Most popular"                                                         |
| `status + priceCents`                                                      | "Free courses", "cheapest first"                                       |

Without them, MongoDB would read **every** course for every search. That's fine with 3 courses, and very slow with 30,000.

### Quiz answers never leave the server

In the lesson model, `correctOptionIds` has `select: false`: normal queries don't even load it. A test checks that the course page's API response contains no answers and no lesson text.

---

## 4. Loading the starter courses ("seeding")

**Seeding** means filling a database with initial data. The starter courses are written as TypeScript data files (`apps/api/src/seed/courses/`), and `npm run seed -w @meridian/api` loads them.

- **Idempotent:** running it twice changes nothing the second time. It finds each course by its slug and updates it instead of creating a duplicate. A test proves this.
- **Derived, not invented:** reading time is calculated from the word count (about 200 words per minute); quiz time is 45 seconds per question; enrollments and ratings start at zero.
- **"Meridian Team"** is a _system account_: the instructor for the starter courses. Its password is random and never shown, so nobody can sign in as it.

> 🧭 **Decision: course content stored as Markdown**
>
> - **What:** _Markdown_ is a simple text format where `## Heading` becomes a heading and `**bold**` becomes **bold**. Lesson articles and course descriptions are stored this way.
> - **Why:** it is easy to write and review, stays readable as plain text, and later works well with a simple editor in the Instructor Studio.
> - **Safety:** the website displays it with **react-markdown**, which never runs raw HTML found in the text. Content can't inject scripts (XSS), so there is no extra cleaning step to forget.
> - **Alternatives:** storing HTML from a rich-text editor (more formatting control, but needs careful cleaning with a tool like DOMPurify); a block format like Notion's (powerful, much more complex).

---

## 5. The catalog API: following one search

When you open `/explore?q=memory&level=beginner`, this happens:

1. **Website**: reads the address, asks `GET /api/v1/courses?q=memory&level=beginner`.
2. **Validation**: the server checks the parameters with the **same shared rules** the website used (`catalogQuerySchema`). `?level=expert` gets a 400 answer; `?category={"$ne":1}` is rejected by a pattern that allows only lowercase letters, digits and dashes.
3. **Building the filter** (`catalog.service.ts`):
   ```
   { status: 'published', level: 'beginner', $text: { $search: 'memory' } }
   ```
   Note `trusted()` around operators such as `$text`, `$gte` and `$gt`. The database blocks operators by default (Phase 1 lesson §9). These are written by us from validated values, so we mark them safe.
4. **Sorting**: by relevance when searching (MongoDB's text score), otherwise newest first. `_id` is always added last, so courses with equal values keep a stable order between pages.
5. **Paging**: 12 per page with `skip` and `limit`, and the total counted in parallel.
6. **Joining**: `populate()` swaps `instructorId` and `categoryId` for the instructor's name and the category's name and color. It's MongoDB's equivalent of a _join_.
7. **Shaping the answer**: `toSummary()` decides exactly which fields leave the server. Email addresses never do (a test checks the instructor page).

**Only published courses, everywhere.** Every query includes `status: 'published'`. Drafts and courses under review are invisible, even if someone guesses their address.

---

## 6. Search: what it does well, and its limits

MongoDB's **text search** splits text into words, removes common words ("the", "and"), and reduces words to their stem, so _learning_, _learned_ and _learn_ all match. Matches in titles score higher thanks to the weights.

**Limits (honest):** it matches whole words only. _typo_ won't find _typography_, and misspellings find nothing. That's acceptable for a young catalog. At scale, a dedicated search engine (MongoDB Atlas Search or Meilisearch) adds typo tolerance, partial matching and "did you mean". Because all search goes through one service function, switching later changes one file.

---

## 7. The website side

### 7.1 The address bar holds the filters

> 🧭 **Decision: keep search and filters in the URL**
>
> - **What:** choosing "Beginner" changes the address to `/explore?level=beginner`. The page reads its filters **from** the address.
> - **Why:** results can be bookmarked and shared; **Back** undoes a filter as people expect; refreshing keeps your place; and there's a single source of truth for the filters.
> - **Alternative:** keeping filters only in component state is simpler, but they vanish on refresh, and links can't be shared.
> - **In an interview:** "Filter state lives in the URL search params, validated with the same Zod schema as the API, so the view is shareable, bookmarkable and Back-button friendly."

Each parameter is checked **separately** (`parseCatalogParams`): an old link with one bad value (`?level=expert&price=free`) still works, ignoring only the bad part.

### 7.2 Smooth results

- **Debouncing:** the search box waits until you stop typing for 350 ms before searching, instead of sending a request on every key press.
- **`keepPreviousData`:** while new results load, the old ones stay visible (slightly faded) instead of flashing to empty.
- **Live count:** "3 courses" sits in an `aria-live` region, so screen-reader users hear the result count change.
- **Four states**, designed on purpose: loading (skeleton cards), error (with "Try again"), empty ("No courses match", with a button to clear everything), and results.

### 7.3 One page, two frames

`ContentLayout` shows Explore and the course pages inside the **sidebar frame** for signed-in people, and inside the **public frame** for visitors. Same page, the right surroundings. A visitor gets "Sign up"; a learner keeps their sidebar.

### 7.4 Generated covers

> 🧭 **Decision: generate cover art instead of using stock photos**
>
> - **What:** until an instructor uploads a cover, `CourseCover` draws an abstract pattern (horizon arcs crossed by "meridian" lines) in the category's colors. The pattern is calculated from the course's slug, so each course always gets the same, unique cover.
> - **Why:** your design brief asked for imagery that feels like a curated collection, not random stock photos. Generated covers are consistent, load instantly (no image file), look right in light and dark mode, and work offline.
> - **Alternatives:** stock photos (inconsistent, licensing to check); AI-generated images (possible later, needs storage and review).

### 7.5 Accessible building blocks

- A **course card** is a single link with a real heading inside: one tab stop per card, a large click target, and screen readers can jump from course to course by heading.
- **Filters** are real radio buttons in `fieldset`/`legend` groups, so they work with the keyboard (arrow keys) and announce "Level, Beginner, selected".
- The **curriculum** sections are buttons with `aria-expanded`, so screen readers announce "expanded" or "collapsed".
- **Category colors** were each measured for contrast in both themes (all between 4.85 and 10.7 to 1, above the 4.5 minimum).

---

## 8. The course page layout

On large screens: the details on the left, the price card on the right, staying in view as you scroll (`position: sticky`). On phones: header, then the price card, then the details, because the most important action should come early.

This is done with a CSS grid whose items are placed differently per screen size, in the same HTML order. The first version used a fixed negative margin to line the card up with the title. It looked right, but would have broken the moment the title wrapped to another line. A layout that depends on a guessed number is fragile, so it was rebuilt before it could break.

---

## 9. Honest design choices

- **"Enrollment opens soon."** The course page can't let people enroll yet, because there is no player to learn in. A button that does nothing would break our "every button works" rule, and hiding the action entirely would be confusing. So the button is visibly disabled and the reason is written underneath, with a working alternative: create a free account now.
- **Ratings appear only when real.** The card's star rating is drawn only if `ratingCount > 0`.
- **Categories without courses** don't appear on the home page: they would be dead ends.
- **Filter counts were removed.** The category filter first showed "Design (1)". But that number ignored the other filters, so it could say "1" while showing 0 results. A number that is sometimes wrong is worse than no number.

---

## 10. Problems we hit, and how they were solved

**1. "Clear all" didn't clear everything (a stale closure).**
After pressing _Clear search and filters_, the "Paid" filter came back. The search box updates the address after a 350 ms delay, and that delayed function still held an **old copy** of the address from an earlier render. When it ran, it wrote the old filters back. This kind of bug is called a **stale closure**: a function "closes over" values from the moment it was created and keeps using them after they've changed.
_First fix (didn't work):_ React Router's "updater" form of `setSearchParams`. It turned out that it too receives the address from the last render, a known limitation.
_Real fix:_ read the **live** address from `window.location.search` at the moment of updating.
_Lesson:_ delayed code (timers, debouncing) must read current values when it runs, not values captured earlier. Testing in the real browser caught what reading the code didn't.

**2. Pages opened scrolled down.**
On a fresh page load, React Router gives every page the same key ("default"), so it restored the **previous** page's scroll position.
_Fix:_ one scroll manager for the whole app (`AppRoot.tsx`) that uses the address as the key for fresh loads. Tested: new page → top; Back → previous position.

**3. Content accuracy.**
While writing the courses, I replaced a real-world IP address (which can change) with the official addresses reserved for documentation, and renamed a course that shared its title with a well-known existing course.

---

## 11. Tests: 72 in total

- **Shared (12):** price and duration formatting, reading time, Explore parameter rules.
- **API (45):** the 31 from Phase 1, plus 14 catalog tests: seeding twice creates no duplicates; no invented ratings; category counts; newest-first order; every filter; search ranking; unknown category → empty list; invalid parameters → 400; drafts never listed or shown; the curriculum outline; **no lesson text or quiz answers in the response**; private emails never exposed; learners without courses have no public page.
- **Website (15):** the 13 from Phase 1, plus address-bar parsing and writing.

Then a full pass in the browser: home, search, filters, empty state, clearing, course page, category page, instructor page, the signed-in frame, and phone layout with the filter panel. The temporary test account was deleted.

---

## 12. Check yourself

<details><summary>When do you embed data in MongoDB, and when do you reference it?</summary>
Embed what is small and always read together with its parent (sections in a course). Reference what is large, grows without limit, or is read on its own (lessons).
</details>

<details><summary>Why store lessonCount on the course instead of counting lessons each time?</summary>
Cards are read far more often than lessons change. Storing the number (denormalization) makes every read cheap; we recompute it whenever lessons change.
</details>

<details><summary>Why put the Explore filters in the URL?</summary>
Shareable links, working Back button, survives refresh, single source of truth. The same shared schema validates them in the browser and on the server.
</details>

<details><summary>What is a stale closure? Give the example from this phase.</summary>
A function that keeps using values captured when it was created. The delayed search update used an old copy of the address and wrote old filters back. The fix: read the live value when the function runs.
</details>

<details><summary>How do we make sure quiz answers can't be read in the browser?</summary>
The answers are excluded from queries by default (select: false), the course API sends only lesson outlines, a test checks the response, and in the next phase answers will be checked on the server.
</details>

<details><summary>What are the limits of MongoDB text search, and what would you use at scale?</summary>
Whole words only, no typo tolerance or partial matches. At scale: Atlas Search or Meilisearch. Search lives in one service function, so it's a contained change.
</details>

---

## 13. What's next: Phase 3, Learning

The course page's button becomes real: **free enrollment**, the **course player** for articles and quizzes (answers checked on the server, with explanations), **progress** that's saved as you go, **My Learning** with "continue where you left off", notes and learning streaks.
