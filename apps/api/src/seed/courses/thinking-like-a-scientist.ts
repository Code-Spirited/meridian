import type { SeedCourse } from '../types.js';

export const thinkingLikeAScientist: SeedCourse = {
  slug: 'thinking-like-a-scientist',
  title: 'Thinking Like a Scientist: How We Know What We Know',
  subtitle:
    'Learn the method behind every scientific discovery, and use it to test claims in your own life.',
  category: 'science',
  level: 'beginner',
  priceCents: 24_900, // ₹249
  tags: ['science', 'scientific method', 'experiments', 'evidence', 'critical thinking'],
  description: `Science isn't a pile of facts to memorise. It's a **way of asking questions** so carefully that nature itself can tell us when we're wrong.

In this course you'll learn the method that took us from guessing to vaccines, satellites and the double helix: how to turn curiosity into a testable question, design a fair experiment, read evidence honestly, and live comfortably with uncertainty.

No lab and no maths beyond the basics: just clear thinking you can use every day, from judging a health headline to settling a kitchen-table debate.`,
  outcomes: [
    'Explain what makes a question scientific, and what doesn’t',
    'Turn an idea into a hypothesis with a clear, testable prediction',
    'Design a fair test using variables and a control group',
    'Read evidence critically: sample size, bias and correlation',
    'Explain why scientists talk about confidence instead of certainty',
  ],
  requirements: ['Curiosity about how the world works', 'No science background needed'],
  audience: [
    'Anyone who wants to understand how science really works',
    'Students starting a science subject',
    'Readers who want to judge health and science news for themselves',
  ],
  sections: [
    {
      title: 'Asking good questions',
      lessons: [
        {
          title: 'What science is, and what it isn’t',
          type: 'article',
          isPreview: true,
          body: `Ask people to describe science and many will list subjects: physics, chemistry, biology. But science is not really a subject. It is a **method**: a careful way of finding out what is true by checking ideas against the world.

## A way of being wrong, usefully

Here is the surprising heart of it. Scientists don't mainly try to *prove* they are right. They try hard to find out whether they are **wrong**. An idea earns trust only after it has survived many honest attempts to knock it down.

The philosopher Karl Popper called this **falsifiability**: a scientific claim must say something that *could* turn out false if the world were different.

- "All swans are white" is scientific. One black swan would disprove it (and black swans were indeed found in Australia).
- "Everything happens for a reason" is not scientific. No observation could ever show it to be false.

That doesn't make the second statement meaningless. It just means science is not the tool for it.

## The cycle

Most scientific work follows a loop:

1. **Observe** something puzzling.
2. **Ask** a focused question about it.
3. **Propose** a possible explanation: a hypothesis.
4. **Predict** what you'd see if the hypothesis were true.
5. **Test** the prediction with an experiment or new observations.
6. **Share** the results so others can check and repeat them.

Then the loop starts again, because every answer raises new questions.

## What to take away

Science is less about knowing and more about *how* we come to know. In the next lesson, you'll practise the most important step: turning a hunch into a prediction that could fail.`,
        },
        {
          title: 'From hunch to hypothesis',
          type: 'article',
          body: `Every investigation starts with a hunch: *"I think my plants grow faster near the window."* A hunch is a fine beginning, but you can't test it yet. Science needs something sharper.

## Questions you can actually answer

Good scientific questions are **specific** and **measurable**.

- Vague: "Is sunlight good for plants?"
- Testable: "Do basil seedlings grow taller in six hours of daily sunlight than in two?"

The second question tells you exactly what to measure (height), what to change (hours of light) and what to compare.

## The hypothesis

A **hypothesis** is a proposed explanation that leads to a prediction. A useful pattern is:

> **If** [I change this], **then** [I expect that], **because** [this is my reasoning].

*If basil seedlings get six hours of sunlight a day instead of two, then they will grow taller after three weeks, because more light allows more photosynthesis.*

Notice the "because". A hypothesis isn't a random guess: it connects to what we already know.

## Predictions that can fail

The power of a good prediction is that it sticks its neck out. If the six-hour basil is *not* taller, the hypothesis is in trouble. That risk is exactly what makes a confirmed prediction meaningful.

A prediction that fits every possible result ("the plants might grow differently") tells you nothing.

## What to take away

- Narrow your question until you know what to measure.
- Write your hypothesis as *if / then / because*.
- Prefer predictions that could clearly turn out wrong.`,
        },
        {
          title: 'Quiz: good questions and hypotheses',
          type: 'quiz',
          quiz: {
            questions: [
              {
                prompt: 'Which statement is scientific in Karl Popper’s sense (falsifiable)?',
                options: [
                  'Everything happens for a reason.',
                  'Water at sea level boils at 100 °C.',
                  'Some things are simply beyond understanding.',
                  'The universe has a hidden purpose.',
                ],
                correct: [1],
                explanation:
                  'Only the boiling-point claim could be shown false by an observation: heat water at sea level and measure. The others can’t be tested by any observation, so science can’t settle them.',
              },
              {
                prompt: 'Which is the most testable question?',
                options: [
                  'Is exercise good for you?',
                  'Does music help people?',
                  'Do students who sleep 8 hours recall more words the next morning than students who sleep 5?',
                  'Why do people like stories?',
                ],
                correct: [2],
                explanation:
                  'It names what changes (hours of sleep), what to measure (words recalled) and who to compare. The others are interesting but too vague to test directly.',
              },
              {
                prompt: 'What makes a prediction scientifically valuable?',
                options: [
                  'It fits every possible result.',
                  'It is made by an expert.',
                  'It could clearly turn out wrong.',
                  'It is very general.',
                ],
                correct: [2],
                explanation:
                  'A prediction that risks failure tells you something when it succeeds. One that fits any result can never be tested.',
              },
            ],
          },
        },
      ],
    },
    {
      title: 'Testing ideas fairly',
      lessons: [
        {
          title: 'Designing a fair test',
          type: 'article',
          body: `You've got a hypothesis. Now you need a test that answers it **fairly**, so that the result can only come from the thing you're investigating.

## Three kinds of variables

- The **independent variable** is what *you* change on purpose (hours of light).
- The **dependent variable** is what you *measure* to see the effect (plant height).
- **Controlled variables** are everything you keep the *same*: the type of seed, pot size, soil, water, temperature.

If the six-hour plants also got more water, you'd never know whether the light or the water made the difference. That mix-up is called a **confounding variable**, and good experiments are designed to remove them.

## The control group

A **control group** gets everything *except* the change you're testing. It gives you a baseline to compare against. In medicine, the control group often receives a **placebo**, a dummy treatment that looks identical to the real one. People can feel better simply because they *expect* to, so a placebo separates the real effect from the expectation.

## Randomise and repeat

- **Randomisation**: assign plants (or people) to groups by chance, so hidden differences spread out evenly.
- **Blinding**: where possible, keep participants, and even researchers, from knowing who is in which group, so expectations can't tip the result.
- **Replication**: one plant per group proves little. Many plants, and ideally repeated experiments by other people, make a result trustworthy.

## What to take away

Change one thing, measure one thing, keep everything else equal, and compare against a control. It sounds simple, and most bad science breaks one of these rules.`,
        },
        {
          title: 'Evidence, uncertainty and peer review',
          type: 'article',
          body: `Your experiment is done and the numbers are in. Now comes the part where honest thinking matters most: deciding what the results actually mean.

## Correlation is not causation

Two things can rise and fall together without one causing the other. Ice-cream sales and sunburns both increase in summer, but ice cream doesn't cause sunburn: **hot, sunny weather** drives both. When you see a link between A and B, always ask: could a third factor explain both? Could B actually be causing A?

Controlled experiments are powerful precisely because they can separate cause from mere correlation.

## Size and chance

Small samples are easily fooled by luck. If you flip a coin four times and get three heads, that's not evidence of a trick coin. Flip it a thousand times and the picture becomes clear. Scientists use **statistics** to estimate how likely a result is to be a fluke, and they trust large, repeated studies more than single small ones.

## Confidence, not certainty

Scientists rarely say "proven". They speak of evidence that is **strong** or **weak**, and of conclusions held with more or less **confidence**. Even well-established theories stay open to revision if new evidence demands it. That isn't weakness. It's what lets science correct its own mistakes.

## Peer review

Before results are published in a scientific journal, other experts examine them in a process called **peer review**. They check the methods, the analysis and whether the conclusions follow from the data. It isn't perfect, but it catches many errors. The real test comes after publication, when other scientists try to **replicate** the findings.

## What to take away

When you meet a claim, ask: How big was the study? Was there a control? Could something else explain it? Has anyone repeated it?`,
        },
        {
          title: 'Final quiz: testing ideas fairly',
          type: 'quiz',
          quiz: {
            questions: [
              {
                prompt:
                  'You test whether a fertiliser helps tomatoes grow. Which is the dependent variable?',
                options: [
                  'Whether the fertiliser is used',
                  'The amount of water each plant gets',
                  'The weight of tomatoes each plant produces',
                  'The type of tomato seed',
                ],
                correct: [2],
                explanation:
                  'The dependent variable is what you measure to see the effect: here, the tomato yield. The fertiliser is the independent variable; water and seed type should be controlled.',
              },
              {
                prompt: 'Why do medical trials often give the control group a placebo?',
                options: [
                  'To save money on real medicine',
                  'To separate the treatment’s real effect from the effect of expecting to get better',
                  'Because placebos always work',
                  'To make the trial shorter',
                ],
                correct: [1],
                explanation:
                  'People can improve just because they expect to. A placebo group shows how big that expectation effect is, so the real treatment can be compared fairly.',
              },
              {
                prompt:
                  'Towns with more fire engines at a fire tend to have more damage. What is the most likely explanation?',
                options: [
                  'Fire engines cause damage',
                  'Bigger fires bring more engines and also cause more damage',
                  'Firefighters are careless',
                  'The data must be wrong',
                ],
                correct: [1],
                explanation:
                  'A third factor, the size of the fire, drives both. It’s a classic case of correlation without the causation people first assume.',
              },
              {
                prompt: 'Which of these make a result more trustworthy? (Choose all that apply.)',
                kind: 'multiple',
                options: [
                  'A larger sample',
                  'Replication by other scientists',
                  'A confident press release',
                  'Random assignment to groups',
                ],
                correct: [0, 1, 3],
                explanation:
                  'Large samples, independent replication and randomisation all reduce the role of chance and bias. Confidence in a press release says nothing about the evidence.',
              },
            ],
          },
        },
      ],
    },
  ],
};
