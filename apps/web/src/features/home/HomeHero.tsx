import { ArrowRight, Pause, Play } from 'lucide-react';
import { useRef, useState } from 'react';
import { Link } from 'react-router';
import { buttonStyles } from '../../components/ui/button';
import { cn } from '../../lib/cn';
import { useMe } from '../auth/auth.api';
import { RotatingText } from './RotatingText';

/** The second line of the headline changes; the first phrase is the one screen readers hear. */
const PHRASES = [
  'Build skills that move you forward.',
  'Explore ideas that expand your knowledge.',
  'Develop skills for your future.',
  'Turn what you learn into real-world ability.',
];

const TRUST = ['Practical knowledge.', 'Meaningful skills.', 'Learning that moves you forward.'];

/** True when the visitor asked for less motion, or for less data (a "data saver" mode). */
function prefersStillHero(): boolean {
  if (typeof window === 'undefined') return true;
  const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  const saveData =
    (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData ??
    false;
  return reduceMotion || saveData;
}

/**
 * The top of the home page: a full-width dark scene with a looping video of an open book whose
 * knowledge rises as symbols of different subjects, and the headline on the left.
 * The scene is dark in both themes, so its text colours are fixed rather than theme tokens.
 */
export function HomeHero() {
  const { data: user } = useMe();
  const [still] = useState(prefersStillHero);
  const [playing, setPlaying] = useState(!still);
  const videoRef = useRef<HTMLVideoElement>(null);

  function togglePlayback() {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      void video.play();
      setPlaying(true);
    } else {
      video.pause();
      setPlaying(false);
    }
  }

  return (
    <section aria-labelledby="hero-title" className="relative isolate overflow-hidden bg-[#07061a]">
      {/* The background scene. It's decoration, so screen readers skip it (aria-hidden). */}
      <div aria-hidden className="absolute inset-0 -z-10">
        {still ? (
          <img
            src="/visuals/hero-poster.webp"
            alt=""
            className="h-full w-full object-cover object-[72%_center]"
          />
        ) : (
          <video
            ref={videoRef}
            className="hero-video h-full w-full object-cover object-[72%_center]"
            poster="/visuals/hero-poster.webp"
            autoPlay
            muted
            loop
            playsInline
            preload="auto"
            tabIndex={-1}
          >
            {/* Smaller screens get the 720p file (about half the size). */}
            <source src="/visuals/hero-1280.mp4" type="video/mp4" media="(max-width: 1024px)" />
            <source src="/visuals/hero-1920.mp4" type="video/mp4" />
          </video>
        )}
        {/* Shade the text side (the top on phones) so the white text stays easy to read. */}
        <div className="absolute inset-0 bg-linear-to-b from-[#07061a] via-[#07061a]/85 to-[#07061a]/30 lg:bg-linear-to-r lg:from-[#07061a] lg:via-[#07061a]/80 lg:to-transparent" />
        {/* Luminous colour: soft violet and magenta light behind the words, like dawn. */}
        <div className="absolute -top-40 -left-40 size-[640px] rounded-full bg-[#6d28d9]/35 blur-[120px]" />
        <div className="absolute -bottom-48 left-1/4 size-[520px] rounded-full bg-[#db2777]/25 blur-[120px]" />
        {/* A thin sunrise-coloured horizon along the bottom edge. */}
        <div className="absolute inset-x-0 bottom-0 h-[3px] bg-brand-gradient opacity-90" />
      </div>

      <div className="hero-content container-wide flex min-h-[min(88vh,820px)] items-center py-20 sm:py-28">
        <div className="max-w-[780px]">
          <p
            className="hero-fade inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.07] px-3.5 py-1.5 text-[13px] font-medium text-[#ece6ff] backdrop-blur-md"
            style={{ animationDelay: '0ms' }}
          >
            <span className="size-1.5 rounded-full bg-[#ffb21e] shadow-[0_0_10px_#ffb21e]" />
            Learn at your own pace. Grow with every lesson.
          </p>

          <h1
            id="hero-title"
            className="mt-7 text-[34px] leading-[1.08] font-semibold tracking-[-0.02em] text-white sm:text-[54px] lg:text-[62px]"
          >
            <span className="hero-fade block" style={{ animationDelay: '120ms' }}>
              Learn something new.
            </span>
            <span className="hero-fade mt-1 block" style={{ animationDelay: '300ms' }}>
              <RotatingText phrases={PHRASES} className="text-glow-gradient-children" />
            </span>
          </h1>

          <p
            className="hero-fade mt-7 max-w-[560px] text-[17px] leading-relaxed text-pretty text-[#d6d1e6] sm:text-lg"
            style={{ animationDelay: '480ms' }}
          >
            Explore expertly structured courses, understand concepts through focused lessons, and
            put your knowledge into practice. Whether you’re learning something from scratch or
            strengthening your existing skills, take the next step towards your personal and
            professional goals.
          </p>

          <div
            className="hero-fade mt-9 flex flex-wrap items-center gap-3"
            style={{ animationDelay: '640ms' }}
          >
            <Link to="/courses" className={buttonStyles('primary', 'lg')}>
              Explore Courses <ArrowRight className="size-4" aria-hidden />
            </Link>
            <Link
              to={user ? '/home' : '/signup'}
              className={cn(
                buttonStyles('ghost', 'lg'),
                'border border-white/25 bg-white/[0.08] text-white backdrop-blur-md hover:bg-white/15 focus-visible:outline-[#ffb21e]',
              )}
            >
              {/* Someone already signed in goes on learning instead of signing up again. */}
              {user ? 'Go to My Dashboard' : 'Start Learning for Free'}
            </Link>
          </div>

          <p
            className="hero-fade mt-8 flex flex-wrap items-center gap-x-3 gap-y-1 text-[14px] font-medium text-[#bdb6d6]"
            style={{ animationDelay: '800ms' }}
          >
            {TRUST.map((part, i) => (
              <span key={part} className="inline-flex items-center gap-3">
                {i > 0 && <span aria-hidden className="size-1 rounded-full bg-[#ffb21e]" />}
                {part}
              </span>
            ))}
          </p>
        </div>
      </div>

      {!still && (
        <button
          type="button"
          onClick={togglePlayback}
          aria-label={playing ? 'Pause background video' : 'Play background video'}
          className="absolute right-4 bottom-5 grid size-10 place-items-center rounded-full border border-white/20 bg-black/35 text-white/85 backdrop-blur-md transition-colors hover:bg-black/55 hover:text-white focus-visible:outline-[#ffb21e] sm:right-6 sm:bottom-6"
        >
          {playing ? (
            <Pause className="size-4" aria-hidden />
          ) : (
            <Play className="size-4" aria-hidden />
          )}
        </button>
      )}
    </section>
  );
}
