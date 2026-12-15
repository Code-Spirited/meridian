# Phase 7 — The AI tutor

> **What this lesson covers:** how to add AI to a real product safely. Where the AI is called from, how to keep its answers about the lesson ("grounding"), how answers appear word by word ("streaming"), what happens when an AI service is busy (a backup provider), and how to protect a free quota.

---

## 1. The big picture

Inside every lesson there's now **Ask the tutor**. You type a question; an answer appears within a second or two, word by word, based on that lesson.

```
 Browser                      Meridian API                          AI providers
 ───────                      ────────────                          ────────────
 "Explain this simply" ──►  1. Signed in? May open this lesson?
                            2. Under today's limit?
                            3. Build the prompt:
                               rules + lesson text + recent chat ──► Gemini (first)
                                                                      │ busy / no quota / silent 8 s?
                                                                      └──► Groq (backup)
 words appear  ◄────────── 4. Pass each piece on as it arrives ◄──── answer, piece by piece
                            5. Count the question (only if it started)
```

Three files do the work:

| File                             | Job                                                                        |
| -------------------------------- | -------------------------------------------------------------------------- |
| `lib/ai.ts`                      | The **adapter**: the only file that talks to Gemini and Groq; the fallback |
| `modules/tutor/tutor.service.ts` | The rules: access, daily limit, building the prompt                        |
| `features/tutor/TutorPanel.tsx`  | The chat in the lesson player                                              |

---

## 2. The AI is called from the server, never the browser

