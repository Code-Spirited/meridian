import type { SeedCourse } from '../types.js';

/*
 * Every passage quoted in this course is long out of copyright (public domain):
 * Shakespeare (1609), Coleridge (1798), Austen (1813), Wordsworth (1815 revision of a 1807
 * poem), Melville (1851), Dickens (1859) and Dickinson (published 1891).
 */
export const theArtOfCloseReading: SeedCourse = {
  slug: 'the-art-of-close-reading',
  title: 'The Art of Close Reading: Stories and Poems',
  subtitle:
    'Notice what great writers are really doing, and get far more from every book and poem you read.',
  category: 'literature',
  level: 'beginner',
  priceCents: 24_900, // ₹249
  tags: ['literature', 'reading', 'poetry', 'fiction', 'close reading', 'writing'],
  description: `Have you ever finished a famous novel or poem and wondered what everyone else saw in it? The secret isn't a special talent. It's a set of **reading habits** anyone can learn.

This course teaches you to read like a writer: to notice who is telling a story and why it matters, how a single image can carry a whole feeling, and how sound and rhythm make a poem sing. Every example comes from classic, public-domain writing by Shakespeare, Dickens, Austen, Wordsworth, Dickinson and Melville.

You'll finish with a simple routine that makes any text open up, whether you're studying for an exam or reading for the joy of it.`,
  outcomes: [
    'Read a passage slowly and annotate what you notice',
    'Explain how a narrator’s point of view shapes a story',
    'Recognise imagery, metaphor and simile, and say what they add',
    'Hear how sound and rhythm create meaning in poetry',
    'Use a five-step routine to read any text closely',
  ],
  requirements: ['A love of stories, or the wish to find one', 'No literature background needed'],
  audience: [
    'Students studying literature at school or university',
    'Book-club members who want richer discussions',
    'Aspiring writers who want to learn from the classics',
  ],
  sections: [
    {
      title: 'Reading slowly, seeing more',
      lessons: [
        {
          title: 'What close reading is',
          type: 'article',
          isPreview: true,
          body: `Most of the time we read for **what happens**. Close reading asks a different question: **how** does the writing make us think and feel what we do?

## Slow down

Take the opening of Charles Dickens's *A Tale of Two Cities* (1859):

> It was the best of times, it was the worst of times, it was the age of wisdom, it was the age of foolishness…

Read quickly, it's just a famous line. Read closely, you notice the **pattern**: pair after pair of opposites, each starting "it was the…". The repetition builds a rhythm like a drumbeat, and the opposites tell you, before a single character appears, that this is a book about a world split in two.

That is close reading: noticing a choice, then asking what it *does*.

## Read with a pencil

**Annotating** means marking a text as you read. Try three simple marks:

- **Underline** words or phrases that stand out or repeat.
- **Circle** anything surprising, strange or beautiful.
- **Write a question** in the margin when something puzzles you.

Your questions are not signs of failure. They are usually the doorway to the most interesting ideas.

## Look for patterns and breaks

Writers build patterns (repeated words, images, sentence shapes) and then **break** them for effect. When a long run of sentences suddenly gives way to a short one, pay attention. Something important is happening.

## What to take away

Close reading is noticing plus asking "why?". In the next lesson, you'll apply it to the most important choice in any story: who is telling it.`,
        },
        {
          title: 'Who is telling the story?',
          type: 'article',
          body: `Every story is told by someone, and that someone decides what we see, what we hear and what we're never told. Noticing the **narrator** is one of the quickest ways to read more deeply.

## Points of view

- **First person** ("I"): a character tells the story. We share their thoughts, but only *their* view. Herman Melville's *Moby-Dick* (1851) opens with one of the most famous first-person lines: "Call me Ishmael." Instantly we're in conversation with a voice.
- **Third person limited** ("she", "he"): the narrator stays close to one character's thoughts while still describing them from outside.
- **Third person omniscient**: an all-knowing narrator who can move into anyone's mind and comment on the action.

## The narrator has a personality

Jane Austen's *Pride and Prejudice* (1813) begins:

> It is a truth universally acknowledged, that a single man in possession of a good fortune, must be in want of a wife.

Read it closely. Is it *really* universally acknowledged? The narrator is being **ironic**, saying one thing while meaning another. What follows shows it's the families who want a rich husband for their daughters. From the very first sentence, we learn to trust the narrator's wit, and to read between the lines.

## Unreliable narrators

Sometimes a narrator misunderstands, hides things or even lies. We call this an **unreliable narrator**. Spotting the gap between what the narrator says and what we can see for ourselves is one of reading's great pleasures.

## What to take away

Always ask: Who is telling this? What can they know? What might they be leaving out? And how do they feel about what they're describing?`,
        },
        {
          title: 'Quiz: reading slowly',
          type: 'quiz',
          quiz: {
            questions: [
              {
                prompt:
                  'In “It was the best of times, it was the worst of times…”, what technique creates the drumbeat rhythm?',
                options: [
                  'Rhyme at the end of each line',
                  'Repeating “it was the…” with pairs of opposites',
                  'A first-person narrator',
                  'Very long, complex words',
                ],
                correct: [1],
                explanation:
                  'The repeated opening words and the paired opposites build a rhythm, and those opposites signal a world split in two.',
              },
              {
                prompt: '“Call me Ishmael.” What point of view does this line suggest?',
                options: [
                  'First person',
                  'Third person limited',
                  'Third person omniscient',
                  'Second person',
                ],
                correct: [0],
                explanation:
                  'The narrator speaks as “I” (here, “me”), directly to the reader: a first-person narrator.',
              },
              {
                prompt:
                  'Austen’s narrator says a rich single man “must be in want of a wife”, while the novel shows families wanting rich husbands for their daughters. This is an example of:',
                options: ['Simile', 'Irony', 'Rhyme', 'Omniscience'],
                correct: [1],
                explanation:
                  'Irony is saying one thing while meaning another. The “universal truth” is really a gentle joke about the people who believe it.',
              },
            ],
          },
        },
      ],
    },
    {
      title: 'How poems work',
      lessons: [
        {
          title: 'Images, metaphors and similes',
          type: 'article',
          body: `Poems often say the most with the fewest words, and **figurative language** is how they do it. Instead of explaining a feeling, a poet shows us a picture that makes us feel it.

## Imagery

**Imagery** is language that appeals to the senses: sight, sound, touch, taste and smell. In William Wordsworth's "I Wandered Lonely as a Cloud" (first published in 1807; these lines are from his 1815 revision), the speaker suddenly sees:

> A host, of golden daffodils;
> Beside the lake, beneath the trees,
> Fluttering and dancing in the breeze.

We don't just learn that there were flowers. We *see* the gold and *feel* the movement.

## Simile

A **simile** compares two things using "like" or "as". Wordsworth's title is one: the speaker wanders "lonely as a cloud", drifting, detached, alone. The comparison sets up the joy of the daffodils that follows.

## Metaphor

A **metaphor** says one thing *is* another. Emily Dickinson opens a poem with:

> "Hope" is the thing with feathers –
> That perches in the soul –

Hope becomes a small bird: light, living, able to sing through storms. One image tells us how hope *feels*, better than a paragraph of explanation could.

## Personification

**Personification** gives human qualities to non-human things. Wordsworth's daffodils are "dancing", as if they were joyful people.

## What to take away

When you meet an image, ask: What two things are being connected? What qualities carry across? And how does the comparison make me feel?`,
        },
        {
          title: 'Sound and rhythm',
          type: 'article',
          body: `Poems are made to be heard. Even read silently, their **sound** and **rhythm** shape meaning. Try reading every example in this lesson aloud.

## Rhythm and metre

Spoken English has stressed and unstressed syllables. Poets arrange them into patterns called **metre**. The most famous is **iambic pentameter**: five pairs of beats per line, each going *da-DUM*. Listen to Shakespeare's Sonnet 18 (1609):

> Shall I compare thee to a summer's day?

*shall I | com-PARE | thee TO | a SUM | mer's DAY*: five gentle heartbeats. Note that "compare thee to a summer's day" is itself the question of a simile, and the whole sonnet answers it.

## Rhyme

**End rhyme** links lines together and makes them memorable. In a sonnet, the final **rhyming couplet** often lands like a conclusion:

> So long as men can breathe or eyes can see,
> So long lives this, and this gives life to thee.

Shakespeare's claim: as long as people read this poem, the person it praises will live on in it. And here we are, more than four hundred years later, proving him right.

## The music of letters

- **Alliteration**: repeating the first sounds of nearby words. Samuel Taylor Coleridge's *The Rime of the Ancient Mariner* (1798) is full of it: "The fair breeze blew, the white foam flew, / The furrow followed free". You can almost feel the ship rushing forward.
- **Assonance**: repeating vowel sounds within words, which can make lines feel smooth or mournful.

Sound effects are rarely decoration. Soft sounds can soothe, hard sounds can strike, and a broken rhythm can mirror a broken feeling.

## A five-step routine for any text

1. **Read it twice**, once for meaning, once slowly with a pencil.
2. **Mark** repetitions, surprises and questions.
3. **Notice the voice**: who speaks, and how do they feel?
4. **Find the images** and ask what they connect.
5. **Listen** to the sound, then ask how everything works together.`,
        },
        {
          title: 'Final quiz: how poems work',
          type: 'quiz',
          quiz: {
            questions: [
              {
                prompt: '“I wandered lonely as a cloud” is an example of:',
                options: ['Metaphor', 'Simile', 'Rhyming couplet', 'Unreliable narrator'],
                correct: [1],
                explanation:
                  'It compares the speaker to a cloud using “as”, which makes it a simile.',
              },
              {
                prompt: '“‘Hope’ is the thing with feathers” is an example of:',
                options: ['Simile', 'Alliteration', 'Metaphor', 'Iambic pentameter'],
                correct: [2],
                explanation:
                  'Hope is described as being a bird, with no “like” or “as”: that’s a metaphor.',
              },
              {
                prompt: 'How many stressed beats are in a line of iambic pentameter?',
                options: ['Three', 'Four', 'Five', 'Ten'],
                correct: [2],
                explanation:
                  '“Penta” means five: five iambs, each an unstressed syllable followed by a stressed one, so five stressed beats in ten syllables.',
              },
              {
                prompt: 'Which of these are sound devices? (Choose all that apply.)',
                kind: 'multiple',
                options: ['Alliteration', 'Assonance', 'Personification', 'Rhyme'],
                correct: [0, 1, 3],
                explanation:
                  'Alliteration, assonance and rhyme are all about sound. Personification is a kind of figurative language: giving human qualities to non-human things.',
              },
            ],
          },
        },
      ],
    },
  ],
};
