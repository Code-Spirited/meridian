import {
  ArrowRight,
  BadgeCheck,
  Bot,
  ChevronDown,
  Flame,
  Gift,
  MessagesSquare,
  NotebookPen,
  PenTool,
  Smartphone,
  Sparkles,
  type LucideIcon,
} from 'lucide-react';
import { Link } from 'react-router';
import { APP_NAME, formatPrice } from '@meridian/shared';
import { Reveal } from '../../components/motion/Reveal';
import { buttonStyles } from '../../components/ui/button';
import { cn } from '../../lib/cn';
import { useMe } from '../auth/auth.api';
import { useCourses } from '../catalog/catalog.api';

/*
 * The home page after the hero. Each section answers one question a first-time visitor has
 * (the pattern Coursera's "Why people choose Coursera" and good course pages follow):
 *   Why learn here? → How does it work? → What does it cost? → Can I teach? → Questions left?
 * Every claim is a real feature of the platform. No invented reviews, logos or numbers.
 */

function SectionHeading({
  eyebrow,
  title,
  intro,
  id,
}: {
  eyebrow: string;
  title: string;
  intro?: string;
  id: string;
}) {
  return (
    <Reveal className="mx-auto max-w-2xl text-center">
      <p className="eyebrow text-accent-text">{eyebrow}</p>
      <h2
        id={id}
        className="mt-3 text-[34px] leading-[1.1] font-semibold tracking-[-0.02em] text-balance text-ink sm:text-[44px]"
      >
        {title}
      </h2>
      {intro && <p className="mt-4 text-lg text-pretty text-muted">{intro}</p>}
    </Reveal>
  );
}

/* ─── Why Meridian: a bento grid of real features ───────────────────────── */

type Feature = { icon: LucideIcon; title: string; text: string; tint: string };

const FEATURES: Feature[] = [
  {
    icon: NotebookPen,
    title: 'Notes beside every lesson',
    text: 'Jot down ideas as you learn. They stay with the lesson, ready when you review.',
    tint: 'from-[#38bdf8] to-[#4f46e5]',
  },
  {
    icon: MessagesSquare,
    title: 'Ask the instructor',
    text: 'Post a question under any lesson and get an answer from the person who teaches it.',
    tint: 'from-[#fb7185] to-[#f97316]',
  },
  {
    icon: Flame,
    title: 'Streaks that keep you going',
    text: 'See your progress grow day by day, and pick up exactly where you left off.',
    tint: 'from-[#fbbf24] to-[#ea580c]',
  },
  {
    icon: Smartphone,
    title: 'Learn anywhere',
    text: 'Phone, tablet or laptop, in light or dark mode. Your progress follows you.',
    tint: 'from-[#34d399] to-[#0d9488]',
  },
];

