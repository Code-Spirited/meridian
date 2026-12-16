# Meridian — Design & Technical Architecture

> **Meridian** is the working name of our online learning platform (you can rename it later by changing one setting).
>
> This document is two things at once:
>
> 1. **The plan** we build from.
> 2. **A guided lesson** for you. It starts with the big picture and zooms in step by step. Every new term is explained right where it first appears.
>
> **How to read it**
>
> - 🧭 **Decision** boxes explain an important choice: what it is, why we made it, whether it is _essential_ (the system cannot work without it) or _optional_ (it makes the system better), what would happen without it, what the alternatives are, and a short answer you could give in an interview.
> - 📘 **Learn** boxes explain a concept, using this project as the example.
>
> You don't need to understand everything at once. Parts 1–2 give the overall picture. Later parts add detail, and we will return to each section when we build that part.

---

## Contents

**Part 1 — The big picture**

1. [What we are building and for whom](#1-what-we-are-building-and-for-whom)
2. [The whole system in one picture](#2-the-whole-system-in-one-picture)
3. [Following one click through the system](#3-following-one-click-through-the-system)

**Part 2 — The product** 4. [Features in version 1](#4-features-in-version-1) 5. [User journeys](#5-user-journeys) 6. [Pages and navigation](#6-pages-and-navigation)

**Part 3 — The look and feel** 7. [Design system](#7-design-system) 8. [Light and dark mode](#8-light-and-dark-mode)

**Part 4 — The technology** 9. [Technology choices and the reasons behind them](#9-technology-choices-and-the-reasons-behind-them)

**Part 5 — Zooming in** 10. [The database](#10-the-database) 11. [The backend](#11-the-backend) 12. [The frontend](#12-the-frontend) 13. [Key features in depth](#13-key-features-in-depth)

**Part 6 — Quality** 14. [Security](#14-security) 15. [Accessibility and performance](#15-accessibility-and-performance) 16. [Testing](#16-testing)

**Part 7 — Getting it built** 17. [Folder structure](#17-folder-structure) 18. [Build plan](#18-build-plan) 19. [What you will need to set up](#19-what-you-will-need-to-set-up) 20. [Limitations and room to grow](#20-limitations-and-room-to-grow)

---

# Part 1 — The big picture

## 1. What we are building and for whom

**In one sentence:** Meridian is a website where people find, buy and take online courses, where experts publish courses, and where a small team keeps the quality high.

It is similar to Udemy or Coursera, but with a calmer, more premium design: less noise, more focus on learning.

**Three kinds of users.** In software, the kinds of users are called **roles**. A role decides what a person is allowed to see and do.

| Role                      | Who they are                                                       | What they need most                                                                                          |
| ------------------------- | ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------ |
| **Learner**               | Adults learning a skill, often on a phone, often in short sessions | Find the right course fast, continue where they stopped, see real progress, get help when stuck              |
| **Instructor**            | Experts who teach                                                  | A simple course builder, video upload, quiz builder, insight into how learners do, a way to answer questions |
| **Admin** (administrator) | The platform team                                                  | Approve courses before they go public, manage users and categories, see orders and refunds                   |

One person can have more than one role. For example, an instructor can also take other people's courses.

**Five principles behind every decision:**

1. **Every element has a job.** If something does not help the user, it is removed.
2. **Learning comes first.** Inside a lesson, the interface steps back and lets the content lead.
3. **Honest data.** No fake reviews, fake learner counts or fake countdown timers. A new course simply says "No reviews yet". Fake signals may look good for a week, but they destroy trust, and trust is what a learning platform sells.
4. **Accessible from day one.** _Accessibility_ means people with disabilities can use the site too: for example, people who use only a keyboard, who use a _screen reader_ (software that reads the page aloud for blind users), or who need captions. Adding this at the end is expensive and usually incomplete, so we build it in from the start.
5. **Every button works.** If a feature is not built, it is not shown.

---

## 2. The whole system in one picture

Every website like this has three main parts. A restaurant is a good comparison:

| Part                                           | Restaurant comparison                                       | In Meridian                                                                                                                                                      |
| ---------------------------------------------- | ----------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Frontend**: what runs in the user's browser  | The dining room and menu: what guests see and touch         | Pages, buttons, the video player. Built with **React**.                                                                                                          |
| **Backend**: a program running on a server     | The kitchen: takes orders, follows the rules, prepares food | Checks logins, enforces rules ("only enrolled learners can watch this video"), talks to the database and other services. Built with **Node.js** and **Express**. |
| **Database**: where data is stored permanently | The pantry: everything stored in an organized way           | Users, courses, lessons, progress, orders. We use **MongoDB**.                                                                                                   |

A **server** is simply a computer that waits for requests and answers them. During development, your own computer acts as the server.

Guests never walk into the pantry. In the same way, **the browser never talks to the database directly**. It always asks the backend, and the backend decides what is allowed. This single rule is the foundation of the site's security.

The backend also talks to a few **external services**, meaning companies whose systems we use instead of building our own:

```
               ┌────────────────────────────┐
               │  BROWSER  (frontend: React) │   what the user sees
               └─────────────┬──────────────┘
                             │  requests and answers over HTTPS
               ┌─────────────▼──────────────┐
               │  API SERVER (backend:       │   rules and security
               │  Node.js + Express)          │
               └──┬──────┬───────┬──────┬───┘
                  │      │       │      │
          ┌───────▼┐ ┌───▼────┐ ┌▼─────┐ ┌▼───────────┐ ┌────────┐
          │MongoDB │ │ File   │ │Razor-│ │ Gemini AI  │ │ Email  │
          │database│ │storage │ │(pay- │ │ (Groq as   │ │ sender │
          └────────┘ │(videos)│ │ments)│ │  backup)   │ └────────┘
                     └────────┘ └──────┘ └────────────┘
```

- **HTTPS** is the secure, encrypted way browsers and servers talk to each other (the padlock in the address bar).
- **API** stands for _Application Programming Interface_. Here it means the list of addresses the frontend can call on the backend, such as "give me the course list" or "mark this lesson complete". People often call the backend "the API server" for this reason.
- **Razorpay** handles payments (cards, UPI, net banking). **Gemini** (from Google) and **Groq** provide the AI that powers the tutor. The email sender delivers messages like "verify your email".

> 📘 **Learn — what "MERN" means.** **M**ongoDB (database) + **E**xpress (backend framework) + **R**eact (frontend library) + **N**ode.js (the program that runs JavaScript on a server). The appeal of MERN is that **one language is used everywhere**, so the same person can work on every layer. We use **TypeScript**, which is JavaScript with extra safety checks (explained in §9).

---

## 3. Following one click through the system

Let's follow a single action from start to finish: a learner clicks **Mark complete** under a lesson. This one example touches every layer, so it is the best way to see how the parts fit together.

1. **Browser (frontend).** The learner clicks. The React code sends a **request** (a message to the backend) to the address `/api/v1/progress/lessons/abc123/complete`. The browser automatically attaches the learner's **login cookie**. A _cookie_ is a small piece of data the browser stores for a website and sends back with each request. Here it proves who the learner is.
2. **Backend: the checkpoints.** The request passes through **middleware**: small functions that run one after another before the main code, like security checks at an airport. They check:
   - Is the login cookie valid? → if not, the answer is "please log in".
   - Is the request well-formed? → if not, "invalid request".
   - Is this person sending too many requests? → if so, "slow down".
3. **Backend: the work.** The **controller** (the code that handles this specific address) hands the job to a **service** (the code that holds the business rules). The service:
   - confirms the learner is enrolled in this course;
   - records the lesson as complete;
   - recalculates the course percentage;
   - updates the learner's streak (days in a row with learning);
   - issues a certificate if this was the final lesson.
4. **Database.** The service reads and writes data in MongoDB through **models** (definitions of what each kind of data looks like).
5. **Response.** The backend replies with a **response** in **JSON** (a simple text format for data, like `{ "percent": 43 }`).
6. **Browser again.** React updates the progress bar instantly, and refreshes the "My Learning" page data in the background so it is also correct.

All of this takes a fraction of a second. Every feature of the platform follows this same pattern: **browser → checkpoints → business rules → database → response → updated screen**. Once you understand this one flow, you understand the skeleton of the whole system.

---

# Part 2 — The product

## 4. Features in version 1

_Version 1_ (often "v1") means the first complete release. Deciding what is **in** and **out** of v1 is called _scoping_. Good scoping is one of the most important product skills: a smaller product that works perfectly beats a big one that half-works.

### For everyone (no login needed)

- Home page; course catalog with search, filters and sorting; category pages
- Course page: what you will learn, curriculum (the list of sections and lessons), instructor, reviews, free preview lessons
- Instructor profile pages
- Certificate check page (anyone can confirm a certificate is real)
- **One-click light/dark mode switch** (see §8)

### Accounts

- Sign up, log in, log out, email verification, forgot/reset password
- Profile and settings: name, photo, short bio, change password, delete account

### Learners

- Join free courses with one click; buy paid courses through **Razorpay** (in _test mode_ while we develop: no real money moves)
- **My Learning** dashboard: continue where you stopped, progress per course, learning streak, minutes learned
- **Course player** (the screen where you take lessons) with three lesson types:
  - **Video**: our own player with speed control, captions, keyboard shortcuts, picture-in-picture (a small floating video window), fullscreen, and resume where you stopped
  - **Article**: a well-formatted reading lesson with text, code examples and images
  - **Quiz**: questions with instant feedback and an explanation for each answer
- Downloadable lesson resources (for example PDF worksheets)
- **Q&A** under each lesson: ask questions, get answers; instructor answers are highlighted
- **AI tutor** inside each lesson: ask questions in your own words, answered from that lesson's content
- Personal **notes**, linked to the exact moment in a video
- Wishlist (save a course for later)
- Reviews and star ratings, only after real progress in the course
- **Certificate** (PDF) when a course is completed
- In-app notifications (for example "Your question was answered")

### Instructors — "Instructor Studio"

- Create and edit courses: details, cover image, sections and lessons; reorder by drag-and-drop
- Upload videos, captions and resources; build quizzes
- Submit a course for review and see the admin's feedback
- Analytics (numbers that show how the course performs): enrollments, revenue, completion rate, rating, and _drop-off_ per lesson (where learners stop)
- Answer learner questions; reply to reviews

### Admins

- Review queue: approve or reject courses, with a reason
- Manage users: change roles, suspend accounts
- Manage categories
- Orders and refunds
- Platform overview: users, enrollments, revenue

### Deliberately left out of v1

| Feature                                       | Why it waits                                                                  | What we do instead                                                              |
| --------------------------------------------- | ----------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| "Log in with Google"                          | Needs a Google Cloud project and review; adds a second login system to secure | Email and password login, which everyone can use                                |
| Subscriptions ("all courses for $X a month")  | Recurring billing, cancellations and failed payments add a lot of complexity  | One-time purchase per course. The data design leaves room to add subscriptions. |
| Coupons                                       | Nice to have, not core                                                        | Easy to add later                                                               |
| Automatic instructor payouts (Razorpay Route) | Requires business verification for every instructor                           | Earnings are calculated and shown; payouts are done manually                    |
| Live classes, coding playgrounds, mobile apps | Each is a large project of its own                                            | Possible future phases                                                          |
| Adaptive video streaming                      | Needs a paid video service                                                    | Videos are streamed as normal video files (see §20)                             |

---

## 5. User journeys

A **user journey** is the full path a person takes to reach a goal. We design every screen to make these paths short, and we test each one from start to finish before calling the work done.

**J1 — From first visit to first lesson (free course)**
Home → search "python" → filter _Beginner_ → course page → watch a free preview → **Enroll for free** → (create an account if needed; afterwards you return to the same course automatically) → the course player opens at lesson 1.

_Why "return automatically"?_ Every extra step loses people. If sign-up dropped the learner back on the home page, many would never find the course again.

**J2 — Buying a course**
Course page → **Buy for ₹499** → log in → Razorpay's secure payment window opens on the page → pay → "You're enrolled" → start learning.

Behind the scenes, Razorpay gives the browser a **signature** that only Razorpay can create (with our secret key). Our server checks it, and confirms the payment with Razorpay, before giving access. Why not simply trust the browser saying "I paid"? Because anyone can send that message without paying. A signed **webhook** (a message Razorpay sends straight to our server) acts as a safety net.

**J3 — Coming back the next day**
Log in → **My Learning** shows "Continue: Lesson 7 — Functions · 4 min left" → one click → the video resumes at the exact second.

**J4 — Getting stuck**
In a lesson → **Ask the tutor** → "Why do we use return here?" → an answer based on this lesson → still unsure → post in **Q&A** → the instructor answers → the learner gets a notification.

**J5 — Finishing a course**
Last lesson complete → a calm celebration screen → certificate created → download the PDF or share its check link → invitation to leave a review.

**J6 — An instructor publishes a course**
Profile → **Teach on Meridian** → Studio → **New course** → details, sections, lessons, videos → preview as a learner → **Submit for review** → an admin approves → the course goes live → the instructor is notified.

**J7 — An admin reviews a course**
Admin → Review queue → open the course → check it → **Approve**, or **Reject** with a reason the instructor can act on.

---

## 6. Pages and navigation

**Information architecture** means how pages are organized and connected, so people always know where they are and how to get where they want. Good information architecture is invisible: people simply never feel lost.

### Two frames: one for visitors, one for signed-in users

The **frame** (also called the _app shell_ or _layout_) is the part that stays the same around every page: the navigation, search and account controls. Meridian has two frames.

**1. Public frame — for visitors who are not logged in.** A simple top bar:

`Logo · Explore · Search · ☀/☾ · Log in · Sign up`

**2. App frame — for signed-in users.** Inspired by your reference designs: a **sidebar** (a vertical menu on the left) and a slim top bar.

```
┌──────────┬──────────────────────────────────────────────────┐
│  LOGO    │  [ Search courses…            ]     🔔   (avatar) │
│          ├──────────────────────────────────────────────────┤
│ ⌂ Home   │                                                  │
│ ◎ Explore│                 PAGE CONTENT                     │
│ ▤ My     │                                                  │
│   Learning                                                  │
│ ♡ Wishlist                                                  │
│ ◇ Certif-│                                                  │
│   icates │                                                  │
│ ──────── │                                                  │
│ ✎ Studio │  (instructors)                                   │
│ ⚙ Admin  │  (admins)                                        │
│          │                                                  │
│ ☀/☾ Theme│                                                  │
│ ⇥ Log out│                                                  │
└──────────┴──────────────────────────────────────────────────┘
```

- The active page is marked by a warm tinted background and a short colored bar on its left edge, so you always know where you are.
- **Studio** and **Admin** appear only for people who have those roles. People never see links they cannot use.
- The **theme switch** sits at the bottom of the sidebar, always visible, as in your second reference.
- The avatar menu holds rarely used items: Profile · Purchases · Settings · Log out.
- **Tablets:** the sidebar shrinks to icons only (with labels shown on hover and to screen readers), like your first reference.
- **Phones:** the sidebar becomes a **bottom tab bar** with the four most-used items (Home, Explore, My Learning, Profile), placed where thumbs naturally reach. The theme switch moves to the top bar.

> 🧭 **Decision: a sidebar for signed-in users, a top bar for visitors**
>
> - **Why:** a visitor's goal is to look around and decide, so a light top bar keeps the focus on the content. A signed-in learner uses Meridian like a tool and returns often. A sidebar has room for more destinations (My Learning, Wishlist, Certificates, Studio, Admin) without crowding, keeps them in the same place on every page, and grows naturally when we add sections later.
> - **Essential or optional?** Optional: one top bar for everyone would work. For a product with three roles and many sections, the sidebar is clearer.
> - **Without it:** the top bar would fill up, or many pages would hide inside the avatar menu, where people don't find them.
> - **Alternatives:** a top bar only (as on Coursera); a sidebar for everyone.
> - **In an interview:** "The public pages are for browsing, so they use a light top bar; the signed-in experience is a daily-use tool with role-based sections, so it uses a persistent sidebar that collapses to icons on tablet and a bottom tab bar on mobile."

_Why are navigation lists so short?_ Navigation space is valuable. Each extra item makes the others harder to find. Things people use daily get a place in it; things used rarely live in the avatar menu.

### Page map

The **URL** is the address in the browser's address bar. Each page has its own URL, so people can bookmark it, share it, and use the Back button. In URLs below, `:slug` means "a value goes here". A **slug** is the readable part of an address, like `python-basics` in `/courses/python-basics`.

```
PUBLIC
/                              Home
/explore                       Catalog (search, filters, sort)
/categories/:slug              One category
/courses/:slug                 Course page
/instructors/:id               Instructor profile
/certificates/:code            Certificate check
/login  /signup  /forgot-password  /reset-password  /verify-email

LEARNER (login needed)
/learn                         My Learning
/learn/:courseSlug/:lessonId   Course player
/wishlist  /certificates  /purchases  /notifications
/settings/profile  /settings/account
/checkout/success  /checkout/cancel

INSTRUCTOR
/studio                        Studio home
/studio/courses/new
/studio/courses/:id/edit       Tabs: Details · Curriculum · Pricing · Preview
/studio/courses/:id/analytics
/studio/questions

ADMIN
/admin                         Overview
/admin/reviews  /admin/users  /admin/categories  /admin/orders
```

### The course player layout

Based on your third reference design:

```
┌────────────────────────────────────────────────────────────────┐
│ ← Back   Course title               42% ▓▓▓▓░░░░░   ☀/☾    ✕   │
├──────────────────────────────────────────────┬─────────────────┤
│ ┌──────────────────────────────────────────┐ │ 2 · Basics 18:20│
│ │                                          │ │ ✓ 2.1 Tools 4:10│
│ │              VIDEO                       │ │ ✓ 2.2 Files 3:15│
│ │                        ┌─────────────┐   │ │ ◐ 2.3 Setup 6:32│
│ │                        │ Your note:  │   │ │ ▷ 2.4 Theme 5:01│
│ │                        │ "key idea"  │   │ │                 │
│ │ ━━━━━━━━━●──────▾───────▾──────▾──── │   │ 3 · Layout 22:05│
│ │ ▶  ⏮ ⏭   02:21 / 06:32     ⚙  🔊  ⛶ │   │ ▷ 3.1 …         │
│ └──────────────────────────────────────────┘ │ 🔒 Preview only │
│ Lesson 2.3 · Setting up the project          │                 │
│ by Instructor name        [ Next lesson › ]  │                 │
│ ─────────────────────────────────────────────│                 │
│ Overview · Resources · Notes · Q&A · Tutor   │                 │
│ 📄 worksheet.pdf  1.2 MB   📄 starter.zip …  │                 │
└──────────────────────────────────────────────┴─────────────────┘
```

What we take from your reference, and why each part earns its place:

| Element                                                  | Purpose                                                                                                                                                                                                                                |
| -------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Note markers on the timeline** (▾)                     | Each note you write is linked to a moment in the video. Markers show where your notes are; hovering shows the note; clicking jumps there. This turns notes into a way to navigate the lesson, which is especially useful for revision. |
| **Curriculum grouped by section, with durations**        | You see where you are and how much is left in each section.                                                                                                                                                                            |
| **Status icons** (✓ done, ◐ in progress, ▷ not started)  | Progress at a glance, without reading. Icons are paired with text labels for screen readers.                                                                                                                                           |
| **Small labels** such as _Free preview_ or _Quiz_        | Tell you what to expect before clicking.                                                                                                                                                                                               |
| **Author line and "Next lesson" button under the video** | The next step is always obvious, so you never wonder what to do next.                                                                                                                                                                  |
| **Tabs below the lesson**                                | Extra material is one click away but does not compete with the lesson itself.                                                                                                                                                          |
| **Resources with file type icon and size**               | You know what you're downloading before you click. Locked (🔒) for preview viewers until they enroll.                                                                                                                                  |

What we **leave out** from the reference: "Contact creator" (the Q&A covers this in public, where answers help everyone) and the "Premium" labels (Meridian sells individual courses, not a premium plan).

_Why this layout overall?_ The lesson is the largest element because it is the reason the learner is here. The sidebar navigation is hidden in the player to remove distractions, and replaced by a single "← Back" link. The curriculum stays visible so learners always know where they are. On phones, the curriculum moves into a panel that slides up from the bottom, and the tabs sit under the video.

---

# Part 3 — The look and feel

## 7. Design system

A **design system** is a fixed set of rules and building blocks for the look of the site: colors, fonts, spacing sizes, and ready-made parts such as buttons and cards. Every page is built from these same pieces.

> 🧭 **Decision: build a design system before building pages**
>
> - **Why:** consistency is what makes a site feel premium. When every button, card and gap follows the same rules, the site feels calm and trustworthy. Without rules, each page slowly drifts ("this button is 2px bigger, this gray is slightly different") and the site starts to look amateur.
> - **Essential or optional?** Technically optional: pages work without it. For a premium result, essential.
> - **Without it:** faster at the very start, then slower forever, because every new page needs fresh decisions and old pages need fixing.
> - **Alternatives:** a ready-made UI kit such as Material UI. Faster, but the site would look like thousands of other sites, and customizing it deeply is harder than building our own small set.
> - **In an interview:** "I defined design tokens and a small component library first, so every page stays consistent and changes happen in one place."

The individual values in a design system are called **design tokens**: named values like `color-accent = saffron` or `space-4 = 16px`. Code uses the name, never the raw value. To change the accent color everywhere, we change one token.

### 7.1 What we took from your reference designs

You shared three designs you like. Here is what they have in common, and how each quality shapes Meridian.

| What the references do                                                           | What Meridian does                                                                                                                    |
| -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Warm off-white background, white cards floating on it (ref. 1)                   | Same: a warm paper-like background, white cards with very soft shadows. Dark mode uses the same idea with warm near-black.            |
| Large rounded corners, pill-shaped buttons (ref. 1)                              | Cards with 20px corners, fully rounded buttons. Rounded shapes feel friendly and modern.                                              |
| A warm golden-yellow main button with dark text (ref. 1)                         | Our main accent becomes **saffron** (warm gold), used for the main action on each screen.                                             |
| One dark, highlighted card among light ones (ref. 1)                             | The single most important card on the dashboard (your current course) is dark, so the eye goes there first.                           |
| Small colored bar beside each course title (ref. 1)                              | Each **category** gets its own quiet color, used for that bar and small icons. It helps you recognize a course's subject at a glance. |
| Big course images with clear titles and progress bars with percentages (ref. 2)  | Course cards lead with a 16:9 image; enrolled courses show a progress bar and the exact percentage.                                   |
| Sidebar with clearly marked active item, dark mode switch at the bottom (ref. 2) | The signed-in frame (§6).                                                                                                             |
| A filter like "All courses ▾" above lists (ref. 2)                               | My Learning has a filter: All · In progress · Completed.                                                                              |
| Video timeline markers, grouped curriculum, file list with sizes (ref. 3)        | The course player (§6).                                                                                                               |
| Bookmark icon on course cards (ref. 1)                                           | The wishlist button on every card.                                                                                                    |

**What we deliberately do _not_ copy:**

- **Crossed-out "old" prices** ($150 → $100). This is a well-known sales trick when the "old" price was never real. We only show a crossed-out price if a real, time-limited discount exists, and discounts are not in v1.
- **"Popular in week" badges on every card.** A badge that appears everywhere means nothing. We show "Popular this week" only when it is true, calculated from real enrollments in the last 7 days.
- **Placeholder text** such as "Total Courses Total Courses" or "Lorem ipsum" (dummy Latin text used in mock-ups). Every line on Meridian carries real information.
- **Stats we can't back up**, such as "Upcoming live courses" (we have no live classes). Our dashboard stats are: courses in progress, completed courses, certificates, and your learning streak, all calculated from your real activity.
- **A language/globe button.** Meridian is English-only in v1, so the button would do nothing.

> 🧭 **Decision: take the reference designs' qualities, not their pixels**
>
> - **Why:** a design works because of underlying qualities (warmth, hierarchy, soft depth, clear progress), not because of exact sizes. Taking the qualities lets us fit them to Meridian's real features and our accessibility rules. Copying pixels would also copy their weaknesses, such as placeholder text and fake discounts.
> - **In an interview:** "I analyzed reference designs for their principles — warm neutral surfaces, a single strong accent, clear hierarchy and progress visibility — and adapted them to our features and to WCAG requirements."

### 7.2 Typography (fonts and text styles)

All three references use a single clean **sans-serif** font (letters without the small "feet" that serif fonts like Times New Roman have). We follow them and use one family: **Plus Jakarta Sans**. It is geometric and modern like your references, has slightly rounded shapes that match our rounded cards, and stays very readable at small sizes.

| Use                                        | Size and weight                                |
| ------------------------------------------ | ---------------------------------------------- |
| Page titles ("Good morning, Ana")          | 32–40px, bold, slightly tighter letter spacing |
| Section headings ("Continue learning")     | 22–24px, bold                                  |
| Card and course titles                     | 17–19px, semibold                              |
| Reading text in lessons                    | 17px, regular, line height 1.7                 |
| Interface text                             | 15–16px, regular or medium                     |
| Small details (duration, level, file size) | 13px, medium, softer color                     |

> 🧭 **Decision: one font family instead of two**
>
> - **Why:** the references show that a single, well-chosen family with clear differences in **weight** (thickness: regular, semibold, bold) and size creates a clean hierarchy. One family is also one fewer file to download, so pages load faster.
> - **What changed:** the earlier plan paired an elegant serif (Fraunces) for headings with Inter. Your references are consistently sans-serif, so we follow your taste.
> - **Alternatives:** Inter (more neutral), Manrope, Urbanist, or a serif + sans pair for a more editorial feel.

_Why host the font ourselves?_ The common alternative is loading it from Google Fonts. Hosting it ourselves is slightly faster (no extra connection to another company) and more private (Google does not see every visitor). The font is free and open-source.

Reading text is limited to about 70 characters per line. Longer lines make the eye lose its place when jumping to the next line.

### 7.3 Color

A warm neutral base, **one** main accent (saffron), and one small supporting accent (ember orange). Color shows meaning (this is the main action, this is progress, this succeeded). It is not used for decoration.

| Token                            | Light theme                                | Dark theme                | Used for                                          |
| -------------------------------- | ------------------------------------------ | ------------------------- | ------------------------------------------------- |
| `bg`                             | `#F7F5F1` warm off-white                   | `#121110` warm near-black | Page background                                   |
| `surface`                        | `#FFFFFF`                                  | `#1B1A18`                 | Cards, panels, sidebar                            |
| `ink`                            | `#1B1A17`                                  | `#EEEBE6`                 | Main text                                         |
| `muted`                          | `#6B665E`                                  | `#A39E95`                 | Secondary text                                    |
| `line`                           | `#ECE7DF`                                  | `#2D2A26`                 | Borders, dividers                                 |
| `accent`                         | `#F5B21B` saffron                          | `#F5B21B` saffron         | Main buttons (with dark text), active navigation  |
| `accent-text`                    | `#9A5800` deep amber                       | `#F7C04A` light gold      | Links and accent-colored text                     |
| `ember`                          | `#E2701A`                                  | `#F08A3C`                 | Progress bars, small highlights, notification dot |
| `feature`                        | dark gradient `#1F1D22 → #3A2A1C`          | slightly lighter version  | The one highlighted card (ref. 1)                 |
| `success` / `warning` / `danger` | green / amber / red                        | lighter versions          | Feedback messages only                            |
| Category colors                  | 8 soft colors (sage, sky, lavender, rose…) | brighter versions         | Title bar and icon for each category              |

The `#F5B21B` format is a **hex color code**: a standard way to write a color as numbers.

**Why saffron?** It comes straight from your first reference. Warm gold feels optimistic and energetic, which suits learning, and it is less common than the blue most tech products use, so Meridian looks distinctive. _Why only one main accent?_ When only the most important action on a screen is colored, the eye finds it instantly.

**Why are there two versions of the accent (`accent` and `accent-text`)?** Contrast. Saffron is a light color. As a button **background with dark text** it is excellent, but as **text on white** it would be too pale to read. For text and links in light mode we use a deeper amber that has the same character but enough contrast.

**Measured contrast** (I calculated these; we will also check them automatically in tests):

| Pair                                       | Ratio       | Needed           |
| ------------------------------------------ | ----------- | ---------------- |
| Main text on background (light / dark)     | 16.0 / 15.9 | 4.5              |
| Secondary text on cards (light / dark)     | 5.7 / 6.5   | 4.5              |
| Dark text on a saffron button              | 9.3         | 4.5              |
| Accent text on cards (light / dark)        | 5.6 / 10.4  | 4.5              |
| Ember progress bar on cards (light / dark) | 3.2 / 7.0   | 3.0 (for shapes) |
| White text on the dark feature card        | 16.7        | 4.5              |

_WCAG_ (Web Content Accessibility Guidelines) is the international standard for accessible websites. Level **AA**, which most laws and companies require, asks for a contrast ratio of at least **4.5 to 1** for text and **3 to 1** for important shapes such as progress bars and input borders. The higher the number, the easier it is to read for people with weaker eyesight, in sunlight, or on a cheap screen.

_Why is the progress bar ember and not saffron?_ Saffron on a white card measures only 1.9 to 1, too faint for a shape that carries information. Ember passes.

### 7.4 Spacing, shapes, depth and movement

- **Spacing scale:** 4, 8, 12, 16, 24, 32, 48, 64, 96 pixels, and nothing in between. A fixed scale gives the page a steady visual rhythm. Random spacing is the most common reason a page looks "slightly off". Your references use generous space between cards; so do we.
- **Corners:** 20px on cards, 12px on inputs and small panels, fully rounded (pill) buttons and tags.
- **Depth:** cards are white on the off-white background, with a very soft, wide shadow (like ref. 1). In dark mode, shadows are hard to see, so cards are instead slightly lighter than the background. Strong shadows only on things that float (menus, dialogs).
- **Course images:** always 16:9 (the shape of a widescreen video) with the same corners, so the catalog looks like a curated collection. Instructors upload covers; until they do, a tasteful cover is generated from the category color and the course title, never a random stock photo.
- **Movement (animation):** short fades and slides of 150–250 milliseconds. Long enough to show what changed, short enough to never make anyone wait. If a person has turned on "reduce motion" in their device settings (some people get dizzy from animation), we turn movement off.
- **Icons:** one set, **Lucide**, with thin lines. Mixing icon styles looks careless.

### 7.5 Building blocks (components)

Button (main saffron / secondary / quiet / danger) · text field · dropdown · checkbox · dialog (a box that appears over the page) · menu · tabs · toast (a small message that appears briefly, like "Saved") · tag/pill (small rounded label like "Beginner") · course card · stat card (a number with a label, like "3 courses in progress") · star rating · progress bar · skeleton (gray shapes shown while content loads) · empty state (a friendly message when a list is empty) · accordion (sections that open and close, used for the curriculum) · sidebar · bottom tab bar · theme switch.

### 7.6 The signed-in home page (dashboard)

Combining your first two references:

```
Good morning, Ana                                     🔥 6-day streak

┌──────────── dark feature card ────────────┐ ┌─────────┐ ┌─────────┐
│ CONTINUE LEARNING                          │ │ 3       │ │ 2       │
│ How the Web Works                          │ │ In      │ │ Comple- │
│ Lesson 7 · DNS explained · 4 min left      │ │ progress│ │ ted     │
│ ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ 42%     │ └─────────┘ └─────────┘
│                              [ Resume ▸ ]  │ ┌─────────┐
└────────────────────────────────────────────┘ │ 1 Certi-│
                                               │ ficate  │
My courses                         All ▾       └─────────┘
┌────────┐ ┌────────┐ ┌────────┐
│ image  │ │ image  │ │ image  │   each with title, category bar,
│ title  │ │ title  │ │ title  │   progress bar and percentage
│ ━━ 76% │ │ ━━ 32% │ │ ━━ 46% │
└────────┘ └────────┘ └────────┘

Recommended for you                                  See all ›
(course cards with image, level tag, rating, price, ♡ wishlist)
```

Every number here is real. A brand-new user sees no zeros and empty charts; instead they see a warm welcome and a few recommended starter courses, because a wall of zeros is discouraging.

> 📘 **Learn — components.** A **component** is a reusable piece of interface, like a LEGO brick. We build `CourseCard` once and use it on the home page, the catalog, the wishlist and instructor pages. Improve it once and every page improves.

---

## 8. Light and dark mode

**Requirement:** the site supports a light and a dark theme, with a **one-click switch** that is always visible.

**How it works for the user**

- A sun/moon button is visible on every page: at the bottom of the sidebar for signed-in users, in the top bar for visitors, on phones and in the course player. One click switches the theme with a soft 200ms fade.
- **On the first visit**, the site follows the device's own setting. Phones and computers have a light/dark setting, and the browser tells websites about it. A person who uses dark mode everywhere sees Meridian in dark mode immediately.
- **After a click**, the choice is remembered on that device and wins over the device setting.
- The button has an accessible label ("Switch to dark theme"), so screen-reader users know what it does.

**How it works technically, step by step**

1. All colors in the code use **tokens** (`bg`, `ink`, `accent`…), never fixed colors.
2. Each token has two values: one for light, one for dark. They are stored as **CSS variables**. _CSS_ is the language that styles web pages (colors, sizes, layout). A _CSS variable_ is a named value that can change.
3. The switch adds or removes a `dark` label on the page's top element. When `dark` is present, every token takes its dark value, and the whole page changes at once. No component needs its own dark-mode code.
4. The choice is saved in **localStorage**: a small storage area inside the browser that a website can use to remember things on that device.
5. A tiny script runs **before** the page appears and applies the saved theme. Without it, a dark-mode user would see a brief white flash on every page load. That flash is a common sign of an unpolished site.

> 🧭 **Decision: save the theme in the browser, not in the user's account**
>
> - **Why:** it works for visitors who are not logged in, it is instant, and it needs no server request. Many people also want different themes on different devices (dark on the phone at night, light on the office computer).
> - **Essential or optional?** Remembering the choice is essential for a good experience. Saving it per account is optional.
> - **Without remembering:** people would have to switch again on every visit. That is annoying.
> - **Alternatives:** save it in the user's account so it follows them across devices. Easy to add later if users ask for it.
> - **In an interview:** "Theme is a device preference, so I stored it in localStorage, defaulted to the OS setting with prefers-color-scheme, and applied it in a blocking inline script to prevent a flash of the wrong theme."

**The dark theme is designed, not just inverted.** Pure black backgrounds and pure white text cause glare, so dark surfaces are a warm near-black and text is soft off-white. Saffron buttons keep their dark text in both themes; accent-colored text becomes a lighter gold so it stays readable. Cards show depth by being slightly lighter than the background instead of by shadows, which are almost invisible on dark surfaces. Images keep their colors. Both themes are checked for contrast.

---

# Part 4 — The technology

## 9. Technology choices and the reasons behind them

This is the part interviewers ask about most. For each choice: **what it is**, **why**, **essential or optional**, **what happens without it**, **alternatives**, and a **one-line interview answer**.

Some words used throughout:

- A **library** is ready-made code you call when you need it (React is a library).
- A **framework** gives you a structure and you fill in the parts (Express is a small framework).
- A **package** is any reusable code published for others. **npm** (Node Package Manager) downloads packages into a project.
- **Open-source** means the code is public and free to use.

### 9.1 The core: MongoDB, Express, React, Node.js

> 🧭 **Decision: MERN stack**
>
> - **What:** MongoDB + Express + React + Node.js.
> - **Why:** one language (JavaScript/TypeScript) across the whole system; a very large community, so almost every problem already has a documented solution; very common in job listings; and it fits a learning platform well (content-heavy, flexible data, interactive interface).
> - **Essential?** Some stack is essential; this particular one is a choice.
> - **Alternatives:** **Next.js** (a React framework that combines frontend and backend, popular for websites that need strong Google search ranking); **Django** (Python) or **Ruby on Rails** (Ruby), which include more built-in features but use a second language; **PostgreSQL** instead of MongoDB (see 9.4).
> - **In an interview:** "I chose MERN for a single language across the stack, a mature ecosystem, and a flexible document model that suits nested course content."

### 9.2 TypeScript

> 🧭 **Decision: TypeScript instead of plain JavaScript**
>
> - **What:** JavaScript plus **types**: labels that say what kind of data something is (a number, a text, a course). The editor and a checking tool then warn us when we use data the wrong way, for example passing a price as text instead of a number.
> - **Why:** catches many bugs **before** the code runs; makes code easier to understand (you can see what shape every piece of data has); makes large changes safer. It is the industry standard for professional projects.
> - **Essential?** Optional: the site would work in plain JavaScript.
> - **Without it:** more bugs found only when a user hits them, and harder changes as the project grows.
> - **Alternatives:** plain JavaScript (simpler to start); JavaScript with JSDoc comments (lighter type hints).
> - **In an interview:** "TypeScript gives compile-time safety and self-documenting code; on a project with shared data shapes between client and server it prevents a whole class of bugs."

### 9.3 React and Vite (frontend)

> 🧭 **Decision: React for the interface**
>
> - **What:** a library for building interfaces out of components. You describe what the screen should look like for the current data; React updates the screen efficiently when the data changes.
> - **Why:** the most widely used UI library; huge ecosystem; component model fits a design system perfectly.
> - **Alternatives:** **Vue** (gentler learning curve), **Svelte** (less code, smaller community), **Angular** (very structured, heavier).
> - **In an interview:** "React's component model and ecosystem made it the pragmatic choice for a component-driven design system."

> 🧭 **Decision: a single-page app built with Vite (not Next.js)**
>
> - **What:** in a **single-page application (SPA)**, the browser loads the app once, and after that only data moves between browser and server; pages switch instantly without full reloads. **Vite** is the build tool: during development it shows changes in the browser almost instantly, and for release it packs the code into small, fast files.
> - **Why:** most of Meridian is behind a login (dashboard, player, studio), where an SPA feels fastest and is simplest to build. It also keeps the frontend and backend clearly separated, which makes the architecture easier to learn and explain.
> - **Essential?** A build tool is essential; Vite specifically is a choice.
> - **The trade-off:** public pages (home, course pages) matter for search engines. Google can read SPAs, but **server-side rendering** (building the page's HTML on the server before sending it) is better for search ranking and the very first load.
> - **Alternatives:** **Next.js**, which does server-side rendering. A strong choice for a marketing-heavy site, but it blurs the frontend/backend boundary and adds concepts.
> - **What we do about it:** proper page titles and descriptions on every public page, fast loading, and a _sitemap_ (a list of all public pages for search engines). If search ranking becomes a priority, the public pages can move to server rendering later without changing the backend.
> - **In an interview:** "Most of the product is authenticated and highly interactive, so an SPA was the simpler, faster fit; I handled SEO basics and kept the API separate so public pages could move to SSR later."

**Other frontend tools**

| Tool                      | What it does                                                                                                                                                         | Why                                                                                                                        | Essential?                                                       | Alternatives                                             |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- | -------------------------------------------------------- |
| **React Router**          | Connects URLs to pages (`/courses/python-basics` shows the course page)                                                                                              | Standard for React SPAs                                                                                                    | Essential (some router)                                          | TanStack Router                                          |
| **TanStack Query**        | Fetches data from the API, remembers it (**caching**: keeping a copy so it does not need fetching again), shows loading and error states, refreshes data when needed | Removes a lot of fragile hand-written code; makes the app feel instant when you go back to a page                          | Optional but strongly recommended                                | SWR (similar), Redux Toolkit Query, or hand-written code |
| **React Hook Form + Zod** | Manages forms and checks what users type, with clear error messages                                                                                                  | Fast, accessible forms; the same rules as the backend (see Zod below)                                                      | Optional                                                         | Formik; hand-written forms                               |
| **Tailwind CSS**          | Write styles as short class names directly on elements (`p-4` = padding 16px), connected to our design tokens                                                        | Fast to build with, keeps spacing and colors consistent, no unused styles shipped                                          | Optional (some CSS approach is essential)                        | CSS Modules, styled-components, plain CSS                |
| **Radix UI**              | Unstyled building blocks (dialog, menu, tabs) that already handle keyboard use and screen readers correctly                                                          | Accessibility for complex components is very hard to get right; Radix is well tested. We still style everything ourselves. | Optional, but building these accessibly by hand would take weeks | Headless UI, React Aria                                  |
| **Lucide**                | Icon set                                                                                                                                                             | Clean, consistent, open-source                                                                                             | Optional                                                         | Heroicons, Phosphor                                      |

> 📘 **Learn — "state" and why TanStack Query matters.** **State** is information the interface remembers at a given moment: "the menu is open", "the course list we loaded". There are two kinds. _Interface state_ lives only in the browser (is the menu open?). _Server state_ is a copy of data that really lives in the database (the course list). Server state can become outdated, needs loading and can fail. TanStack Query specializes in server state, so we don't need a big general state-management library such as Redux.

### 9.4 MongoDB and Mongoose (database)

> 🧭 **Decision: MongoDB**
>
> - **What:** a **document database**. It stores data as **documents**: records that look like JSON, for example `{ "title": "Python Basics", "priceCents": 2900 }`. Documents of the same kind are grouped in a **collection** (similar to a table in a spreadsheet).
> - **Why:** course content is naturally **nested** (a course contains sections, which list lessons). Documents store nested data naturally. MongoDB is also the "M" in MERN, and it is already installed and running on your computer.
> - **Essential?** A database is essential; MongoDB is a choice.
> - **Alternatives:** **PostgreSQL**, a **relational database** (data in strict tables linked by relationships). It is excellent at strict rules and complex reports, and a perfectly good choice for this project. Many companies would pick it. We choose MongoDB for its fit with nested content and with the MERN stack.
> - **In an interview:** "Course content is hierarchical and evolves often, which maps well to documents; I used references for the many-to-many relationships like enrollments, and indexes for every common query."

> 🧭 **Decision: Mongoose on top of MongoDB**
>
> - **What:** a library that adds **schemas** to MongoDB. A _schema_ is a definition of what a document must look like: which fields, which types, which rules ("email is required and unique").
> - **Why:** MongoDB itself accepts any shape of data. That flexibility is risky: one typo can save bad data. Mongoose adds structure and validation.
> - **Essential?** Optional (we could use MongoDB's own driver directly).
> - **Alternatives:** the official MongoDB driver plus our own validation; Prisma (supports MongoDB, more popular with SQL databases).

### 9.5 Node.js and Express (backend)

> 🧭 **Decision: Express**
>
> - **What:** a small framework for building web servers in Node.js: it receives requests, sends them through middleware, and routes them to the right code.
> - **Why:** simple, very widely used, and minimal, so every part of the backend is visible and understandable, which is ideal for learning. Express 5 handles errors in modern asynchronous code properly.
> - **Alternatives:** **Fastify** (faster, more built-in structure), **NestJS** (very structured, closer to large-company style, much more to learn), **Hono** (modern and lightweight).
> - **In an interview:** "Express is minimal and battle-tested; I added structure myself with a layered architecture rather than adopting a heavier framework."

### 9.6 Zod and a shared package

> 🧭 **Decision: define validation rules once and share them**
>
> - **What:** **Zod** describes what valid data looks like ("a course title is text of 5 to 120 characters"). We place these rules in a **shared package** used by both the frontend and the backend.
> - **Why:** the frontend checks input so users get instant feedback; the backend **must** check again, because anyone can send requests to a server directly, bypassing our website. Writing the rules once means they can never disagree.
> - **Essential?** Backend validation is essential (security). Sharing the rules is optional, but prevents a common class of bugs.
> - **Alternatives:** Joi or Yup for validation; writing the rules twice.
> - **In an interview:** "Never trust the client, so the server validates everything; sharing Zod schemas between client and server gives one source of truth for data shapes and types."

### 9.7 Monorepo

> 🧭 **Decision: one repository for everything**
>
> - **What:** a **repository** (often "repo") is a project folder whose history is tracked by **Git**, a tool that records every change to the code so you can see who changed what, and go back if needed. A **monorepo** keeps the frontend, backend and shared code together in one repository, as separate **workspaces** (sub-projects).
> - **Why:** one change to shared rules updates both sides at once; one command starts everything; easy to understand as one product.
> - **Essential?** Optional.
> - **Alternatives:** separate repositories for frontend and backend. Common in large teams, but changes that touch both become harder to coordinate.

### 9.8 Login and security tools

| Choice                      | What it does                                                                                                                                                                                  | Why                                                           | Alternatives                                                                 |
| --------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| **argon2**                  | Turns passwords into a **hash** (a scrambled value that cannot be turned back into the password)                                                                                              | Current best-practice algorithm; designed to be slow to guess | bcrypt (older, also acceptable)                                              |
| **JWT in httpOnly cookies** | A **JWT** (JSON Web Token) is a signed piece of text that proves who you are. An **httpOnly cookie** is a cookie that the page's JavaScript cannot read, so malicious scripts cannot steal it | Secure and standard; see §14 for the full design              | Server sessions stored in the database; managed services like Auth0 or Clerk |
| **Helmet**                  | Adds security settings to every response                                                                                                                                                      | One line protects against several common attacks              | Setting the headers manually                                                 |
| **express-rate-limit**      | Limits how many requests one person can make per minute                                                                                                                                       | Stops password guessing and overload                          | Limits at a gateway or CDN in production                                     |

> 🧭 **Decision: build login ourselves instead of using a service like Auth0 or Clerk**
>
> - **Why:** you will learn how authentication really works, which is a very common interview topic. There is no monthly cost and no dependency on another company. We follow well-established patterns rather than inventing our own security.
> - **Trade-off:** we are responsible for getting it right, so it gets extra tests.
> - **Alternatives:** Auth0, Clerk, Firebase Auth: faster to add social logins and extra factors; cost money at scale.

### 9.9 External services

| Need         | Choice                                                     | Why                                                                                                                                                                                                                        | Essential?                   | Alternatives                                                     |
| ------------ | ---------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------- | ---------------------------------------------------------------- |
| Payments     | **Razorpay Standard Checkout**                             | Razorpay hosts the payment window, so card and UPI details never touch our server. Works in India without an invitation, free test mode. (Stripe was the first choice, but it only accepts Indian accounts by invitation.) | Essential for paid courses   | Stripe (invite-only in India), PayPal, Cashfree, PayU            |
| AI tutor     | **Google Gemini**, with **Groq** as a backup               | You already have keys for both; both have free tiers; a backup provider keeps the tutor working if one fails                                                                                                               | Optional feature, high value | Claude or OpenAI APIs (paid), a self-hosted model                |
| Email        | **Nodemailer**                                             | Sends emails through any email account. In development, emails are printed in the server's log, so everything works without an email account                                                                               | Essential for password reset | Services like Resend, Postmark, SendGrid                         |
| File uploads | **Multer**, files saved on disk behind a storage interface | Works with no extra account. The _storage interface_ is a small layer with "save file" and "read file" functions, so we can later switch to cloud storage by changing only that layer                                      | Essential                    | Upload directly to cloud storage (S3, Cloudflare R2, Cloudinary) |
| Certificates | **PDFKit**                                                 | Generates PDF files on the server                                                                                                                                                                                          | Essential for certificates   | Puppeteer (renders HTML to PDF; heavier)                         |

### 9.10 Quality tools

| Tool                                   | What it does                                                | Why                                        |
| -------------------------------------- | ----------------------------------------------------------- | ------------------------------------------ |
| **ESLint**                             | Reads code and warns about likely mistakes and bad patterns | Catches bugs early                         |
| **Prettier**                           | Formats code automatically                                  | Consistent style without discussion        |
| **Vitest, Supertest, Playwright, axe** | Automated tests (see §16)                                   | Proof that features work, and stay working |

---

# Part 5 — Zooming in

## 10. The database

### 10.1 Core ideas

- A **document** is one record (one user, one course).
- A **collection** is a group of documents of the same kind.
- Every document gets a unique **ID**, stored in a field called `_id`.
- A **reference** is one document storing another document's ID, like a page number that points to another chapter. For example, a course stores `instructorId` to point to the user who teaches it.
- An **index** is like the index at the back of a book: it lets the database find things without reading every document. Without indexes, searches get slower and slower as data grows.

**Money is stored in whole cents** (`2900` means $29.00). Computers store decimals like 0.1 imprecisely, which can create rounding errors in money. Whole numbers avoid that completely. This is standard practice in payment systems: Razorpay counts in paise, the smallest rupee unit.

### 10.2 The collections and how they connect

```
users ──< courses (as instructor) ──< lessons
  │          │
  │          ├──< reviews >── users
  │          ├──< questions ──< answers
  │          └──< orders >── users
  │
  └──< enrollments >── courses        (who has access to what)
        └── lessonProgress, quizAttempts, notes, certificates
```

`──<` means "one to many": one course has many lessons. An **enrollment** connects one user to one course and says "this person has access".

### 10.3 Collection details

**users**

```
_id, name, email (unique), passwordHash,
roles: ["learner"] or ["learner","instructor"] or including "admin",
avatarUrl, headline, bio, links,
emailVerifiedAt, status: "active" | "suspended",
wishlist: [courseId],   (built instead as its own `wishlistitems` collection: see docs/learning/phase-6-community.md §3)
stats: { streakDays, longestStreak, lastActiveDate, minutesLearned },
createdAt, updatedAt
```

_Why `passwordHash` and not `password`?_ We never store the real password, only its hash (§9.8).

**sessions**: one per logged-in device

```
_id, userId, refreshTokenHash, deviceInfo, expiresAt
```

Expired sessions are deleted automatically by the database (a _TTL index_: "time to live").

**tokens**: one-time links for email verification and password reset

```
_id, userId, type: "verify-email" | "reset-password", tokenHash, expiresAt
```

**categories**

```
_id, name, slug (unique), description, icon, order
```

**courses**

```
_id, slug (unique), title, subtitle, description,
instructorId → users, categoryId → categories, tags,
level: "beginner" | "intermediate" | "advanced", language,
coverImageUrl, priceCents (0 = free), currency,
outcomes, requirements, audience,
status: "draft" | "in_review" | "published" | "rejected" | "archived",
reviewNote, publishedAt,
sections: [{ _id, title, lessonIds }],
stats: { lessonCount, totalDurationSec, enrollmentCount, ratingAvg, ratingCount }
Indexes: text search on title/subtitle/tags; status + category; status + rating; instructor
```

_Why are sections inside the course but lessons separate?_ Sections are small and always shown together with the course, so keeping them inside is fast and simple. Lessons can be large (article text, quiz questions, transcripts). Storing them separately keeps the course document small, so the catalog loads fast, and a lesson's content is only loaded when someone opens it. This "embed or reference?" question is one of the most important design questions in MongoDB.

**lessons**

```
_id, courseId, sectionId, title, type: "video" | "article" | "quiz",
isPreview (free to watch before enrolling), durationSec,
video: { fileKey, captions: [{ language, fileKey }], transcript },
article: { body },
quiz: { passPercent, questions: [{ prompt, kind: "single" | "multiple",
        options, correctOptionIds, explanation }] },
resources: [{ name, fileKey, sizeBytes }]
```

**enrollments**: access to a course, plus a progress summary

```
_id, userId, courseId, source: "free" | "purchase" | "admin",
orderId, status: "active" | "refunded",
progress: { completedLessonIds, percent, lastLessonId, lastAccessedAt },
completedAt, certificateId
Unique: one enrollment per (user, course)
```

**lessonProgress**: detail per lesson (added in Phase 4 for video positions; in Phase 3, completion lives in the enrollment and quiz scores in `quizAttempts`)

```
_id, userId, courseId, lessonId, positionSec (where to resume), secondsWatched, completedAt
Unique: one per (user, lesson)
```

**quizAttempts**

```
_id, userId, lessonId, answers, scorePercent, passed, createdAt
```

**orders**

```
_id, userId, courseId, amountCents, currency,
status: "pending" | "paid" | "refunded" | "failed",
provider, providerOrderId (unique), providerPaymentId, paidAt, refundedAt
```

**reviews**: `_id, courseId, userId, rating (1–5), body, instructorReply, createdAt`. One per (user, course).

**questions** and **answers** (lesson Q&A): `questions: courseId, lessonId, userId, title, body, answerCount, resolved` · `answers: questionId, userId, body, isInstructor`

**notes**: `userId, lessonId, courseId, body, videoTimeSec`

**certificates**: `code (unique, public), userId, courseId, learnerName, courseTitle, instructorName, issuedAt`
_Why copy the names into the certificate?_ A certificate is a record of a moment. If the course is later renamed, the certificate should still show what was true when it was earned.

**notifications**: `userId, type, title, body, link, readAt, createdAt`

**aiMessages**: `userId, lessonId, role: "user" | "assistant", content, createdAt` (conversation history, also used to apply the daily usage limit)

### 10.4 Two deliberate design choices

> 🧭 **Decision: store some numbers twice ("denormalization")**
>
> - **What:** `courses.stats.ratingAvg` could be calculated from all reviews every time it is needed. Instead, we store a ready-made copy and update it whenever a review is added, changed or deleted.
> - **Why:** the rating is shown on every course card, possibly thousands of times per minute, but it changes rarely. Calculating once on change is far cheaper than calculating on every view.
> - **Cost:** the copy must be kept up to date, which our code handles in one place.
> - **Alternative:** calculate it every time (simpler, but slower as data grows).
> - **In an interview:** "Reads vastly outnumber writes for ratings and counts, so I denormalized them onto the course and update them on write."

> 🧭 **Decision: make important operations safe to repeat ("idempotent")**
>
> - **What:** _idempotent_ means doing something twice gives the same result as doing it once.
> - **Why:** your MongoDB runs as a single server. In this setup, it cannot run **transactions** (a group of changes that either all succeed or all fail together). A payment can also be confirmed twice (by the browser and by the webhook). So instead, we design operations so that repeating them is harmless. Example: the unique `providerOrderId` and an atomic "pending → paid" update guarantee that one payment can never create two enrollments.
> - **Alternative:** run MongoDB as a _replica set_ (several copies of the database), which enables transactions. MongoDB Atlas, the hosted version we would use in production, does this.

---

## 11. The backend

### 11.1 The API: addresses and verbs

The backend offers a **REST API**. _REST_ is a common style for APIs: each kind of data has an address, and a **method** (also called a verb) says what to do with it:

| Method | Meaning                     | Example                                                         |
| ------ | --------------------------- | --------------------------------------------------------------- |
| GET    | read                        | `GET /api/v1/courses?level=beginner` → list of beginner courses |
| POST   | create or perform an action | `POST /api/v1/courses/123/enroll` → enroll                      |
| PATCH  | change part of something    | `PATCH /api/v1/me` → update my profile                          |
| DELETE | remove                      | `DELETE /api/v1/me/wishlist/123`                                |

Every response has a **status code**, a number that says how it went: `200` OK, `201` created, `400` invalid input, `401` not logged in, `403` not allowed, `404` not found, `429` too many requests, `500` server error.

_Why `/v1` in every address?_ If we ever need to change the API in a way that would break older apps, we can create `/v2` while `/v1` keeps working.

**All endpoints, grouped by area** (an _endpoint_ is one address plus one method):

| Area         | Endpoints                                                                                                   |
| ------------ | ----------------------------------------------------------------------------------------------------------- |
| Auth         | sign up, log in, log out, refresh login, verify email, forgot password, reset password, "who am I"          |
| Profile      | update profile, upload photo, change password, delete account, become an instructor, public instructor page |
| Catalog      | categories, course list (search, filters, sort, pages), one course, its reviews, recommendations            |
| Learning     | enroll (free), my enrollments, player data, one lesson                                                      |
| Progress     | save video position, mark complete, submit quiz                                                             |
| Media        | stream video, captions, resources (all check access first)                                                  |
| Payments     | start checkout, verify payment, Razorpay webhook, my orders                                                 |
| Community    | reviews, lesson questions and answers, notes, wishlist, notifications                                       |
| AI           | ask the tutor (the answer streams in word by word)                                                          |
| Certificates | check by code, download PDF                                                                                 |
| Studio       | courses, sections, lessons, uploads, reorder, submit for review, analytics, questions inbox                 |
| Admin        | review queue, users, categories, orders and refunds, overview numbers                                       |

### 11.2 How the backend code is organized: layers

```
request
   │
   ▼
routes        which address goes to which controller, and which checks run first
   │
middleware    login check · role check · input check · rate limit
   │
controller    reads the request, calls a service, sends the response (kept thin)
   │
service       the business rules: "enroll", "complete lesson", "issue certificate"
   │
model         the data shape, saved to and loaded from MongoDB
```

Beside these, a `lib` folder holds **adapters**: small wrappers around outside services (storage, email, Razorpay, AI, PDF).

> 🧭 **Decision: a layered architecture**
>
> - **Why:** each layer has one job, so code is easy to find, test and change. Business rules live only in services, so the same rule ("is this person enrolled?") is written once and used everywhere. And because outside services sit behind adapters, switching from Gemini to another AI provider changes one file.
> - **Essential?** Optional: you could put everything in one file per route. That works for tiny projects and becomes chaos for a project this size.
> - **Alternatives:** "fat controllers" (logic inside controllers, simpler but messy); a heavier pattern such as hexagonal architecture (more separation, more ceremony).
> - **In an interview:** "Routes, middleware, thin controllers, services holding business logic, and models — plus adapters for third-party services — so logic is testable in isolation and providers are swappable."

We also group code **by feature** (`auth`, `courses`, `learning`, `payments`…) rather than by type. Everything about payments sits in one folder, so a change to payments happens in one place.

### 11.3 Errors

Every error comes back in the same shape:

```json
{ "error": { "code": "NOT_ENROLLED", "message": "Enroll in this course to watch this lesson." } }
```

The `code` lets the frontend react correctly (for example, show an "Enroll" button). The `message` is written for humans. Unexpected errors are logged in detail on the server, but the user sees only a calm, general message, because detailed error messages can reveal information useful to attackers.

### 11.4 Configuration

Settings such as the database address and secret keys live in **environment variables**: settings given to the program from outside its code, kept in a file called `.env` that is **never** saved into Git. A `.env.example` file lists which settings exist, without the secret values. The server checks all settings when it starts and refuses to start if something required is missing, so mistakes show up immediately, not hours later.

---

## 12. The frontend

### 12.1 How it is organized

```
app shell       the frame around every page: top bar, theme, notifications, page routes
   │
pages           one per URL (Explore, Course, Player, Studio…)
   │
features        everything for one area together: its components, data calls, forms
   │
ui components   the design system: Button, Dialog, Tabs, CourseCard…
   │
api client      one place that talks to the backend
```

_Why one API client?_ Every request goes through one function that adds shared behavior: attaching the login, handling "your login expired" by refreshing it silently, and turning errors into friendly messages. Without it, each page would repeat this logic, with small differences and bugs.

### 12.2 Loading, empty and error states

Every screen that shows data is designed in four versions: **loading** (skeleton shapes, not a spinning wheel, so the layout does not jump), **empty** (a helpful message and next step, such as "You haven't enrolled yet — explore courses"), **error** (what went wrong and a "Try again" button), and **success** (the data). Designing all four is a large part of what separates a professional product from a demo.

### 12.3 Fast feedback ("optimistic updates")

For actions that almost always succeed, like adding to the wishlist, the screen updates **immediately**, and the request is sent in the background. If it fails, the change is undone and a message explains why. This makes the interface feel instant. We do not do this for important actions like payments, where the user must see the real result.

---

## 13. Key features in depth

### Search and discovery

- MongoDB's built-in **text search** ranks courses by how well they match the search words.
- Filters: category, level, free or paid, minimum rating, length, language. Filters are stored **in the URL** (`/explore?level=beginner&price=free`), so results can be shared and the Back button works.
- Sort by: best match, highest rated, most popular, newest, price.
- **Recommendations** ("Because you're learning Python…") use clear rules: same category and shared tags as your courses, ranked by rating. _Why not AI?_ Simple rules are predictable, fast, free and easy to explain. AI-based recommendations need a lot of usage data to beat simple rules, and a new platform does not have that data yet.

### Video player

- Built on the browser's own video element, with our own controls so it matches the design and works well with a keyboard.
- Speed (0.5× to 2×), captions, volume, fullscreen, picture-in-picture, keyboard shortcuts (Space or K: play/pause · J/L: back/forward 10 seconds · ←/→: 5 seconds · F: fullscreen · C: captions · M: mute).
- Captions use **WebVTT**, the standard text format for video subtitles on the web.
- The position is saved every 10 seconds and when you leave the page, so you resume exactly where you stopped.
- A lesson is marked complete automatically when you have watched 90%. _Why not 100%?_ Many people stop during the closing seconds; requiring 100% would feel unfair.
- Videos are sent in pieces (**HTTP range requests**: the browser asks for "bytes 5,000,000 to 6,000,000"), so you can jump to any point without downloading the whole file. Every piece is sent only after checking that you have access.

### Progress and motivation

- Course progress = completed lessons ÷ all lessons.
- **Streak** = days in a row with learning. It is shown quietly on My Learning. No guilt-inducing notifications: motivation should support learning, not create anxiety.
- Minutes learned, completed courses, certificates. A calm completion screen when you finish.

### Quizzes

- Single-answer and multiple-answer questions; instant feedback and an explanation for each.
- The instructor sets the pass mark (70% by default). Learners can retry; the best score counts.
- **Answers are checked on the server.** The correct answers are never sent to the browser in advance. Otherwise anyone could find them with the browser's developer tools.

### AI tutor

1. The learner types a question in the **Tutor** tab.
2. The server prepares three things for the AI: **instructions** ("You are a patient tutor for this lesson. If the lesson does not cover the question, say so."), the **lesson's own content** (article text or video transcript, plus course and section titles), and the **recent conversation**.
3. The answer is **streamed**: sent piece by piece as the AI writes it, so the first words appear within a second.
4. Gemini is tried first. If it fails or its free limit is reached, Groq answers instead. If both fail, the learner sees a clear message suggesting the Q&A.
5. A daily limit per learner protects the free quota. Enrolled learners get the full limit; signed-in people can try it on free preview lessons with a lower limit. (Built as: sign-in required, so no IP tracking of anonymous visitors; see docs/learning/phase-7-ai-tutor.md §6.)
6. The interface notes that AI answers can contain mistakes.

> 📘 **Learn — grounding.** An AI language model knows a lot but can confidently make things up (this is called _hallucination_). Giving it the lesson text and telling it to stay within that text keeps answers relevant and much more accurate. This technique is called **grounding**.

> 🧭 **Decision: the AI is called from the backend, never from the browser**
>
> - **Why:** calling the AI requires a secret API key. Anything sent to the browser can be read by anyone, so the key would be stolen within days. The backend also checks enrollment and applies usage limits.
> - **Essential?** Essential. There is no safe alternative for a secret key.

### Payments

1. The learner clicks **Buy**. Our server creates an **order** with status `pending` and a matching _Razorpay order_ (with the price from our database).
2. Razorpay's payment window opens on our page. Card and UPI details go to Razorpay only.
3. Razorpay hands the browser a **signature**; our server verifies it with our secret key, confirms the payment with Razorpay's API, marks the order `paid` and creates the enrollment. A signed **webhook** does the same if the browser never reports back.
4. The learner returns to our success page, which waits a moment for the enrollment and then opens the course.
5. **Refunds:** an admin clicks Refund → Razorpay returns the money → the enrollment becomes `refunded` and access is removed.
6. While we develop, Razorpay is in **test mode**: no real money, with Razorpay's test cards and test UPI IDs.

### Certificates

Issued automatically when all lessons are complete and all quizzes passed. The PDF shows learner name, course, instructor, date and a verification code. The public page `/certificates/:code` confirms that a certificate is genuine, which is what makes a certificate worth sharing with employers.

### Instructor analytics

Built from real data: enrollments over time, revenue, average progress, completion rate, rating, and **lesson drop-off** (how many learners reach each lesson). Drop-off is the most useful number for an instructor: a sudden drop shows exactly which lesson needs improvement.

### Course quality workflow

`draft` → instructor submits → `in_review` → admin **approves** → `published`; or admin **rejects** with a reason → back to draft. Before submitting, the system checks the basics: at least one section, at least three lessons, a cover image, a description and learning outcomes. _Why review at all?_ Quality is what makes a premium platform different from a pile of uploads.

---

# Part 6 — Quality

## 14. Security

Security is not one feature; it is a set of protections, each against a specific risk.

| Risk                                                                 | Our protection                                                                                                                                                                                                                                                                                 |
| -------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Stolen passwords                                                     | Passwords stored only as argon2 hashes. Login attempts are limited per minute.                                                                                                                                                                                                                 |
| Stolen login                                                         | Login tokens kept in httpOnly cookies that page scripts cannot read. The **access token** lasts 15 minutes. A **refresh token** (30 days) quietly gets a new access token; it is replaced with a new one on every use ("rotation") and stored only as a hash. Logging out deletes the session. |
| Another website acting as you (**CSRF**: cross-site request forgery) | Cookies are set to `SameSite=Lax` (browsers don't send them on most requests from other sites), and the server checks where each request comes from (its _Origin_).                                                                                                                            |
| Harmful input                                                        | Every request is checked by Zod; unexpected fields are rejected; database queries are protected against **injection** (tricking the database with specially shaped input).                                                                                                                     |
| Harmful scripts in content (**XSS**: cross-site scripting)           | Article content is cleaned with **DOMPurify** (removes anything that could run code). React also escapes text by default.                                                                                                                                                                      |
| Watching paid content without paying                                 | Every lesson, video piece, resource and tutor request checks enrollment on the server.                                                                                                                                                                                                         |
| Fake payment confirmations                                           | Only payments with a valid Razorpay signature, confirmed with Razorpay's API, create paid enrollments.                                                                                                                                                                                         |
| Overload or abuse                                                    | Request limits per person; size and type limits on uploads.                                                                                                                                                                                                                                    |
| Common web attacks                                                   | Helmet adds protective settings, including a **Content Security Policy** (a list of where the page may load scripts and images from).                                                                                                                                                          |
| Secret keys leaking                                                  | Keys live only in `.env`, never in Git and never sent to the browser.                                                                                                                                                                                                                          |
| Using someone else's powers                                          | Every Studio and Admin action checks the **role** and the **ownership** (an instructor can edit only their own courses).                                                                                                                                                                       |

> 🧭 **Decision: short access token + rotating refresh token**
>
> - **Why:** if an access token is ever stolen, it is useless within 15 minutes. The refresh token keeps people logged in for weeks without asking for the password, and rotating it means a stolen copy is detected the moment both copies are used.
> - **Simpler alternative:** one long-lived token (simpler, but a stolen token works for weeks), or classic server sessions (very secure; needs a database lookup on every request).
> - **In an interview:** "Short-lived access JWTs plus rotating, hashed refresh tokens in httpOnly SameSite cookies, which balances security, revocation and user convenience."

---

## 15. Accessibility and performance

**Accessibility (target: WCAG 2.2, level AA)**

- Everything works with a keyboard alone, with a clearly visible **focus outline** (the ring that shows which element the keyboard is on), and a "Skip to content" link.
- Correct headings, labels and page regions, so screen readers can describe and navigate the page.
- Captions on videos; transcripts shown under videos when available.
- Meaning is never shown by color alone (an error also has an icon and text).
- Text can be enlarged to 200% without breaking the layout; "reduce motion" is respected.
- Automated checks with **axe** (a tool that scans a page for accessibility problems) run in our browser tests.

**Performance**

- **Code splitting:** the browser downloads only the code for the current part of the site. Studio and Admin code is never downloaded by learners who don't use it.
- **Lazy loading** of images (loaded only when about to appear on screen); uploaded covers converted to **WebP**, a modern image format that is much smaller than JPEG.
- Skeleton loading states; cached data shows instantly when you go back to a page.
- On the server: indexes for every common search, lists split into pages, responses **compressed** (squeezed smaller for transfer).
- Target: on a normal connection, the main content of the home page appears in under 2.5 seconds. That is Google's "good" threshold for _Largest Contentful Paint_, the moment the biggest visible element has loaded.

---

## 16. Testing

**Automated tests** are small programs that use our code and check the result. They are like a checklist that runs itself in seconds. When we change something later, they tell us immediately if something else broke. Without tests, every change risks quietly breaking a feature that worked yesterday.

| Level                | What it checks                                                         | Tool                             | Example                                                                 |
| -------------------- | ---------------------------------------------------------------------- | -------------------------------- | ----------------------------------------------------------------------- |
| **Unit**             | One small piece of logic alone                                         | Vitest                           | "Progress is 50% when 2 of 4 lessons are done"                          |
| **API**              | The backend through real requests, with a temporary in-memory database | Supertest, mongodb-memory-server | "A learner who isn't enrolled gets 403 for a paid video"                |
| **Component**        | One interface piece                                                    | Vitest + Testing Library         | "The quiz shows the explanation after answering"                        |
| **End-to-end (E2E)** | Whole user journeys in a real browser, as a user would do them         | Playwright + axe                 | Journeys J1–J7 on desktop and phone sizes, with accessibility checks    |
| **Payments**         | Signed payments and webhooks, including duplicates and forgeries       | Vitest with real HMAC signatures | "One payment creates exactly one enrollment, even when confirmed twice" |

_Why several levels?_ Unit tests are fast and pinpoint problems precisely, but don't prove the parts work together. End-to-end tests prove the real journeys work, but are slower. Professional teams use many small tests and fewer large ones (often drawn as a "testing pyramid").

Before any phase is called finished: all tests pass, and I walk through the main journeys by hand in the browser, in both light and dark mode, and at desktop and phone sizes.

---

# Part 7 — Getting it built

## 17. Folder structure

```
meridian/
├─ apps/
│  ├─ web/                    FRONTEND (React)
│  │  └─ src/
│  │     ├─ app/              app shell, routes, theme, providers
│  │     ├─ components/ui/    design system (Button, Dialog, ThemeToggle…)
│  │     ├─ components/       shared pieces (CourseCard, RatingStars…)
│  │     ├─ features/         one folder per area: auth, catalog, course,
│  │     │                    player, learning, studio, admin, tutor…
│  │     ├─ lib/              API client, helpers
│  │     └─ styles/           design tokens (light and dark), global styles
│  └─ api/                    BACKEND (Express)
│     └─ src/
│        ├─ config/           settings from .env, checked at start-up
│        ├─ models/           Mongoose schemas
│        ├─ modules/          one folder per area: auth, courses, learning,
│        │                    payments, studio, admin, ai… (routes,
│        │                    controller, service and tests together)
│        ├─ middleware/       login, roles, validation, limits, errors
│        ├─ lib/              adapters: storage, email, razorpay, ai, pdf
│        └─ scripts/          starter content, create an admin
├─ packages/
│  └─ shared/                 Zod rules and types used by both apps
├─ e2e/                       browser tests of user journeys
├─ docs/                      this document, setup and operations guides
├─ storage/                   uploaded files during development (not in Git)
├─ .env.example               list of required settings (no secret values)
└─ package.json               commands to run everything: dev, test, build
```

---

## 18. Build plan

We build in phases. Each phase ends with something that **works**, plus an explanation of what was built and why. Each phase builds on the previous one, so it follows the order in which the system depends on itself: you cannot enroll in a course before courses exist, and you cannot own a course before accounts exist.

| Phase                           | What gets built                                                                                                                                                                          | What you will learn                                                                     |
| ------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| **0. Foundations**              | Project set-up, monorepo, TypeScript, code checks, design tokens, **light/dark mode with the one-click switch**, app shell, backend health check, database connection                    | How a professional project is organized; Git; npm; environment variables; CSS variables |
| **1. Accounts**                 | Sign up/in/out, sessions and devices, email verification, password reset, profile, roles, signed-in sidebar frame (✅ done)                                                              | Authentication, cookies, hashing, forms and validation                                  |
| **2. Catalog**                  | Categories, courses and lessons, home, explore with search and filters, course page, instructor page, starter content (✅ done)                                                          | Database models, indexes, REST APIs, data fetching                                      |
| **3. Learning**                 | Free enrollment, course player for articles and quizzes, progress, notes, My Learning, streaks (✅ done)                                                                                 | Progress logic, server-checked quizzes, interface state                                 |
| **4. Instructor Studio**        | Course builder, uploads (profile photos, covers, videos, captions), video streaming in the player, "Become an instructor", quiz builder, submit for review, admin review queue (✅ done) | File uploads, streaming, permissions, complex forms                                     |
| **5. Payments**                 | Razorpay checkout, signature verification, webhooks, orders, purchases, refunds (✅ done; live test-mode purchase verified)                                                              | Third-party integrations, webhooks, idempotency                                         |
| **6. Community**                | Reviews, Q&A, notifications, wishlist ✅                                                                                                                                                 | Relationships between data, counters, optimistic updates                                |
| **7. AI tutor**                 | Grounded tutor, streaming answers, backup provider, limits ✅                                                                                                                            | Using AI APIs safely, streaming                                                         |
| **8. Certificates & analytics** | PDF certificates, verification page, instructor analytics, admin overview ✅                                                                                                             | Aggregation (combining data into totals), PDF generation                                |
| **9. Quality & launch**         | Full journey tests, accessibility audit, performance pass, documentation, deployment guide ✅                                                                                            | Testing, auditing, deployment                                                           |

**Order change (Phase 2).** Learning now comes before the Instructor Studio. The starter courses already exist, so learners can take them as soon as the player is built, and the course page's enroll button becomes real one phase earlier. Video needs uploads, so video lessons arrive together with the Studio in Phase 4.

**Starting content.** A new platform has no courses. To show real, working features without fake data, I will write a few **genuine free starter courses** (for example "How the Web Works" and "Learning How to Learn") with real article lessons and real quizzes, under a clearly named "Meridian Team" instructor account. They will have **no invented reviews or learner counts**. Video lessons use videos that you or an instructor upload; the platform is fully ready for them.

---

## 19. What you will need to set up

Most of what we need is already on your computer: Node.js 24, Git, and MongoDB 8 (running). When we reach each step, I will guide you **one action at a time**:

| When     | What                                                                                                                                                                         | Cost                 |
| -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------- |
| Phase 5  | Create a free **Razorpay** account and generate its _test_ keys                                                                                                              | Free (test mode)     |
| Phase 7  | Nothing: your existing Gemini and Groq keys are read from your keys file inside the program and never printed                                                                | Free tiers           |
| Optional | An email account with **SMTP** (the standard way programs send email), for example a free Brevo account. Until then, emails appear in the server log                         | Free tier            |
| Launch   | Accounts for hosting (for example Render), **MongoDB Atlas** (MongoDB's hosted database) and cloud file storage (**Backblaze B2**, chosen because its caps can be set to $0) | Free tiers available |

I will not create accounts for you. You create them, and I explain each screen.

---

## 20. Limitations and room to grow

- **Video** files are stored in Backblaze B2 in production (the local disk during development) and played through short-lived signed links, as uploaded: one quality for everyone. On B2's free plan, downloads are capped at 1 GB a day, so YouTube lessons are the better home for most video. For many learners on slow connections, a video service such as Mux or Cloudinary adds **adaptive streaming** (video quality that adjusts automatically to the viewer's connection). Only the storage adapter and the player change; no pages or business logic.
- **Instructor payouts** are calculated and shown, but paid manually. Razorpay Route (split payments to instructors) can automate this later.
- **Emails** are printed in the server log until an SMTP account is added.
- **The AI tutor** relies on free tiers. Heavy use may need a paid plan. Answers can contain mistakes, and the interface says so.
- **Search** uses MongoDB's built-in text search: good for thousands of courses, but it does not forgive typos. For larger scale, add a dedicated search engine such as Atlas Search or Meilisearch.
- **Transactions** are not used on the single-server MongoDB; operations are designed to be safe to repeat (§10.4).
- **Search-engine ranking** uses the single-page approach with good page titles and a sitemap; public pages can move to server rendering later (§9.3).

**Room to grow.** The design leaves space for: subscriptions (a new "plans" collection and a new enrollment source), coupons, company team accounts, learning paths (ordered sets of courses), new lesson types (assignments, coding exercises), saving the theme to the user's account, and more interface languages.
