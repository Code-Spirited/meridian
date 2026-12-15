import { Captions, Film, Trash2, Upload } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { formatDuration, type StudioLesson } from '@meridian/shared';
import { TextField } from '../../components/form/fields';
import { Button } from '../../components/ui/button';
import { ApiRequestError } from '../../lib/api';
import { readVideoDuration, uploadFile } from '../../lib/upload';
import { useLessonMutations } from './studio.api';

const megabytes = (bytes: number) => `${(bytes / 1024 / 1024).toFixed(1)} MB`;
const fail = (e: unknown) =>
  toast.error(e instanceof ApiRequestError ? e.message : 'Something went wrong.');

/** Upload, replace or remove the lesson's video, and manage its caption files. */
export function VideoEditor({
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