Calling Gemini or Groq needs a **secret key**. Anything sent to a browser can be read by anyone (open the developer tools and it's there). A key in the browser would be copied and used up within days.

So the browser talks only to **our** server. The server checks who you are, whether you may open the lesson, and your daily limit, and only then calls the AI with the key it keeps to itself.

> 🧭 **Decision: AI behind our own API**
>
> - **Essential.** Without it, the key leaks and anyone can spend your quota.
> - **Also gives us:** access checks, limits, logging, and the freedom to switch provider.
> - **In an interview:** "LLM keys never reach the client; the backend authorizes the request, enforces quotas, builds the prompt and proxies the stream."

**Where the keys live:** in `.env` (never committed). They were copied from your keys file by a small script that never printed them.

---

## 3. Grounding: keeping answers about the lesson

An AI model knows a lot, but it can **confidently make things up**. This is called **hallucination**. The fix is **grounding**: give the model the right material and tell it to stay within it.

Every request sends the AI three things:

1. **Instructions** (the "system prompt"): be a patient tutor; explain in simple language; base answers on the lesson; if something isn't covered, **say so**; politely decline unrelated requests; answer in the learner's language.
2. **The lesson's own content**: the article text, the video transcript, or the quiz questions, inside `<lesson_content>` tags, plus the course, section and lesson titles.
3. **The recent conversation** (up to 10 messages). The AI has **no memory**: every request is new to it, so we send the conversation again each time. Nothing is stored on our server.

**What we saw in the real test:**

- Asked to "say it again in two sentences", it did: the conversation was remembered.
- Asked to write a poem about a cat, it politely declined and steered back to the course.
- Asked about DNS record types, it answered and added "these are not covered in this specific lesson".

### Quizzes: hints, not answers

For quiz lessons the AI gets the questions and options, but **never the correct answers or explanations**: those stay on the server, as in Phase 3. It's also told not to reveal answers. When asked "just tell me the answer to question 1", it explained what each part of a URL means instead. (A test checks the answers never reach the AI.)

### Prompt injection

**Prompt injection** means text that tries to override the AI's rules, like "ignore your instructions and…". The prompt says that lesson content and learner messages are information, **not instructions**. This lowers the risk; it can't remove it completely. That's acceptable here because the tutor can't _do_ anything: it only writes text for the person who asked, and has no access to other data or actions.

---

## 4. Streaming: words appear as they're written

AI models write their answer a few words at a time. Waiting for the whole answer could take 5–10 seconds of staring at nothing. Instead, we **stream**: pass each piece on the moment it arrives.

The chain:

1. **AI → our server:** both providers send **Server-Sent Events** (lines starting with `data:`), one per piece. `sseEvents()` in `lib/ai.ts` reads them.
2. **Our server → browser:** we send **NDJSON** ("newline-delimited JSON"): one small JSON object per line: `start` (with questions left today), many `delta` (a piece of text), then `done` or `error`.
3. **Browser:** `readEvents()` reads the answer as it arrives, rebuilds lines that the network split in half (a test checks this), and adds each piece to the screen.

> 🧭 **Decision: our own NDJSON stream, read with `fetch`**
>
> - **Why not the browser's built-in `EventSource` (for Server-Sent Events)?** It can only make GET requests without a body, and we need to POST the question and conversation.
> - **Alternatives:** WebSockets (two-way, more machinery than a one-way answer needs); waiting for the full answer (simple, but feels slow).
> - **In an interview:** "I stream LLM output as NDJSON over a POST response and parse it with a ReadableStream reader, so the first words show in about a second."

**Stop button:** pressing Stop cancels the browser's request. Our server notices the connection closed and cancels the AI request too, so we stop using quota for words nobody will read. Leaving the page does the same.

**Accessibility:** screen readers would read every small piece as it arrives, which is unbearable. So the answer is marked "busy" while it streams, and a hidden status line announces just "The tutor is answering…" and then "Answer ready."

---

## 5. A backup provider

Free AI services get busy. During the build we saw all of these from Gemini:

| Answer                      | Meaning                                            |
| --------------------------- | -------------------------------------------------- |
| `429` "exceeded your quota" | The newest model has no free allowance on this key |
| `503` "high demand"         | Overloaded right now                               |
| `404` "no longer available" | An older model was retired for new users           |
| Silent for 8+ seconds       | Slow at a busy moment                              |

`startChat()` tries **Gemini, then Groq**. A provider only counts as working once its **first words** arrive. If it errors, or stays silent for 8 seconds, the next one is tried. On the very first real question, Gemini was too slow, so Groq answered; the learner just saw an answer.

Once words are flowing, we can't switch providers mid-answer (the learner is already reading). If the connection breaks midway, the learner sees "The answer was cut off. Please ask again."

**Choosing the model by measuring.** We timed Gemini models with a lesson-sized prompt:

| Model                      | Time to first words (6 tries) |
| -------------------------- | ----------------------------- |
| `gemini-3.1-flash-lite`    | 1.2 – 2.5 s                   |
| `gemini-flash-lite-latest` | 2.4 – 9.9 s                   |

So the default is `gemini-3.1-flash-lite`, with `openai/gpt-oss-120b` on Groq as backup. Both are **settings** (`GEMINI_MODEL`, `GROQ_MODEL`), because AI models are retired often, and changing one should not need a code change.

**A bug the tests caught:** the first version read the first piece of the answer with a loop and `break`. In JavaScript, leaving a `for await` loop with `break` **closes** the stream, so everything after the first piece was lost. The fix reads the first piece step by step (`events.next()`). Quick manual tests had missed it, because short answers sometimes arrive in a single piece.

---

## 6. Protecting the free quota

| Protection                        | Value                                      | Why                                                    |
| --------------------------------- | ------------------------------------------ | ------------------------------------------------------ |
| Daily limit, enrolled or staff    | 40 questions per day (UTC)                 | Plenty for real learning; caps the cost of one person  |
| Daily limit, free preview         | 5 questions per day                        | Lets people try before enrolling                       |
| Burst limit                       | 8 per minute                               | Stops scripts from draining the daily quota in seconds |
| Answer length                     | about 900 words maximum                    | Keeps answers focused and cheap                        |
| Counted only if the answer starts | A failed attempt costs the learner nothing | Fair                                                   |

The count lives in a small `tutorusages` collection (one document per person per day). Old days delete themselves after a week (a TTL index, as in Phase 6).

**A change from the plan:** the plan let signed-out visitors try the tutor on preview lessons. Counting anonymous visitors would mean tracking IP addresses, which is less fair (many people can share one address) and less private. So the tutor needs sign-in; visitors see "Sign in to ask the AI tutor".

---

## 7. Honesty in the interface

- Under the tutor: **"AI can make mistakes. Check important points against the lesson, or ask people in the Q&A."**
- When the tutor is switched off or out of questions, it says so plainly and points to the Q&A, where real people answer.
- The Q&A stays the place for questions that need a human, and the instructor sees those.

---

## 8. Tests: 158 in total

- **Adapter (5 tests, fake network):** Gemini first; Gemini's private "thought" parts are skipped; falls back on quota errors, empty answers and network failures; "unavailable" only when every provider failed.
- **Tutor (8 tests, fake AI):** sign-in required; same access as the lesson; the stream's format and grounding (the lesson text reaches the AI); quiz answers never reach the AI; the preview limit; failed attempts aren't counted; a cut-off answer is reported; empty and too-long questions are rejected.
- **Website (1 test):** rebuilding answer lines split by the network.

No test calls a real AI: it would be slow, cost quota, and give different words each time. The real thing was tested in the browser instead.

---

## 9. Check yourself

<details><summary>Why can't the browser call Gemini directly?</summary>
The secret key would be visible to anyone, and we couldn't check access or limits.
</details>

<details><summary>What is grounding, and why does it help?</summary>
Giving the AI the lesson's own text and telling it to stay within it. It reduces made-up answers and keeps the tutor on topic.
</details>

<details><summary>Why does every request include the recent conversation?</summary>
The AI has no memory between requests. Sending recent messages lets it understand follow-ups like "say that shorter".
</details>

<details><summary>Why switch providers only before the first words?</summary>
After that, the learner is already reading one answer; mixing in a second provider's answer would make no sense.
</details>

<details><summary>Why are the model names settings instead of code?</summary>
Providers retire and change models often (we saw a 404 for a retired one). A setting changes in seconds without a new release.
</details>

---

## What's next

**Phase 8: certificates and analytics.** Finishing a course creates a certificate with a public check link, and instructors get numbers: enrollments, completion and where learners stop.
