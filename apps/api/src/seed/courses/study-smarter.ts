import type { SeedCourse } from '../types.js';

export const studySmarter: SeedCourse = {
  slug: 'study-smarter',
  title: 'Study Smarter: Evidence-Based Learning Habits',
  subtitle:
    'Learn the study techniques that research supports, and drop the ones that only feel productive.',
  category: 'personal-growth',
  level: 'beginner',
  tags: [
    'learning',
    'study skills',
    'memory',
    'productivity',
    'retrieval practice',
    'spaced repetition',
  ],
  description: `Most of us were never taught *how* to learn. We reread, highlight and cram, because it feels productive. Decades of research in cognitive psychology show that some of these habits work much less well than they feel, while a few simple techniques work remarkably well.

This short course introduces the best-supported ideas: **retrieval practice**, **spacing**, **interleaving**, and the role of **sleep and attention**. Then it combines them into a simple weekly routine you can use for any subject, including the other courses on Meridian.

Every lesson is short, and every quiz is itself a piece of retrieval practice. You'll be using the techniques while you learn about them.`,
  outcomes: [
    'Explain why rereading and highlighting feel effective but often aren’t',
    'Use retrieval practice to make knowledge stick',
    'Plan study sessions using spacing and interleaving',
    'Protect focus and sleep, the foundations of learning',
    'Build a simple weekly study system for any subject',
  ],
  requirements: ['Nothing but curiosity', 'Something you want to learn (any subject works)'],
  audience: [
    'Students preparing for exams',
    'Professionals learning new skills alongside work',
    'Anyone who wants to get more from the time they spend learning',
  ],
  sections: [
    {
      title: 'How memory really works',
      lessons: [
        {
          title: 'Why rereading feels good but doesn’t stick',
          type: 'article',
          isPreview: true,
          body: `Think about the last time you prepared for a test. Chances are you reread your notes, maybe with a highlighter in hand. After the second or third read, the material felt familiar, and familiar felt like *knowing*.

That feeling is one of the most common traps in learning. Psychologists call it the **illusion of fluency**.

## Recognizing is not remembering

When you reread, the text is right there in front of you. Your brain recognizes it easily, and that ease feels like mastery. But a test, a job interview or a real problem doesn't show you the text. It asks you to **produce** the answer from memory. Recognizing and recalling are different skills, and rereading mostly trains the first one.

## What the research says

In 2013, a team of researchers led by John Dunlosky reviewed hundreds of studies on ten popular study techniques. Their conclusions were striking:

- **Rereading** and **highlighting** were rated *low utility*: they help a little, if at all, especially over the long term.
- **Practice testing** (retrieving information from memory) and **distributed practice** (spreading study over time) were rated *high utility*: they helped across many ages, subjects and situations.

## "Desirable difficulties"

The psychologist Robert Bjork coined the term **desirable difficulties**: some ways of studying feel *harder* in the moment, yet lead to much better long-term memory. Struggling a little to remember something isn't a sign that learning is failing. It is often the moment learning is happening.

## What to take away

- If studying feels very smooth, be suspicious.
- The best question to ask yourself is not "Does this look familiar?" but "Could I explain this without looking?"

In the next lesson, we'll turn that question into the most powerful habit in this course: retrieval practice.`,
        },
        {
          title: 'Watch: the forgetting curve',
          type: 'video',
          isPreview: true,
          youtube: {
            videoId: 'UpAq9EZpL5A',
            title: 'The forgetting curve',
            channel: 'McGill Teaching and Academic Programs (TAP)',
            channelUrl: 'https://www.youtube.com/@McGillTAP',
            license: 'cc-by',
            durationSec: 168,
          },
        },
        {
          title: 'Retrieval practice: learning by remembering',
          type: 'article',
          body: `**Retrieval practice** means deliberately pulling information *out* of your memory, instead of putting it *in* again. Every time you successfully recall something, the memory becomes stronger and easier to find next time.

## The evidence in one experiment

In a well-known 2006 study, Henry Roediger and Jeffrey Karpicke had students read short texts. Some students then **reread** the text; others **wrote down everything they could remember** without looking. Five minutes later, the rereaders did slightly better. But **one week later**, the students who had practiced recalling remembered considerably more.

That pattern (rereading wins today, retrieval wins next week) has been found again and again.

## Easy ways to practice retrieval

- **Close the book and write.** After a lesson, take a blank page and write everything you remember. Then check what you missed.
- **Turn headings into questions.** "Status codes" becomes "What do the five status code ranges mean?"
- **Flashcards**, used honestly: say the answer *before* flipping the card.
- **Practice questions and quizzes**, like the ones in Meridian courses.
- **Explain it to someone**, or to an imaginary student. Gaps in your explanation are gaps in your memory.

## Getting it wrong is part of it

Retrieval practice works even when you can't remember everything, as long as you **check the answer afterwards**. Making an attempt, then seeing the correct answer, helps more than simply reading the answer from the start. That's why Meridian's quizzes explain every answer, right or wrong.

## A small habit to start today

At the end of any study session, spend the last five minutes with the material closed, writing down the three most important ideas. It feels harder than rereading. That's the point.`,
        },
        {
          title: 'Check your understanding: memory',
          type: 'quiz',
          quiz: {
            questions: [
              {
                prompt: 'What is the "illusion of fluency"?',
                options: [
                  'Thinking you speak a language fluently after one lesson',
                  'Mistaking how familiar material feels for actually being able to recall it',
                  'Reading faster than you can understand',
                  'Forgetting everything right after a test',
                ],
                correct: [1],
                explanation:
                  'Rereading makes material feel familiar, and that ease feels like knowing. But recognizing something is different from recalling it without help.',
              },
              {
                prompt:
                  'In the 2006 Roediger and Karpicke study, which group remembered more after one week?',
                options: [
                  'Students who reread the text',
                  'Students who practiced recalling the text from memory',
                  'Both groups remembered the same',
                  'Students who highlighted the text',
                ],
                correct: [1],
                explanation:
                  'Rereading did slightly better after five minutes, but retrieval practice clearly won after a week.',
              },
              {
                prompt: 'Which of these are forms of retrieval practice? (Choose all that apply.)',
                kind: 'multiple',
                options: [
                  'Writing down what you remember with the book closed',
                  'Highlighting the key sentences',
                  'Answering practice questions before checking the answers',
                  'Explaining a topic to someone without notes',
                ],
                correct: [0, 2, 3],
                explanation:
                  'Retrieval practice means producing information from memory. Highlighting keeps the text in front of you, so nothing is retrieved.',
              },
            ],
          },
        },
      ],
    },
    {
      title: 'Planning your practice',
      lessons: [
        {
          title: 'Spacing: why a little, often, beats a lot, once',
          type: 'article',
          body: `Imagine two students with the same three hours to study. One studies for three hours the night before the exam. The other studies for one hour on three different days. Research consistently favors the second student, especially for remembering over weeks and months. This is the **spacing effect**.

## Forgetting is part of the process

In the 1880s, Hermann Ebbinghaus tested his own memory and described the **forgetting curve**: we forget quickly at first, then more slowly. Here's the useful part: each time you review something *just as it's starting to fade*, you strengthen it, and the next round of forgetting is slower.

Cramming fights the curve once. Spacing works with it.

## How much space?

There's no single perfect schedule, but a simple pattern works well for most people:

| Review | When |
| --- | --- |
| First look | Day 1 |
| First review | 1–2 days later |
| Second review | About a week later |
| Third review | 2–4 weeks later |

The longer you need to remember something, the more you can stretch the gaps.

## Spacing and retrieval together

The two strongest techniques combine naturally. A spaced review should be a **retrieval** review: quiz yourself, don't just reread. Flashcard apps that use **spaced repetition** do exactly this: they show you each card again right before you're likely to forget it.

## Why we still cram

Cramming *feels* efficient, and it can work for tomorrow's test. Spaced practice feels slower, because each review is a bit harder (another desirable difficulty). But if you want to *keep* what you learn, especially for skills you'll use at work, spacing wins.

## Try it

Put two short review sessions in your calendar right now: one for two days from today, one for next week. Use them to retake the quizzes in this course.`,
        },
        {
          title: 'Interleaving: mix it up',
          type: 'article',
          body: `When we practice, we usually do it in **blocks**: ten problems of type A, then ten of type B, then ten of type C. **Interleaving** means mixing them: A, C, B, A, B, C…

## Why mixing helps

In blocked practice, you already know which method to use: it's the same as the last problem. You're practicing the *steps*, but not the most important real-world skill: **recognizing which approach a problem needs**.

Interleaving forces that choice every time. In a 2007 study by Doug Rohrer and Kelli Taylor, students practiced calculating the volumes of different shapes. Those who practiced in mixed order did worse during practice, but **much better on a test a week later**. The struggle during practice paid off.

## When to use it

Interleaving works best when:

- the topics are **related but different** (types of math problems, painting styles, programming patterns, grammar rules);
- you already have a **basic understanding** of each type. Learn something new in a focused block first, then mix it with what you already know.

## Practical examples

- **Programming:** instead of ten exercises on loops, mix loops, conditions and functions.
- **Languages:** mix vocabulary from different topics instead of studying one list at a time.
- **Design:** analyze layouts, color and typography together, instead of one topic per week.

## A warning about feelings

Interleaved practice feels messier and less productive. You'll make more mistakes during practice. Remember the lesson from earlier in this course: how practice *feels* is a poor guide to how much you're learning.`,
        },
        {
          title: 'Sleep, breaks and attention',
          type: 'article',
          body: `The techniques in this course make study time more effective. But they all depend on two foundations that are easy to neglect: **attention** while you learn, and **sleep** after you learn.

## Attention: one thing at a time

When we "multitask", we're usually switching quickly between tasks, and every switch has a cost. Studies of task-switching show that people are slower and make more errors when they alternate between tasks than when they do one at a time. Learning something new needs your full attention, so:

- Put your phone in another room, or at least out of sight, while studying.
- Close tabs and notifications that have nothing to do with the task.
- Decide what you'll work on **before** you sit down.

## Breaks: focused blocks

Attention doesn't last forever. Many people work well in **focused blocks** of 25–50 minutes followed by a short break. There's nothing magic about any particular number. The point is to alternate real focus with real rest. A good break means moving and looking away from screens, not checking messages.

## Sleep: where memories settle

Sleep isn't wasted study time. Research on memory **consolidation** shows that sleep helps stabilize what we learned during the day, and losing sleep makes it harder to take in new information the next day. Practical consequences:

- An all-night cram trades tomorrow's memory for tonight's hours.
- Studying something and then sleeping on it is a good pattern, not a lazy one.
- A regular sleep schedule supports learning better than catching up on weekends.

## The bottom line

Before reaching for a new study app or technique, check the basics: **focused attention, regular breaks and enough sleep**. They multiply the value of everything else in this course.`,
        },
        {
          title: 'Check your understanding: planning practice',
          type: 'quiz',
          quiz: {
            questions: [
              {
                prompt:
                  'Two students each study for three hours. Who is likely to remember more a month later?',
                options: [
                  'The one who studied for three hours the night before',
                  'The one who studied for one hour on three different days',
                  'Both will remember the same',
                  'It depends only on how intelligent they are',
                ],
                correct: [1],
                explanation:
                  'This is the spacing effect: the same total time, spread across sessions, leads to stronger long-term memory than one long session.',
              },
              {
                prompt: 'What does interleaving train that blocked practice usually doesn’t?',
                options: [
                  'Typing speed',
                  'Recognizing which approach each problem needs',
                  'Memorizing the textbook word for word',
                  'Working for longer without breaks',
                ],
                correct: [1],
                explanation:
                  'In blocked practice, the method is obvious from the previous problem. Mixing problem types forces you to choose the method, which is what real tests and real work require.',
              },
              {
                prompt: 'Which statement about sleep and learning is best supported?',
                options: [
                  'Sleep is wasted study time',
                  'Sleep helps stabilize new memories, and sleep loss makes new learning harder',
                  'You can fully make up lost sleep on weekends',
                  'Sleep only matters for children',
                ],
                correct: [1],
                explanation:
                  'Research on consolidation shows sleep supports memory, and sleep loss impairs learning the next day.',
              },
            ],
          },
        },
      ],
    },
    {
      title: 'Putting it together',
      lessons: [
        {
          title: 'A simple weekly study system',
          type: 'article',
          body: `You now know the most reliable techniques: **retrieval practice**, **spacing**, **interleaving**, and protecting **attention** and **sleep**. Here's a simple system that combines them. Adapt it to your schedule; the principles matter more than the exact times.

## Every study session (about 45 minutes)

1. **Warm up with retrieval (5 min).** Before opening anything, write down what you remember from last time.
2. **Learn something new (25 min).** Watch, read or practice with full attention. Phone away.
3. **Close and recall (10 min).** Material closed: summarize the key ideas, or answer a few practice questions.
4. **Check and note gaps (5 min).** Compare with the source. Mark what you missed; those are tomorrow's warm-up questions.

## Across the week

| Day | Focus |
| --- | --- |
| Mon | New material (topic A) |
| Tue | New material (topic B) + short recall of A |
| Wed | Mixed practice: A and B together (interleaving) |
| Thu | New material (topic C) |
| Fri | Mixed review of A, B and C, using quizzes |
| Weekend | One short spaced review of the week + rest |

Then, about a week and again about a month later, come back to each topic for a short retrieval review.

## Keep a simple log

Track just two things: **what you studied** and **what you couldn't recall**. The second list is your most valuable study material. It tells you exactly where to spend your next session.

## Signs it's working

- Quiz scores are lower at first, then rise over the weeks.
- You can explain topics without looking, days later.
- Studying feels a bit *harder* than before. That's the desirable difficulty doing its job.

## Using this on Meridian

Each course is already split into short lessons and quizzes. Use the quizzes for retrieval, come back to them a few days later for spacing, and when you've finished two or more courses, revisit their quizzes in mixed order. That's the whole system, built into how you learn here.`,
        },
        {
          title: 'Watch: the science of how we learn',
          type: 'video',
          youtube: {
            videoId: 'joxpY0qrydA',
            title: 'The Science of How We Learn: Unpacking Effective Study Strategies',
            channel: 'Dr Ourania Varsou',
            channelUrl: 'https://www.youtube.com/@DrOuraniaVarsou',
            license: 'cc-by',
            durationSec: 386,
          },
        },
        {
          title: 'Final quiz: your study system',
          type: 'quiz',
          quiz: {
            questions: [
              {
                prompt: 'What is the best way to start a study session, according to this course?',
                options: [
                  'Reread all your notes from the beginning',
                  'Write down what you remember from last time, before opening anything',
                  'Highlight the most important pages',
                  'Check messages so they don’t distract you later',
                ],
                correct: [1],
                explanation:
                  'Starting with recall is retrieval practice, and it also shows you what needs attention.',
              },
              {
                prompt: 'Which items are most valuable to record in your study log?',
                options: [
                  'How many pages you read',
                  'What you studied, and what you couldn’t recall',
                  'How long you sat at your desk',
                  'Which highlighter colors you used',
                ],
                correct: [1],
                explanation:
                  'What you couldn’t recall tells you exactly where to focus your next session.',
              },
              {
                prompt:
                  'You notice studying now feels harder than when you used to reread. What does that most likely mean?',
                options: [
                  'The new methods don’t work',
                  'You should go back to rereading',
                  'You are experiencing desirable difficulties that strengthen long-term memory',
                  'You need more highlighters',
                ],
                correct: [2],
                explanation:
                  'Effective techniques often feel harder in the moment. That effort is part of what makes the learning last.',
              },
              {
                prompt: 'Which combination reflects this whole course? (Choose all that apply.)',
                kind: 'multiple',
                options: [
                  'Quiz yourself instead of only rereading',
                  'Spread reviews over days and weeks',
                  'Mix related topics once you know the basics',
                  'Study all night before important tests',
                ],
                correct: [0, 1, 2],
                explanation:
                  'Retrieval, spacing and interleaving work together. All-night cramming costs the sleep that helps memories last.',
              },
            ],
          },
        },
      ],
    },
  ],
};
