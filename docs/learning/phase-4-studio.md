# Phase 4 — The Instructor Studio

> **What this lesson covers:** how instructors build courses, how files (images, videos, captions) are uploaded and stored safely, how video is streamed, and how the review workflow keeps quality high.
>
> **How to read it:** §1–§2 give the big picture; later sections zoom in. 🧭 boxes explain decisions.

---

## 1. The big picture: from idea to published course

```
Learner ──"Teach on Meridian"──▶ Instructor ──New course──▶ Draft
                                                            │  Details · Curriculum · lessons
                                                            ▼
                                     checklist complete ──▶ In review ──Admin──▶ Published ✔
                                                                          └──▶ Changes requested
                                                                                (note) → fix → resubmit
```

**What you can do now:**

- **Become an instructor** from "Teach on Meridian" in the account menu (a confirmed email is required).
- In the **Studio**:
  - create a course;
  - edit its details, cover image, outcomes and description;
  - build its curriculum: sections and lessons, reordered with arrow buttons;
  - write **articles** in Markdown, with a live preview;
  - build **quizzes**: questions, options, correct answers and explanations;
  - upload **videos** (with a progress bar), **captions** and a transcript.
- **Preview as a learner** at any moment, even before publishing.
- **Submit for review** when the checklist is complete.
- As an **admin**: open submitted courses, then **Publish** them or **Request changes** with a note.
- As a **learner**: watch **video lessons** with captions, a speed choice and a transcript. Videos resume where you stopped and complete themselves at 90%.
- Everyone: add a **profile photo**.

---

## 2. The map: what was added

```
packages/shared/src/studio.ts          Studio rules: course, section, lesson, quiz, review schemas

apps/api/src/
├─ lib/storage.ts                      where files live (public / private), safe paths
├─ lib/file-checks.ts                  what a file REALLY is (magic numbers), image re-encoding
├─ middleware/upload.ts                receiving files (Multer), size and type limits
├─ models/lesson-progress.model.ts     video resume positions
├─ modules/studio/                     /api/v1/studio/*: everything instructors do
├─ modules/admin/                      /api/v1/admin/*: the review queue
└─ modules/learning/ (extended)        staff preview, video and caption streaming, positions

apps/web/src/
├─ lib/upload.ts                       uploads with a progress bar; read a video's length
├─ features/studio/                    data hooks, QuizBuilder, VideoEditor
├─ features/admin/                     review queue hooks
├─ features/learning/player/VideoLesson.tsx
├─ features/account/AvatarPicker.tsx
└─ pages/studio/, pages/admin/         Teach, Studio home, course editor tabs, lesson editor, reviews
```

---

## 3. Permissions: roles **and** ownership

Two separate questions are asked for every Studio request:

| Question                                                    | Where                                                           | If "no" |
| ----------------------------------------------------------- | --------------------------------------------------------------- | ------- |
| Does this person have the **role**? (instructor or admin)   | `requireRole('instructor', 'admin')` on the whole Studio router | 403     |
| Does this **course belong** to them? (or are they an admin) | `loadOwnedCourse()` at the start of every Studio function       | **404** |

> 🧭 **Decision: answer "not found" for other people's courses, not "forbidden"**
>
> - **Why:** a 403 would confirm that the course exists. A 404 reveals nothing, not even whether that ID is real.
> - **In an interview:** "Authorization has two layers: role-based access on the router, and resource ownership checked in the service. Unauthorized resource access returns 404 to avoid leaking existence."

**Becoming an instructor needs a confirmed email.** Learners should be able to trust that a real, reachable person is behind a course.

---

## 4. The review workflow (a "state machine")

A course is always in exactly one **status**, and only certain moves between statuses are allowed. This pattern is called a **state machine**:

| From             | Action                               | To        | Who        |
| ---------------- | ------------------------------------ | --------- | ---------- |
| draft / rejected | Submit (checklist must be complete)  | in_review | instructor |
| in_review        | Approve                              | published | admin      |
| in_review        | Reject with a note (≥ 10 characters) | rejected  | admin      |

Anything else is refused: you can't approve a draft, or submit a published course. The checklist is calculated **on the server** (`buildChecklist`), shown in the Publish tab, and enforced again when submitting. So it can't be skipped by calling the API directly.

**Drafts are private.** Every public query requires `status: 'published'`. Instructors and admins can still open drafts in the real player, thanks to a third access level:

| Access     | Who                             | Sees                         | Saved?                   |
| ---------- | ------------------------------- | ---------------------------- | ------------------------ |
| `enrolled` | learners in the course          | everything                   | progress, quizzes, notes |
| `preview`  | anyone                          | free-preview lessons only    | nothing                  |
| `staff`    | the course's instructor, admins | everything, even unpublished | nothing                  |

