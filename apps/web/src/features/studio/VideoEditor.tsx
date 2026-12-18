import { Captions, Film, Link2, Trash2, Upload } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import {
  formatDuration,
  YOUTUBE_LICENSE_LABELS,
  YOUTUBE_LICENSES,
  type StudioLesson,
  type YoutubeLicense,
  youtubeEmbedUrl,
} from '@meridian/shared';
import { YouTubeCredit } from '../learning/player/VideoLesson';
import { cn } from '../../lib/cn';
import { TextField } from '../../components/form/fields';
import { Button } from '../../components/ui/button';
import { ApiRequestError } from '../../lib/api';
import { readVideoDuration, uploadFile } from '../../lib/upload';
import { useLessonMutations } from './studio.api';

const megabytes = (bytes: number) => `${(bytes / 1024 / 1024).toFixed(1)} MB`;
const fail = (e: unknown) =>
  toast.error(e instanceof ApiRequestError ? e.message : 'Something went wrong.');

/**
 * A video lesson plays either a file the instructor uploads, or a YouTube video.
 * This chooses between them; the parts below handle each one.
 */
export function VideoEditor({
  lesson,
  courseId,
  courseSlug,
}: {
  lesson: StudioLesson;
  courseId: string;
  courseSlug: string;
}) {
  const [source, setSource] = useState<'file' | 'youtube'>(
    lesson.video.youtube ? 'youtube' : 'file',
  );
  return (
    <div className="space-y-6">
      <div
        className="inline-flex items-center gap-1 rounded-full bg-surface-2 p-1"
        role="group"
        aria-label="Where the video comes from"
      >
        {(
          [
            ['file', 'Upload a file', Upload],
            ['youtube', 'YouTube link', Link2],
          ] as const
        ).map(([value, label, Icon]) => (
          <button
            key={value}
            type="button"
            aria-pressed={source === value}
            onClick={() => setSource(value)}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-semibold transition-colors',
              source === value ? 'bg-surface text-ink shadow-card' : 'text-muted hover:text-ink',
            )}
          >
            <Icon className="size-4" aria-hidden /> {label}
          </button>
        ))}
      </div>
      {source === 'youtube' ? (
        <YouTubeSource lesson={lesson} courseId={courseId} />
      ) : (
        <FileSource lesson={lesson} courseId={courseId} courseSlug={courseSlug} />
      )}
    </div>
  );
}

function YouTubeSource({ lesson, courseId }: { lesson: StudioLesson; courseId: string }) {
  const { setYouTube, removeYouTube } = useLessonMutations(courseId, lesson.id);
  const [url, setUrl] = useState('');
  const [license, setLicense] = useState<YoutubeLicense | ''>('');
  const [minutes, setMinutes] = useState('');
  const [needsLength, setNeedsLength] = useState(false);
  const current = lesson.video.youtube;

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!license) {
      toast.error('Choose whose video this is.');
      return;
    }
    const durationSec = minutes ? Math.round(Number(minutes) * 60) : undefined;
    setYouTube.mutate(
      { url, license, ...(durationSec ? { durationSec } : {}) },
      {
        onSuccess: () => {
          setUrl('');
          setMinutes('');
          setNeedsLength(false);
          toast.success('Video added');
        },
        onError: (err) => {
          if (err instanceof ApiRequestError && err.code === 'DURATION_REQUIRED')
            setNeedsLength(true);
          fail(err);
        },
      },
    );
  }

  return (
    <div className="space-y-6">
      {current && (
        <div className="space-y-3">
          <iframe
            src={youtubeEmbedUrl(current.videoId)}
            title={current.title}
            className="aspect-video w-full rounded-2xl bg-black"
            allow="encrypted-media; picture-in-picture; fullscreen"
            loading="lazy"
          />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <YouTubeCredit video={current} />
            <Button
              variant="ghost"
              disabled={removeYouTube.isPending}
              onClick={() => removeYouTube.mutate(undefined, { onError: fail })}
            >
              <Trash2 className="size-4" aria-hidden /> Remove video
            </Button>
          </div>
          <p className="text-sm text-muted">{formatDuration(lesson.durationSec)}</p>
        </div>
      )}

      <form onSubmit={submit} className="space-y-4 rounded-2xl border border-line p-5">
        <TextField
          label={current ? 'Replace with another YouTube link' : 'YouTube link'}
          placeholder="https://www.youtube.com/watch?v=…"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          required
          maxLength={300}
        />
        <fieldset className="space-y-2">
          <legend className="text-sm font-semibold text-ink">Whose video is this?</legend>
          {YOUTUBE_LICENSES.map((value) => (
            <label key={value} className="flex items-center gap-2.5 text-[15px] text-ink">
              <input
                type="radio"
                name="youtube-license"
                value={value}
                checked={license === value}
                onChange={() => setLicense(value)}
                className="size-4 accent-[var(--color-accent)]"
              />
              {YOUTUBE_LICENSE_LABELS[value]}
            </label>
          ))}
          <p className="text-sm text-muted">
            Creative Commons (CC BY) videos may be used anywhere, with credit; Meridian shows the
            credit under the video. Other people’s videos may only be used in free courses.
          </p>
        </fieldset>
        {needsLength && (
          <TextField
            label="Length in minutes"
            type="number"
            inputMode="decimal"
            min={0.1}
            step={0.1}
            value={minutes}
            onChange={(e) => setMinutes(e.target.value)}
            hint="YouTube didn’t tell us how long this video is."
            required
          />
        )}
        <Button type="submit" disabled={setYouTube.isPending}>
          {setYouTube.isPending
            ? 'Checking with YouTube…'
            : current
              ? 'Replace video'
              : 'Add video'}
        </Button>
      </form>
    </div>
  );
}