export function WhyMeridian() {
  return (
    <section aria-labelledby="why-title" className="mx-auto max-w-7xl px-5 pt-24 sm:px-8 sm:pt-32">
      <SectionHeading
        id="why-title"
        eyebrow={`Why learn with ${APP_NAME}`}
        title="Everything you need to learn well"
        intro="Clear lessons are only the start. These tools help you understand faster and stay motivated."
      />
      <div className="mt-14 grid gap-5 lg:grid-cols-3 lg:grid-rows-2">
        {/* The star feature, large: the AI tutor. */}
        <Reveal variant="zoom" className="lg:row-span-2">
          <article className="relative isolate flex h-full flex-col overflow-hidden rounded-[var(--radius-panel)] bg-linear-to-br from-feature-from via-feature-via to-feature-to p-8 text-white shadow-float">
            <div
              aria-hidden
              className="absolute -right-20 -bottom-24 -z-10 size-72 rounded-full bg-[#ffb21e]/40 blur-3xl"
            />
            <span className="grid size-12 place-items-center rounded-2xl bg-white/15 ring-1 ring-white/25">
              <Bot className="size-6" aria-hidden />
            </span>
            <h3 className="mt-6 font-display text-[28px] leading-tight font-semibold">
              An AI tutor that knows your lesson
            </h3>
            <p className="mt-3 text-[15px] leading-relaxed text-white/85">
              Stuck on an idea? Ask in your own words. The tutor answers from the lesson you’re
              studying, so its help stays on topic, and it’s there at any hour.
            </p>
            <div className="mt-auto pt-8">
              <div className="rounded-2xl bg-white/10 p-4 text-[14px] ring-1 ring-white/20 backdrop-blur-sm">
                <p className="text-white/75">You</p>
                <p className="mt-1">Why does a DNS lookup come before the request?</p>
                <p className="mt-3 inline-flex items-center gap-1.5 text-[#ffd27a]">
                  <Sparkles className="size-3.5" aria-hidden /> Tutor
                </p>
                <p className="mt-1 text-white/90">
                  Your browser needs the server’s address first. DNS turns the name into that
                  address, like looking up a number before you call…
                </p>
              </div>
            </div>
          </article>
        </Reveal>

        {FEATURES.map((f, i) => (
          <Reveal key={f.title} delay={i * 90}>
            <article className="group h-full rounded-card border border-line bg-surface p-6 transition-shadow hover:shadow-float">
              <span
                className={cn(
                  'grid size-11 place-items-center rounded-xl bg-linear-to-br text-white shadow-[0_10px_20px_-10px_rgb(0_0_0/0.4)] transition-transform group-hover:-translate-y-0.5',
                  f.tint,
                )}
              >
                <f.icon className="size-5" aria-hidden />
              </span>
              <h3 className="mt-5 text-lg font-bold tracking-tight text-ink">{f.title}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-muted">{f.text}</p>
            </article>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

/* ─── Free and paid: what learning costs ────────────────────────────────── */

export function FreeAndPaid() {
  const { data } = useCourses({ sort: 'newest' });
  const items = data?.items ?? [];
  const free = items.filter((c) => c.priceCents === 0);
  const paid = items.filter((c) => c.priceCents > 0);
  const prices = paid.map((c) => c.priceCents);
  const from = prices.length ? formatPrice(Math.min(...prices), paid[0]!.currency) : null;

  return (
    <section
      aria-labelledby="price-title"
      className="mx-auto max-w-7xl px-5 pt-24 sm:px-8 sm:pt-32"
    >
      <SectionHeading
        id="price-title"
        eyebrow="Simple pricing"
        title="Start free. Go deeper when you’re ready."
        intro="No subscriptions and no surprises: free courses stay free, and a paid course is a single payment."
      />
      <div className="mt-14 grid gap-5 md:grid-cols-2">
        <Reveal variant="left">
          <article className="flex h-full flex-col rounded-[var(--radius-panel)] border border-line bg-surface p-8">
            <span className="grid size-12 place-items-center rounded-2xl bg-success-soft text-success">
              <Gift className="size-6" aria-hidden />
            </span>
            <p className="mt-6 eyebrow text-muted">Free courses</p>
            <p className="mt-2 font-display text-[44px] leading-none font-semibold text-ink">₹0</p>
            <p className="mt-4 text-[15px] leading-relaxed text-muted">
              Full courses, not samples: every lesson, quiz and certificate, free.
            </p>
            {free.length > 0 && (
              <ul className="mt-5 space-y-2 text-[15px] text-ink">
                {free.map((c) => (
                  <li key={c.id} className="flex items-center gap-2.5">
                    <BadgeCheck className="size-4 shrink-0 text-success" aria-hidden />
                    {c.title}
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-auto pt-8">
              <Link to="/courses?price=free" className={buttonStyles('secondary', 'lg')}>
                See free courses
              </Link>
            </div>
          </article>
        </Reveal>

        <Reveal variant="right" delay={100}>
          <article className="relative isolate flex h-full flex-col overflow-hidden rounded-[var(--radius-panel)] border border-transparent bg-surface p-8 [background:linear-gradient(var(--surface),var(--surface))_padding-box,var(--brand-gradient)_border-box]">
            <div
              aria-hidden
              className="absolute -top-24 -right-24 -z-10 size-64 rounded-full bg-[#c026d3]/15 blur-3xl"
            />
            <span className="grid size-12 place-items-center rounded-2xl bg-button-gradient text-white">
              <Sparkles className="size-6" aria-hidden />
            </span>
            <p className="mt-6 eyebrow text-muted">Paid courses</p>
            <p className="mt-2 font-display text-[44px] leading-none font-semibold text-ink">
              {from ? (
                <>
                  <span className="mr-2 align-middle font-sans text-base font-medium text-muted">
                    from
                  </span>
                  {from}
                </>
              ) : (
                'One price'
              )}
            </p>
            <p className="mt-4 text-[15px] leading-relaxed text-muted">
              Deeper, in-depth courses. Pay once, securely through Razorpay (UPI, cards, net
              banking), and learn at your own pace.
            </p>
            {paid.length > 0 && (
              <ul className="mt-5 space-y-2 text-[15px] text-ink">
                {paid.map((c) => (
                  <li key={c.id} className="flex items-center justify-between gap-4">
                    <span className="flex items-center gap-2.5">
                      <BadgeCheck className="size-4 shrink-0 text-accent-text" aria-hidden />
                      {c.title}
                    </span>
                    <span className="font-mono text-[13px] text-muted">
                      {formatPrice(c.priceCents, c.currency)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-auto pt-8">
              <Link to="/courses?price=paid" className={buttonStyles('primary', 'lg')}>
                See paid courses <ArrowRight className="size-4" aria-hidden />
              </Link>
            </div>
          </article>
        </Reveal>
      </div>
    </section>
  );
}

/* ─── Teach ─────────────────────────────────────────────────────────────── */

export function TeachBand() {
  return (
    <section
      aria-labelledby="teach-title"
      className="mx-auto max-w-7xl px-5 pt-24 sm:px-8 sm:pt-32"
    >
      <Reveal>
        <div className="grid items-center gap-8 rounded-[var(--radius-panel)] border border-line bg-surface-2 p-8 sm:p-12 md:grid-cols-[auto_1fr_auto]">
          <span className="grid size-16 place-items-center rounded-2xl bg-linear-to-br from-[#fbbf24] to-[#ea580c] text-white shadow-[0_16px_32px_-14px_rgb(234_88_12/0.7)]">
            <PenTool className="size-7" aria-hidden />
          </span>
          <div>
            <h2
              id="teach-title"
              className="text-[28px] leading-tight font-semibold tracking-[-0.01em] text-ink sm:text-[32px]"
            >
              Know something worth teaching?
            </h2>
            <p className="mt-2 max-w-xl text-[15px] leading-relaxed text-muted">
              Build a course in the {APP_NAME} Studio with videos, articles and quizzes. Our team
              reviews it, then learners everywhere can find it.
            </p>
          </div>
          <Link to="/teach" className={buttonStyles('secondary', 'lg')}>
            Start teaching
          </Link>
        </div>
      </Reveal>
    </section>
  );
}

/* ─── FAQ ───────────────────────────────────────────────────────────────── */

const FAQ = [
  {
    q: 'Are the free courses really free?',
    a: 'Yes. Free courses include every lesson and quiz, and you earn a certificate when you finish. You only need a free account so we can save your progress.',
  },
  {
    q: 'How do paid courses work?',
    a: 'You pay once for the course, through Razorpay’s secure checkout (UPI, cards, net banking and more). There’s no subscription. Look for the free preview lessons on a course’s page to try it before you buy.',
  },
  {
    q: 'Do I get a certificate?',
    a: 'Yes. Finish all the lessons in a course and you’ll receive a certificate with your name. You can download it as a PDF and share its public link, so anyone can check that it’s genuine.',
  },
  {
    q: 'How long do I have to finish a course?',
    a: 'As long as you need. Courses are self-paced, and Meridian remembers where you stopped.',
  },
  {
    q: 'Can I learn on my phone?',
    a: 'Yes. Meridian works in any modern browser on phones, tablets and computers, and your progress is the same everywhere.',
  },
];

export function Faq() {
  return (
    <section aria-labelledby="faq-title" className="mx-auto max-w-3xl px-5 pt-24 sm:px-8 sm:pt-32">
      <SectionHeading id="faq-title" eyebrow="Questions" title="Good to know" />
      <Reveal className="mt-12">
        <div className="divide-y divide-line border-y border-line">
          {FAQ.map((item) => (
            <details key={item.q} className="group py-1">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 text-left text-[17px] font-semibold text-ink [&::-webkit-details-marker]:hidden">
                {item.q}
                <ChevronDown
                  className="size-5 shrink-0 text-muted transition-transform duration-300 group-open:rotate-180"
                  aria-hidden
                />
              </summary>
              <p className="pb-6 text-[15px] leading-relaxed text-muted">{item.a}</p>
            </details>
          ))}
        </div>
      </Reveal>
    </section>
  );
}

/* ─── Final call to action ──────────────────────────────────────────────── */

export function FinalCta() {
  const { data: user } = useMe();
  return (
    <section aria-labelledby="cta-title" className="px-5 pt-24 pb-24 sm:px-8 sm:pt-32">
      <Reveal variant="zoom">
        <div className="relative isolate mx-auto max-w-7xl overflow-hidden rounded-[28px] bg-[#0b0a24] px-8 py-16 text-center text-white sm:px-16 sm:py-20">
          {/* Luminous gradient light, the brand's sunrise colours. */}
          <div aria-hidden className="absolute inset-0 -z-10">
            <div className="absolute -top-32 -left-20 size-[420px] rounded-full bg-[#4f46e5]/60 blur-[100px]" />
            <div className="absolute -right-24 -bottom-40 size-[460px] rounded-full bg-[#db2777]/50 blur-[110px]" />
            <div className="absolute top-1/3 left-1/2 size-[300px] -translate-x-1/2 rounded-full bg-[#f97316]/30 blur-[100px]" />
          </div>
          <h2
            id="cta-title"
            className="mx-auto max-w-2xl text-[34px] leading-[1.1] font-semibold tracking-[-0.02em] text-balance sm:text-[48px]"
          >
            Your next skill is <span className="text-glow-gradient">one lesson away</span>
          </h2>
          <p className="mx-auto mt-5 max-w-xl text-lg text-white/80">
            {user
              ? 'Pick up where you left off, or start something new today.'
              : 'Create your free account in under a minute and start learning today.'}
          </p>
          <div className="mt-9 flex flex-wrap justify-center gap-3">
            <Link
              to={user ? '/home' : '/signup'}
              className={cn(
                buttonStyles('secondary', 'lg'),
                'border-0 bg-white text-[#0f1430] hover:bg-white/90',
              )}
            >
              {user ? 'Go to My Dashboard' : 'Start Learning for Free'}
            </Link>
            <Link
              to="/courses"
              className={cn(
                buttonStyles('ghost', 'lg'),
                'border border-white/30 text-white hover:bg-white/10 focus-visible:outline-white',
              )}
            >
              Explore Courses
            </Link>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