> 🧭 **Decision: published courses can be edited live**
>
> - **What:** after publication, changes go live immediately. Only the first publication is reviewed.
> - **Why:** it keeps v1 simple, and many platforms work this way for corrections.
> - **Trade-off:** a careless edit reaches learners at once. The safer design is to edit a **draft copy** and review changes before they replace the live version. That's a larger feature (two versions of every course and lesson), worth adding when the platform has many instructors.
> - **Guard rails:** published courses can't be deleted (learners may depend on them), and the Publish tab warns that changes are visible right away.

---

## 5. Uploading files safely

Uploads are one of the most common sources of security holes. Here is every protection, in the order a file meets them:

1. **Size limits, enforced while receiving.** Images up to 5 MB, captions 512 KB, videos 1 GB. Multer stops reading at the limit, so a giant file never fills the server.
2. **Large files go to disk, small ones to memory.** A 1 GB video is streamed straight into a temporary file, never held in the server's memory.
3. **Claimed type checked** (`image/png`, `video/mp4`…).
4. **Real type checked.** The browser's claimed type can be faked, so we read the file's first bytes, its **magic number**. An MP4 has the letters `ftyp` at position 4; a WebM starts with the bytes `1A 45 DF A3`; captions must start with `WEBVTT`. A test uploads a fake "video" and checks it is refused.
5. **Images are re-made, not stored as uploaded.** `sharp` decodes the image and writes a brand-new WebP at a fixed size (covers 1280×720, photos 256×256). Anything that isn't really an image fails here. Hidden data such as a photo's GPS location is dropped. Files also get much smaller.
6. **Random file names.** Files are stored under names like `covers/<courseId>/9f2c….webp`. A name chosen by the uploader could clash with or overwrite other files.
7. **No escaping the storage folder.** `resolveKey()` refuses any path that would leave the storage folder, such as `../../.env`. This attack is called **path traversal**, and a test checks for it.
8. **Public vs private.** Covers and photos are public, served directly with a one-year cache (their names never change, so caching is safe). Videos and captions are private: they're sent only after the same access check as the lesson.
9. **Old files are deleted** when replaced or when a lesson is deleted.

> 🧭 **Decision: a storage interface, with files on local disk for now**
>
> - **What:** all file handling goes through five functions in `lib/storage.ts` (save, move, delete, size, locate).
> - **Why:** local disk needs no account or cost, which is perfect for development and small sites. In production with several servers, files must live in shared cloud storage (Amazon S3, Cloudflare R2). Then only this one file changes.
> - **Alternatives:** upload straight from the browser to cloud storage with "pre-signed URLs" (the server never touches the bytes, which is best at scale); managed media services (Mux, Cloudinary) that also create multiple video qualities.

---

## 6. Video: how streaming works

**Uploading.** Before uploading, the browser reads the video's length itself (`readVideoDuration`), using a hidden video element. Then `uploadFile()` sends the file with a **progress bar**. `fetch` can't report upload progress yet, so this one function uses the older `XMLHttpRequest`, which can.

**Streaming.** Videos are large, and learners jump around. Downloading a whole file before playing would be slow and wasteful. Instead, the browser uses **range requests**: "send me bytes 5,000,000 to 6,000,000". The server answers `206 Partial Content` with just that piece. Express's `sendFile` supports this, and a test checks the `206` answer and its `Content-Range` header. Every piece goes through the same access check as the lesson.

> 🧭 **Decision: the browser's own video controls, plus learning features around them**
>
> - **What:** `<video controls>` gives play, seek, volume, fullscreen and picture-in-picture. Around it we added a clear speed choice (0.75×–2×), captions, a transcript, resume and automatic completion.
> - **Why:** native controls are reliable, already accessible (keyboard, screen readers), and adapt to each device (phones show their native player). Building custom controls well is a big project, and building them badly hurts accessibility.
> - **Alternatives:** a player library such as Plyr or Video.js (consistent look in every browser, more code); fully custom controls (most control, most work).
> - **Honest limit:** the video is one file at one quality. **Adaptive streaming** (HLS/DASH: the video is cut into small pieces at several qualities, and the player switches quality with the connection) needs a processing step. Services like Mux do this. It is planned for production.

**Resume and completion.**

- While you watch, the position is saved every 10 seconds, when you pause, and when you leave (`lessonProgress`). Next time the video resumes there, unless you'd almost finished, in which case it starts over.
- At **90% watched** the lesson completes itself (many people skip the last seconds). Note: "watched" is reported by the browser. Someone determined could fake it. That's acceptable for learning progress; certificates in Phase 8 will also require passing the quizzes, which are checked on the server.

**Captions** are WebVTT files, added as `<track>` elements. The browser shows them and lets viewers turn them on or off. They matter for people who are deaf or hard of hearing, and for anyone watching without sound.

---

