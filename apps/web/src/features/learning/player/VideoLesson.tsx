import { CheckCircle2, ChevronDown, ExternalLink } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import {
  youtubeEmbedUrl,
  youtubeWatchUrl,
  type PlayerLessonResponse,
  type YoutubeVideo,
} from '@meridian/shared';
import { Button } from '../../../components/ui/button';
import { api } from '../../../lib/api';
import { cn } from '../../../lib/cn';

const SPEEDS = [0.75, 1, 1.25, 1.5, 2];
const SAVE_EVERY_SEC = 10;
const COMPLETE_AT = 0.9; // watching 90% counts as finished: many people skip the last seconds

/**
 * A video lesson. We use the browser's own player controls: they're reliable, work with the
 * keyboard and screen readers, support fullscreen and picture-in-picture, and fit each
 * device (phones get their native player). Around it we add what learning needs:
 * resume where you stopped, a clear speed choice, captions, a transcript, and completion.
 */
export function VideoLesson({
  slug,
  data,
  onWatched,
}: {
  slug: string;
  data: PlayerLessonResponse;
  onWatched: () => void;
}) {
  const { lesson, access } = data;
  const videoRef = useRef<HTMLVideoElement>(null);
  const lastSaved = useRef(0);
  const completedRef = useRef(data.completed);
  const [speed, setSpeed] = useState(1);
  const base = `/api/v1/learn/${slug}/lessons/${lesson.id}`;
  const enrolled = access === 'enrolled';

  function savePosition(seconds: number) {
    if (!enrolled) return;
    lastSaved.current = seconds;
    void api
      .put(`/learn/${slug}/lessons/${lesson.id}/position`, { positionSec: Math.floor(seconds) })
      .catch(() => {
        // Losing one position update is harmless; the next one will catch up.
      });
  }

  // Save the position when leaving the lesson or closing the tab.
  useEffect(() => {
    const video = videoRef.current;
    const onLeave = () => video && video.currentTime > 0 && savePosition(video.currentTime);
    window.addEventListener('pagehide', onLeave);
    return () => {
      window.removeEventListener('pagehide', onLeave);
      onLeave();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lesson.id]);

  if (!lesson.video?.available) {
    return (
      <p className="rounded-card bg-surface p-6 text-muted shadow-card">
        This video isn’t available yet.
      </p>
    );
  }

  if (lesson.video.youtube) {
    return (
      <div className="space-y-4">
        <YouTubePlayer video={lesson.video.youtube} />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <YouTubeCredit video={lesson.video.youtube} />
          {data.completed ? (
            <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-success">
              <CheckCircle2 className="size-4" aria-hidden /> Watched
            </p>
          ) : (
            enrolled && (
              <Button
                variant="secondary"
                onClick={() => {
                  completedRef.current = true;
                  onWatched();
                }}
              >
                <CheckCircle2 className="size-4" aria-hidden /> Mark as watched
              </Button>
            )
          )}
        </div>
        <Transcript text={lesson.video.transcript} />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <video
        ref={videoRef}
        controls
        playsInline
        preload="metadata"
        className="aspect-video w-full rounded-2xl bg-black shadow-float"
        src={`${base}/video`}
        onLoadedMetadata={(e) => {
          const video = e.currentTarget;
          video.playbackRate = speed;
          // Resume, unless you'd stopped in the last few seconds (then start over).
          const resumeAt = data.positionSec ?? 0;
          if (resumeAt > 5 && resumeAt < video.duration - 5) video.currentTime = resumeAt;
        }}
        onTimeUpdate={(e) => {
          const video = e.currentTarget;
          if (Math.abs(video.currentTime - lastSaved.current) >= SAVE_EVERY_SEC)
            savePosition(video.currentTime);
          if (
            enrolled &&
            !completedRef.current &&
            video.duration &&
            video.currentTime / video.duration >= COMPLETE_AT
          ) {
            completedRef.current = true;
            onWatched();
          }
        }}
        onPause={(e) => savePosition(e.currentTarget.currentTime)}
      >
        {lesson.video.captions.map((c, i) => (
          <track
            key={c.index}
            kind="captions"
            src={`${base}/captions/${c.index}`}
            srcLang={c.language}
            label={c.label}
            default={i === 0}
          />
        ))}
        Your browser can’t play this video.
      </video>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          className="flex items-center gap-1 rounded-full bg-surface-2 p-1"
          role="group"
          aria-label="Playback speed"
        >
          {SPEEDS.map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={speed === s}
              onClick={() => {
                setSpeed(s);
                if (videoRef.current) videoRef.current.playbackRate = s;
              }}
              className={cn(
                'rounded-full px-3 py-1 text-[13px] font-semibold tabular-nums transition-colors',
                speed === s ? 'bg-surface text-ink shadow-card' : 'text-muted hover:text-ink',
              )}
            >
              {s}×
            </button>
          ))}
        </div>
        {data.completed && (
          <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-success">
            <CheckCircle2 className="size-4" aria-hidden /> Watched
          </p>
        )}
      </div>

      <Transcript text={lesson.video.transcript} />
    </div>
  );
}

/** The words spoken in the video, folded away until asked for. */
function Transcript({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  if (!text.trim()) return null;
  return (
    <div className="rounded-card bg-surface shadow-card">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between px-6 py-4 text-left font-semibold text-ink"
      >
        Transcript
        <ChevronDown
          className={cn('size-4 text-muted transition-transform', open && 'rotate-180')}
          aria-hidden
        />
      </button>
      {open && (
        <p className="border-t border-line px-6 py-5 text-[15px] leading-relaxed whitespace-pre-wrap text-ink/90">
          {text}
        </p>
      )}
    </div>
  );
}

/**
 * YouTube's privacy-enhanced player (youtube-nocookie.com): YouTube sets no tracking cookies
 * until the viewer presses play. `title` names the frame for screen readers.
 */
function YouTubePlayer({ video }: { video: YoutubeVideo }) {
  return (
    <iframe
      src={youtubeEmbedUrl(video.videoId)}
      title={video.title}
      className="aspect-video w-full rounded-2xl bg-black shadow-float"
      allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen"
      referrerPolicy="strict-origin-when-cross-origin"
      loading="lazy"
    />
  );
}

const LICENSE_NOTE = {
  own: null,
  'cc-by': 'Licensed under CC BY',
  standard: 'Shared from YouTube',
} as const;

/** Credit for the video's creator, as the Creative Commons licence requires. */
export function YouTubeCredit({ video }: { video: YoutubeVideo }) {
  const note = LICENSE_NOTE[video.license];
  return (
    <p className="min-w-0 text-sm text-muted">
      Video:{' '}
      <a
        href={youtubeWatchUrl(video.videoId)}
        target="_blank"
        rel="noreferrer"
        className="font-medium text-ink underline decoration-line underline-offset-4 hover:decoration-accent"
      >
        {video.title}
        <ExternalLink className="ml-1 inline size-3.5 align-[-2px]" aria-hidden />
        <span className="sr-only"> (opens YouTube)</span>
      </a>{' '}
      by{' '}
      <a
        href={video.channelUrl}
        target="_blank"
        rel="noreferrer"
        className="underline decoration-line underline-offset-4 hover:text-ink"
      >
        {video.channel}
      </a>
      {note && <> · {note}</>}
    </p>
  );
}