/** Upload, replace or remove the lesson's video file, and manage its caption files. */
function FileSource({
  lesson,
  courseId,
  courseSlug,
}: {
  lesson: StudioLesson;
  courseId: string;
  courseSlug: string;
}) {
  const { setLesson, removeVideo, removeCaption } = useLessonMutations(courseId, lesson.id);
  const [progress, setProgress] = useState<number | null>(null);
  const [captionFile, setCaptionFile] = useState<File | null>(null);
  const [language, setLanguage] = useState('en');
  const [label, setLabel] = useState('English');
  const [captionBusy, setCaptionBusy] = useState(false);

  async function uploadVideo(file: File) {
    let duration: number;
    try {
      duration = await readVideoDuration(file); // read in the browser, before uploading
    } catch {
      toast.error('This video can’t be read. Use an MP4 (H.264) or WebM file.');
      return;
    }
    setProgress(0);
    try {
      const result = await uploadFile<{ lesson: StudioLesson }>(
        `/studio/lessons/${lesson.id}/video`,
        { durationSec: String(Math.round(duration)), file },
        setProgress,
      );
      setLesson(result.lesson);
      toast.success('Video uploaded');
    } catch (e) {
      fail(e);
    } finally {
      setProgress(null);
    }
  }

  async function uploadCaption() {
    if (!captionFile) return;
    setCaptionBusy(true);
    try {
      const result = await uploadFile<{ lesson: StudioLesson }>(
        `/studio/lessons/${lesson.id}/captions`,
        { language, label, file: captionFile },
      );
      setLesson(result.lesson);
      setCaptionFile(null);
      toast.success('Captions added');
    } catch (e) {
      fail(e);
    } finally {
      setCaptionBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      {lesson.video.uploaded ? (
        <div className="space-y-4">
          {/* Plays through the same access-checked address learners use. */}
          <video
            key={lesson.durationSec}
            controls
            preload="metadata"
            className="aspect-video w-full rounded-2xl bg-black"
            src={`/api/v1/learn/${courseSlug}/lessons/${lesson.id}/video`}
          />
          <p className="text-sm text-muted">
            {formatDuration(lesson.durationSec)}
            {lesson.video.sizeBytes !== null && ` · ${megabytes(lesson.video.sizeBytes)}`}
          </p>
        </div>
      ) : (
        <div className="grid aspect-video place-items-center rounded-2xl border-2 border-dashed border-line bg-surface-2/50 text-center">
          <div>
            <Film className="mx-auto size-8 text-muted" aria-hidden />
            <p className="mt-3 font-semibold text-ink">No video yet</p>
            <p className="text-sm text-muted">MP4 (H.264) or WebM, up to 1 GB.</p>
          </div>
        </div>
      )}

      {progress !== null ? (
        <div className="space-y-2" role="status">
          <div className="flex justify-between text-sm font-medium">
            <span className="text-ink">Uploading…</span>
            <span className="tabular-nums text-muted">{progress}%</span>
          </div>
          <div
            className="h-2 rounded-full bg-surface-2"
            role="progressbar"
            aria-label="Upload progress"
            aria-valuenow={progress}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className="h-full rounded-full bg-ember transition-[width]"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap gap-3">
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-on-accent hover:bg-accent-hover">
            <Upload className="size-4" aria-hidden />
            {lesson.video.uploaded ? 'Replace video' : 'Upload video'}
            <input
              type="file"
              accept="video/mp4,video/webm"
              className="sr-only"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                if (file) void uploadVideo(file);
              }}
            />
          </label>
          {lesson.video.uploaded && (
            <Button
              variant="ghost"
              disabled={removeVideo.isPending}
              onClick={() => removeVideo.mutate(undefined, { onError: fail })}
            >
              <Trash2 className="size-4" aria-hidden /> Remove video
            </Button>
          )}
        </div>
      )}

      <section aria-labelledby="captions-title" className="space-y-4 border-t border-line pt-6">
        <h3 id="captions-title" className="flex items-center gap-2 font-bold text-ink">
          <Captions className="size-5 text-muted" aria-hidden /> Captions
        </h3>
        <p className="text-sm text-muted">
          Captions make videos usable for people who are deaf or hard of hearing, and for anyone
          watching without sound. Upload WebVTT (.vtt) files.
        </p>
        {lesson.video.captions.length > 0 && (
          <ul className="divide-y divide-line rounded-xl border border-line">
            {lesson.video.captions.map((c, index) => (
              <li
                key={`${c.language}-${index}`}
                className="flex items-center justify-between gap-3 px-4 py-3"
              >
                <span className="text-[15px] text-ink">
                  {c.label} <span className="text-muted">({c.language})</span>
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => removeCaption.mutate(index, { onError: fail })}
                >
                  Remove
                </Button>
              </li>
            ))}
          </ul>
        )}
        <div className="grid gap-3 sm:grid-cols-[1fr_120px_160px_auto] sm:items-end">
          <label className="space-y-1.5">
            <span className="text-sm font-semibold text-ink">Caption file</span>
            <input
              type="file"
              accept=".vtt,text/vtt"
              onChange={(e) => setCaptionFile(e.target.files?.[0] ?? null)}
              className="block w-full text-sm text-muted file:mr-3 file:rounded-full file:border-0 file:bg-surface-2 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-ink"
            />
          </label>
          <TextField
            label="Language"
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            maxLength={10}
          />
          <TextField
            label="Label"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            maxLength={40}
          />
          <Button
            variant="secondary"
            disabled={!captionFile || captionBusy || !language || !label}
            onClick={() => void uploadCaption()}
          >
            Add
          </Button>
        </div>
      </section>
    </div>
  );
}