## 7. The Studio interface

- **Course editor tabs** (Details · Curriculum · Publish), each with its own address, so the Back button and bookmarks work. The Publish tab shows how many checklist items are left: "Publish (3 to do)".
- **Reordering with arrow buttons.** The plan mentioned drag-and-drop. Arrow buttons were chosen first because they work with a keyboard and a screen reader, and on touch screens, with no extra library. Each button says exactly what it does ("Move Subject lines up"). At the edge of a section, a lesson moves into the neighboring one. Drag-and-drop can be added later as an extra, never as the only way.
- **Readiness at a glance.** Lessons without content show a warning such as "No video uploaded", calculated on the server.
- **Unsaved-changes protection.** If you try to leave a lesson editor with unsaved changes, a dialog asks first (`useBlocker`). Closing the tab triggers the browser's own warning (`beforeunload`).
- **Quiz builder:** one correct answer (radio buttons) or several (checkboxes). Removing an option keeps the correct-answer marks on the right options. Each problem is shown under its question.
- **Markdown editor** with Write / Preview, word count and reading time, the same renderer learners see.

---

## 8. Problems found in the browser, and how they were solved

1. **"Add an outcome" left the keyboard on the button.** Typing straight after clicking went nowhere. Now the new entry receives focus automatically. A small detail, but it's exactly what a keyboard user notices.
2. **Lock icons for staff.** In instructor and admin previews, the outline showed lessons as locked even though they could open them. The outline now knows about staff access.
3. **"1 min" for a 4-second video.** Durations rounded up to at least a minute. Lengths under a minute are now shown in seconds (tested).
4. **A stray scrollbar** under the editor tabs, caused by a one-pixel overlap. Fixed with `overflow-y: hidden`.
5. **A hidden byte in the code.** The code checker found an invisible "byte order mark" character typed directly into the source. It's now written as the escape `﻿`, so it's visible to anyone reading the code.
6. **The old learning code.** It reached for user IDs in a few places where it now needs the whole user (to tell whether someone is staff). The type checker found every one.

**How the video was tested:** there was no video file on the computer, so a real 4-second WebM clip was **recorded inside the browser** (a canvas animation captured with `MediaRecorder`) and uploaded through the same endpoint as the Upload button. Then the full journey was checked: the admin preview, publishing, a learner enrolling, playback at 2× with captions showing, and automatic completion. The profile photo was uploaded through the real "Add a photo" button, using a test image file. Afterwards all three test accounts deleted themselves, and the test course and its files were removed.

---

## 9. Tests: 112 in total

- **API (79):** 15 new Studio tests, including:
  - learners kept out;
  - becoming an instructor requires a confirmed email;
  - drafts invisible to the public and to other instructors, but previewable by their owner;
  - lesson lengths calculated;
  - quiz validation;
  - lessons moving across sections;
  - disguised videos and fake caption files refused;
  - covers re-made at 1280×720 WebP;
  - path traversal refused;
  - checklist enforced;
  - the full draft → review → published journey, with the admin's staff access;
  - rejection notes and resubmission;
  - published courses can't be deleted;
  - video range requests (206) for enrolled learners only;
  - resume positions;
  - profile photos.
- **Shared (12)**, **Website (20)**, plus the new "seconds" duration test.

---

## 10. Check yourself

<details><summary>Why check a file's first bytes when the browser already says what type it is?</summary>
The browser's claimed type comes from the uploader and can be faked. The first bytes ("magic number") show what the file really is.
</details>

<details><summary>Why re-encode uploaded images instead of storing them as they are?</summary>
It proves the file is a real image, normalizes size and format (smaller, consistent), and removes hidden data such as GPS location.
</details>

<details><summary>What is path traversal, and how is it blocked here?</summary>
Using "../" in a file path to reach files outside the intended folder (for example .env). resolveKey() resolves the full path and refuses anything outside the storage folder.
</details>

<details><summary>What are range requests, and why do videos need them?</summary>
The browser asks for one part of the file at a time (206 Partial Content), so playback starts quickly and seeking doesn't require downloading the whole video.
</details>

<details><summary>Why return 404 instead of 403 for someone else's course?</summary>
403 confirms the resource exists; 404 reveals nothing.
</details>

<details><summary>What is a state machine, and where is one in Meridian?</summary>
A model where something is always in one defined state and only specific transitions are allowed. Course status: draft → in_review → published / rejected → in_review…
</details>

---

## 11. What's next: Phase 5, Payments

Instructors will be able to set a price, and learners will buy courses through **Razorpay** (in test mode, with no real money). Access is granted only after the server verifies Razorpay's signature and confirms the payment. Purchases and refunds come too. (The plan said Stripe; we switched to Razorpay because Stripe only accepts Indian accounts by invitation. The Phase 5 lesson explains the switch.)
