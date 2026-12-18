import { Check } from 'lucide-react';
import { APP_NAME } from '@meridian/shared';
import { Reveal } from '../../components/motion/Reveal';

type Step = {
  image: 'learn' | 'practise' | 'prove';
  label: string;
  title: string;
  body: string;
  points: string[];
  alt: string;
};

/*
 * Every promise here is a real feature of the platform: video and article lessons with an
 * AI tutor that answers from the lesson, quizzes that explain each answer, and certificates
 * with a public page anyone can use to check them.
 */
const STEPS: Step[] = [
  {
    image: 'learn',
    label: 'Learn',
    title: 'Learn from lessons that click',
    body: 'Bite-sized videos and clear, friendly articles that build on each other, step by step. Learn on your schedule and jump back in exactly where you left off.',
    points: [
      'Every course is reviewed before it goes live',
      'Stuck? Ask the AI tutor about the lesson',
    ],
    alt: 'A video lesson on a laptop, with golden light flowing from the screen into an open notebook of notes.',
  },
  {
    image: 'practise',
    label: 'Practise',
    title: 'Practise until it sticks',
    body: 'Quick quizzes after each topic turn what you read into what you know. Answers come with the why, so even a mistake moves you forward.',
    points: ['Explanations, not just scores', 'Try again as often as you like'],
    alt: 'A glass quiz card with four answers, the correct one glowing gold with a tick.',
  },
  {
    image: 'prove',
    label: 'Prove',
    title: 'Prove it to the world',
    body: 'Finish a course and earn a certificate with your name on it. Share its public link with employers, teachers or friends: anyone can check that it’s genuine.',
    points: ['Download it as a PDF', 'A public link to verify it'],
    alt: 'A certificate of achievement with a gold sun seal and a saffron ribbon.',
  },
];

/** "Learn → Practise → Prove": how the platform works, told as you scroll. */
export function HowItWorks() {
  return (
    <section
      aria-labelledby="how-title"
      className="mx-auto max-w-6xl overflow-x-clip px-5 pt-24 sm:px-8 sm:pt-32"
    >
      <Reveal className="mx-auto max-w-2xl text-center">
        <p className="eyebrow text-accent-text">How {APP_NAME} works</p>
        <h2
          id="how-title"
          className="mt-3 text-3xl font-bold tracking-tight text-balance text-ink sm:text-[42px] sm:leading-[1.1]"
        >
          From curious to confident
        </h2>
        <p className="mt-4 text-lg text-muted">
          Three steps between you and a new skill, and you set the pace.
        </p>
      </Reveal>

      <div className="relative mt-16 sm:mt-20">
        {/* The "meridian": a golden line that draws itself down the page as you scroll. */}
        <div
          aria-hidden
          className="meridian-line absolute top-0 bottom-0 left-1/2 hidden w-px lg:block"
        />

        <ol className="space-y-20 lg:space-y-32">
          {STEPS.map((step, i) => {
            const flip = i % 2 === 1;
            return (
              <li
                key={step.image}
                className="relative grid items-center gap-8 lg:grid-cols-2 lg:gap-24"
              >
                {/* A glowing marker where this step meets the meridian line. */}
                <Reveal
                  variant="zoom"
                  className="absolute top-1/2 left-1/2 hidden -translate-x-1/2 -translate-y-1/2 lg:block"
                >
                  <span aria-hidden className="meridian-dot block size-3.5 rounded-full" />
                </Reveal>

                <Reveal
                  variant={flip ? 'right' : 'left'}
                  className={flip ? 'lg:order-2' : undefined}
                >
                  <figure className="group overflow-hidden rounded-[6px] bg-[#0b0907] shadow-float ring-1 ring-black/5 dark:ring-white/10">
                    <div className="aspect-[16/10] overflow-hidden transition-transform duration-700 ease-out group-hover:scale-[1.03]">
                      <img
                        src={`/visuals/${step.image}-1600.webp`}
                        srcSet={`/visuals/${step.image}-800.webp 800w, /visuals/${step.image}-1600.webp 1600w`}
                        sizes="(min-width: 1024px) 540px, 100vw"
                        alt={step.alt}
                        loading="lazy"
                        decoding="async"
                        className="parallax h-full w-full object-cover"
                      />
                    </div>
                  </figure>
                </Reveal>

                <Reveal delay={140} className={flip ? 'lg:order-1' : undefined}>
                  <div className="flex items-center gap-3">
                    <span className="grid size-9 place-items-center rounded-full bg-accent text-sm font-bold text-on-accent shadow-[0_0_24px_-4px_var(--accent)]">
                      {i + 1}
                    </span>
                    <span className="eyebrow text-accent-text">{step.label}</span>
                  </div>
                  <h3 className="mt-5 text-2xl font-bold tracking-tight text-ink sm:text-[32px] sm:leading-tight">
                    {step.title}
                  </h3>
                  <p className="mt-4 text-lg leading-relaxed text-pretty text-muted">{step.body}</p>
                  <ul className="mt-6 space-y-2.5">
                    {step.points.map((point) => (
                      <li key={point} className="flex items-center gap-2.5 text-[15px] text-ink">
                        <Check className="size-4 shrink-0 text-success" aria-hidden />
                        {point}
                      </li>
                    ))}
                  </ul>
                </Reveal>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
