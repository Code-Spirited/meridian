import { Pause, Play } from 'lucide-react';
import { useRef, useState, type CSSProperties } from 'react';
import { APP_NAME } from '@meridian/shared';
import { HomeSearch } from '../catalog/HomeSearch';

/** Words of the headline. Each one floats up and comes into focus, one after another. */
const PLAIN_WORDS = ['Learn', 'deeply.'];
const ACCENT_WORDS = ['Progress', 'steadily.'];
const WORD_STEP_MS = 110;

/** True when the visitor asked for less motion, or for less data (a "data saver" mode). */
function prefersStillHero(): boolean {
  if (typeof window === 'undefined') return true;
  const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  const saveData =
    (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData ??
    false;
  return reduceMotion || saveData;
}

function Word({ text, index, accent }: { text: string; index: number; accent?: boolean }) {
  const style = { animationDelay: `${150 + index * WORD_STEP_MS}ms` } as CSSProperties;
  return (
    <>
      <span className={accent ? 'hero-word hero-word-accent' : 'hero-word'} style={style}>
        {text}
      </span>{' '}
    </>
  );
}

/**
 * The top of the home page: a full-width dark scene with a looping video of an open book
 * whose knowledge rises as symbols of different subjects. The headline sits on the left.
 * The scene is dark in both themes, so its text colours are fixed rather than theme tokens.
 */
export function HomeHero({ freeCount }: { freeCount: number }) {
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
    <section aria-labelledby="hero-title" className="relative isolate overflow-hidden bg-[#0b0907]">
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
        {/* Shade the left side (top on phones) so the white text stays easy to read. */}
        <div className="absolute inset-0 bg-linear-to-b from-[#0b0907] via-[#0b0907]/80 to-[#0b0907]/25 lg:bg-linear-to-r lg:from-[#0b0907] lg:via-[#0b0907]/75 lg:to-transparent" />
        {/* A thin saffron "meridian" horizon along the bottom edge. */}
        <div className="absolute inset-x-0 bottom-0 h-px bg-linear-to-r from-transparent via-[#f5b21b]/60 to-transparent" />
      </div>

      <div className="hero-content mx-auto flex min-h-[min(86vh,780px)] max-w-6xl items-center px-5 py-20 sm:px-8 sm:py-28">
        <div className="max-w-xl">
          {freeCount > 0 && (
            <p
              className="hero-fade mb-7 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-3.5 py-1.5 text-[13px] font-medium text-[#e9dfd0] backdrop-blur-md"
              style={{ animationDelay: '0ms' }}
            >
              <span className="size-1.5 rounded-full bg-[#f5b21b] shadow-[0_0_10px_#f5b21b]" />
              {freeCount} free starter {freeCount === 1 ? 'course' : 'courses'} to begin with
            </p>
          )}
          <h1
            id="hero-title"
            className="text-[44px] leading-[1.05] font-bold tracking-[-0.035em] text-balance text-[#f8f3ea] sm:text-[64px]"
          >
            {PLAIN_WORDS.map((w, i) => (
              <Word key={w} text={w} index={i} />
            ))}
            <br className="hidden sm:block" />
            {ACCENT_WORDS.map((w, i) => (
              <Word key={w} text={w} index={PLAIN_WORDS.length + i} accent />
            ))}
          </h1>
          <p
            className="hero-fade mt-6 max-w-lg text-lg leading-relaxed text-pretty text-[#cfc4b4]"
            style={{ animationDelay: '650ms' }}
          >
            {APP_NAME} is a calm place to learn practical skills: carefully reviewed courses, short
            lessons, and quizzes that explain every answer.
          </p>
          <div className="hero-fade mt-10" style={{ animationDelay: '800ms' }}>
            <HomeSearch />
          </div>
        </div>
      </div>

      {!still && (
        <button
          type="button"
          onClick={togglePlayback}
          aria-label={playing ? 'Pause background video' : 'Play background video'}
          className="absolute right-4 bottom-4 grid size-10 place-items-center rounded-full border border-white/20 bg-black/35 text-white/85 backdrop-blur-md transition-colors hover:bg-black/55 hover:text-white focus-visible:outline-[#f5b21b] sm:right-6 sm:bottom-6"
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
