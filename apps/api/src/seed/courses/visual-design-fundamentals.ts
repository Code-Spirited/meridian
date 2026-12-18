import type { SeedCourse } from '../types.js';

export const visualDesignFundamentals: SeedCourse = {
  slug: 'visual-design-fundamentals',
  title: 'Visual Design Fundamentals',
  subtitle:
    'Hierarchy, contrast, alignment, space, color and type: the principles behind interfaces that feel effortless.',
  category: 'design',
  level: 'beginner',
  tags: ['design', 'ui design', 'typography', 'color', 'layout', 'accessibility'],
  description: `Why do some screens feel calm and obvious, while others feel noisy and confusing, even when they contain the same information? The difference is rarely talent. It's a small set of **principles** that designers apply again and again.

This course teaches six of them: **hierarchy**, **contrast**, **alignment**, **whitespace**, **color** and **typography**. Each lesson explains one principle, shows how it guides the eye, and gives you a practical rule of thumb you can use right away, whether you design slides, documents, websites or apps.

No design software is required. You'll learn to *see* design first; tools come later.`,
  outcomes: [
    'Create a clear visual hierarchy so people know where to look first',
    'Use contrast to emphasize what matters, and meet accessibility guidelines',
    'Align elements to a grid so layouts feel orderly',
    'Use whitespace to group related things and give content room to breathe',
    'Choose a small, purposeful color palette',
    'Pick and pair fonts, and set comfortable sizes and line lengths',
  ],
  requirements: ['No design experience needed', 'Any device for looking at examples'],
  audience: [
    'Developers who want their interfaces to look professional',
    'People who create slides, documents or social media graphics',
    'Beginners considering a career in UI or product design',
  ],
  sections: [
    {
      title: 'Seeing like a designer',
      lessons: [
        {
          title: 'Visual hierarchy: where the eye goes first',
          type: 'article',
          isPreview: true,
          body: `Before anyone reads a single word, their eyes have already decided where to look first, second and third. **Visual hierarchy** is the arrangement of elements so that this order matches what's most important.

## The tools of hierarchy

You create hierarchy by making some elements stand out more than others. The main levers:

| Lever | Stands out more when it is… |
| --- | --- |
| Size | larger |
| Weight | bolder |
| Color | more saturated, or the only colored thing |
| Contrast | darker on light (or lighter on dark) |
| Position | higher up, or nearer the top-left in left-to-right languages |
| Space | surrounded by more empty space |

## Fewer levels, clearer page

A common beginner mistake is making *everything* important: big titles, bold labels, colored icons, all at once. When everything shouts, nothing is heard. Good interfaces usually have only **three or four levels**: a main heading, section headings, body text and quiet details such as dates and labels.

## The squint test

Here's a professional trick. Step back from your screen and **squint** until the text blurs. What do you still see? Those are the elements at the top of your hierarchy. If the most important thing (the main heading, the main button) isn't visible when squinting, the hierarchy needs work.

## Hierarchy is about meaning

Hierarchy isn't decoration. It answers the questions people silently ask on every screen: *Where am I? What is this? What should I do next?* On a course page, for example, the course title, what you'll learn, and the main action button should win the squint test. The footer shouldn't.

## Practice

Open a website you use often and squint at it. List the first three things you notice. Are they the three most important things on the page?`,
        },
        {
          title: 'Watch: visual hierarchy in a picture',
          type: 'video',
          isPreview: true,
          youtube: {
            videoId: 'tlyyq4XhZ_Y',
            title: 'Principles of Design: Visual Hierarchy',
            channel: 'Ctrl+Paint',
            channelUrl: 'https://www.youtube.com/@ctrlpainter',
            license: 'cc-by',
            durationSec: 333,
          },
        },
        {
          title: 'Contrast: making differences obvious',
          type: 'article',
          body: `**Contrast** means making different things look clearly different. It's how the eye separates a heading from body text, a button from its background, an error from a normal message.

## Contrast for emphasis

The most important rule: **if two things are different, make them very different**. A heading at 18px above text at 16px looks like a mistake; a heading at 28px clearly looks like a heading. Weak contrast creates confusion, strong contrast creates clarity.

You can create contrast with size, weight, color, shape or space. Using **one strong difference** usually works better than several weak ones.

## Contrast for readability

Text must stand out enough from its background to be read comfortably, by everyone, including people with low vision, older eyes, or a phone in bright sunlight.

The **WCAG** (Web Content Accessibility Guidelines) measure this with a **contrast ratio**, from 1:1 (no difference) to 21:1 (black on white). At the widely required **AA level**:

| Content | Minimum ratio |
| --- | --- |
| Normal text | 4.5 : 1 |
| Large text (about 24px, or 19px bold) | 3 : 1 |
| Icons, input borders, progress bars | 3 : 1 |

Light gray text on white is the most common failure. It may look elegant in a mock-up, but many people simply can't read it.

## Checking contrast

Free contrast checkers (search for "contrast checker") take two colors and give you the ratio. Browser developer tools also show it when you inspect text. Make checking a habit, especially for small text and for text placed on images.

## Don't rely on color alone

About 1 in 12 men and 1 in 200 women have some form of color vision deficiency. Never use color as the *only* signal: pair a red error border with an icon and a message, and mark a required field with a label, not only a color.`,
        },
        {
          title: 'Check your understanding: hierarchy and contrast',
          type: 'quiz',
          quiz: {
            questions: [
              {
                prompt: 'What is the purpose of the "squint test"?',
                options: [
                  'To check whether images are sharp',
                  'To see which elements stand out most when details blur',
                  'To measure exact contrast ratios',
                  'To test the page on a small screen',
                ],
                correct: [1],
                explanation:
                  'Squinting blurs details so only the strongest elements remain visible: a quick way to see your real hierarchy.',
              },
              {
                prompt: 'What WCAG AA contrast ratio does normal-size body text need?',
                options: ['2 : 1', '3 : 1', '4.5 : 1', '21 : 1'],
                correct: [2],
                explanation:
                  'Normal text needs at least 4.5:1. Large text and important shapes such as icons need at least 3:1.',
              },
              {
                prompt:
                  'Which approaches follow the principles in this section? (Choose all that apply.)',
                kind: 'multiple',
                options: [
                  'Making the heading clearly larger than the body text',
                  'Making every label bold so it’s easy to find',
                  'Showing errors with a red border, an icon and a message',
                  'Using light gray text on white for a refined look',
                ],
                correct: [0, 2],
                explanation:
                  'Strong, clear differences create hierarchy, and errors need more than color alone. Making everything bold flattens the hierarchy, and light gray on white usually fails contrast.',
              },
            ],
          },
        },
      ],
    },
    {
      title: 'Structure and space',
      lessons: [
        {
          title: 'Alignment and grids',
          type: 'article',
          body: `Look at any layout that feels "clean" and you'll find invisible lines everywhere: text edges, images and buttons all lining up. **Alignment** creates order; misalignment creates a vague feeling that something is off, even when people can't say what.

## Every element should line up with something

The simplest rule in layout: **nothing should be placed at random**. Each element's edge should line up with at least one other element. A heading and the paragraph below it start at the same left edge; cards in a row share the same top line.

## Left-aligned text for reading

For paragraphs in left-to-right languages, **left-aligned** text is easiest to read, because each line starts at the same place and the eye finds the next line easily. Centered text works for short pieces such as headings and short calls to action, but becomes tiring for anything longer than two or three lines. Justified text often creates uneven gaps between words on screens.

## Grids

A **grid** is a set of columns and gutters (the gaps between them) that elements snap to. Many web layouts use **12 columns**, because 12 divides neatly into halves, thirds and quarters. On phones, the same content might use just 4 columns.

Grids aren't about rigidity. They give you a small set of consistent widths and positions, so each new page doesn't need a hundred new decisions.

## A spacing scale

Alignment works together with consistent spacing. Professional design systems use a **spacing scale**, such as 4, 8, 12, 16, 24, 32, 48 and 64 pixels, and only those values. When every gap comes from the same scale, the page gets a steady rhythm. Meridian itself is built this way.

## Practice

Take a slide or document you made recently and draw vertical lines along the left edges of its elements. How many different starting positions do you find? Try reducing them to two or three.`,
        },
        {
          title: 'Whitespace: the power of empty space',
          type: 'article',
          body: `**Whitespace**, also called *negative space*, is the empty area around and between elements. It doesn't have to be white; it's simply space with nothing in it. Beginners tend to fill it. Experienced designers protect it.

## Whitespace groups things

Our eyes see things that are **close together as belonging together**. Psychologists call this the *law of proximity*. You can use it to organize a page without adding a single line or box:

- A label should be **closer** to its own input than to the input above.
- A heading should be **closer** to the section it introduces than to the section before it.
- Items in a card should be close together; cards should have more space between them.

If spacing is the same everywhere, nothing is grouped, and people have to work harder to understand the structure.

## Whitespace creates focus

Space around an element makes it stand out. A single button with plenty of room around it draws more attention than the same button squeezed between other things. This is why premium brands often use generous space: it signals confidence and calm.

## Whitespace helps reading

Comfortable reading needs space too:

- **Line height** (the space between lines) of about 1.5 to 1.7 times the font size for body text.
- **Line length** of roughly 50 to 75 characters. Longer lines make it hard to find the start of the next line.
- **Space between paragraphs**, so the text doesn't become a wall.

## But not too much

Whitespace has to be *purposeful*. Huge gaps between related items break groups apart, and on small screens every pixel counts. The goal is balance: related things close, unrelated things apart, and important things given room.`,
        },
        {
          title: 'Check your understanding: structure and space',
          type: 'quiz',
          quiz: {
            questions: [
              {
                prompt:
                  'Which alignment is usually easiest for reading long paragraphs in English?',
                options: ['Centered', 'Left-aligned', 'Right-aligned', 'Justified'],
                correct: [1],
                explanation:
                  'Left alignment gives every line the same starting point, so the eye finds the next line easily.',
              },
              {
                prompt:
                  'A form label sits exactly halfway between two inputs. What is the problem?',
                options: [
                  'The label is too small',
                  'It’s unclear which input the label belongs to',
                  'The form needs more colors',
                  'There is no problem',
                ],
                correct: [1],
                explanation:
                  'By the law of proximity, people group things that are close together. A label should be clearly closer to its own input.',
              },
              {
                prompt: 'Which line length is generally most comfortable for body text?',
                options: [
                  '10–20 characters',
                  '50–75 characters',
                  '120–150 characters',
                  'As wide as the screen',
                ],
                correct: [1],
                explanation:
                  'Around 50–75 characters per line balances reading rhythm and finding the next line.',
              },
            ],
          },
        },
      ],
    },
    {
      title: 'Color and type',
      lessons: [
        {
          title: 'Choosing colors with purpose',
          type: 'article',
          body: `Color is the most emotional tool in design, and the easiest to overuse. The goal isn't a beautiful rainbow; it's a **small palette where every color has a job**.

## A practical palette

Most professional interfaces get by with:

| Role | Example use | How many |
| --- | --- | --- |
| Neutrals | Backgrounds, text, borders | A range of 5–10 shades |
| Primary (accent) | Main buttons, links, active states | 1 color, a few shades |
| Semantic | Success, warning, error, information | 3–4 colors |

That's it. Neutrals do most of the work: in a typical interface, the large majority of the screen is neutral. The accent is rare, which is exactly why it draws attention.

## One accent, used sparingly

If the main button is the only element in your accent color, people find it instantly. If links, icons, headings, borders and backgrounds all use the same color, it stops meaning anything. A useful rule: **color should communicate, not decorate**.

## Meaning and consistency

Once a color has a meaning, keep it everywhere. If red means "error" or "danger", don't also use it for a sale banner. People learn your color language quickly, and inconsistency breaks their trust.

## Building shades

You'll need lighter and darker versions of colors: a soft background behind a tag, a darker shade for text, a hover state. Many designers start from one base color and create a scale of 9–10 shades from very light to very dark. Always check that text colors still meet the contrast ratios from the contrast lesson.

## Dark mode is its own palette

Inverting colors doesn't make a good dark theme. Pure black backgrounds with pure white text cause glare; softer dark grays and off-white text are easier on the eyes. Saturated colors often need to be lighter to stay readable on dark backgrounds. Design both themes on purpose.

## Practice

Look at an app you like and list every color you can see. Group them into neutrals, accent and semantic colors. You'll probably find fewer colors than you expected.`,
        },
        {
          title: 'Typography basics',
          type: 'article',
          body: `Most of what people do on screens is **read**. Typography (the choice and arrangement of type) is therefore one of the most important parts of design, even when nobody notices it. Good typography is invisible: people simply find the text easy and pleasant.

## Serif and sans-serif

- **Serif** fonts have small strokes ("feet") at the ends of letters. They often feel classic, editorial, trustworthy.
- **Sans-serif** fonts don't. They often feel modern, clean, neutral.

Both can be perfectly readable on today's screens. Choose based on the personality you want and the quality of the font.

## Fewer fonts

One well-made font family with several **weights** (regular, medium, semibold, bold) can carry an entire interface. If you pair fonts, two is usually the limit, for example a serif for headings and a sans-serif for text. More than that tends to look chaotic.

## A type scale

Just like spacing, font sizes work best when they come from a **scale**, a small set of sizes with clear steps between them. For example: 13, 15, 17, 20, 24, 32 and 40px. This prevents "almost the same" sizes that make hierarchy muddy.

## Comfortable reading

- **Body size:** at least 16px on screens; 17–18px for long reading.
- **Line height:** about 1.5–1.7 for body text; tighter (1.1–1.3) for large headings.
- **Line length:** about 50–75 characters.
- **Contrast:** at least 4.5:1, as you learned earlier.
- **Avoid long passages in all capitals or in italics**: both are slower to read.

## Weight and emphasis

Use bold to make something stand out, but sparingly. If half the page is bold, nothing is. The same goes for underlines: on the web, people expect underlined text to be a link.

## Bringing the course together

Typography uses every principle from this course: **hierarchy** through size and weight, **contrast** for readability, **alignment** for clean edges, **whitespace** through line height and margins, and **color** for meaning. Master these six, and you'll recognize good design wherever you see it.`,
        },
        {
          title: 'Watch: five techniques for better text layouts',
          type: 'video',
          youtube: {
            videoId: 'qzrKARm3v0w',
            title: '5 Techniques For BETTER Typography/Text Layouts! (Beginners)',
            channel: 'Seso',
            channelUrl: 'https://www.youtube.com/@SesoHQ',
            license: 'cc-by',
            durationSec: 463,
          },
        },
        {
          title: 'Final quiz: color and type',
          type: 'quiz',
          quiz: {
            questions: [
              {
                prompt:
                  'In a typical well-designed interface, which colors cover most of the screen?',
                options: [
                  'The accent color',
                  'Semantic colors such as red and green',
                  'Neutrals',
                  'A different color for each section',
                ],
                correct: [2],
                explanation:
                  'Neutrals do most of the work. The accent stays rare, which is why it stands out.',
              },
              {
                prompt:
                  'Why is it a problem to use your error color (red) for a promotional banner?',
                options: [
                  'Red is hard to print',
                  'It breaks the meaning people have learned for that color',
                  'Banners must always be blue',
                  'It is not a problem',
                ],
                correct: [1],
                explanation:
                  'Once a color has a meaning, keeping it consistent helps people understand your interface instantly.',
              },
              {
                prompt:
                  'Which settings make long body text comfortable to read? (Choose all that apply.)',
                kind: 'multiple',
                options: [
                  'At least 16px font size',
                  'Line height around 1.5–1.7',
                  'Long paragraphs in all capitals',
                  'Around 50–75 characters per line',
                ],
                correct: [0, 1, 3],
                explanation:
                  'Size, line height and line length all support reading. All capitals slow reading down.',
              },
              {
                prompt: 'How many font families does a typical clean interface need?',
                options: [
                  'One or two',
                  'Three to four',
                  'One per page',
                  'As many as possible for variety',
                ],
                correct: [0],
                explanation:
                  'One family with several weights, or a pair of two families, gives clear hierarchy without chaos.',
              },
            ],
          },
        },
      ],
    },
  ],
};
