import { ImagePlus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { COURSE_LEVELS, updateCourseSchema, type UpdateCourseInput } from '@meridian/shared';
import { CourseCover } from '../../components/course/CourseCover';
import { FormAlert, TextAreaField, TextField } from '../../components/form/fields';
import { StringListField } from '../../components/form/StringListField';
import { Button } from '../../components/ui/button';
import { Spinner } from '../../components/ui/loader';
import { Markdown } from '../../components/ui/markdown';
import { useCategories } from '../../features/catalog/catalog.api';
import { useConfig } from '../../features/payments/payments.api';
import { useCourseMutations, useCourseUpdater } from '../../features/studio/studio.api';
import { ApiRequestError } from '../../lib/api';
import { cn } from '../../lib/cn';
import { uploadFile } from '../../lib/upload';
import type { StudioCourse } from '@meridian/shared';
import { useStudioCourseContext } from './StudioCourseLayout';

const levelLabel = {
  beginner: 'Beginner',
  intermediate: 'Intermediate',
  advanced: 'Advanced',
} as const;

function Card({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-card bg-surface p-6 shadow-card sm:p-8">
      <h2 className="text-lg font-bold tracking-tight text-ink">{title}</h2>
      {description && <p className="mt-1 text-sm text-muted">{description}</p>}
      <div className="mt-6 space-y-5">{children}</div>
    </section>
  );
}

function CoverCard({ course }: { course: StudioCourse }) {
  const update = useCourseUpdater();
  const { removeCover } = useCourseMutations(course.id);
  const [progress, setProgress] = useState<number | null>(null);

  async function upload(file: File) {
    setProgress(0);
    try {
      const { course: updated } = await uploadFile<{ course: StudioCourse }>(
        `/studio/courses/${course.id}/cover`,
        { file },
        setProgress,
      );
      update(updated);
      toast.success('Cover updated');
    } catch (e) {
      toast.error(e instanceof ApiRequestError ? e.message : 'Upload failed.');
    } finally {
      setProgress(null);
    }
  }

  return (
    <Card
      title="Cover image"
      description="Shown on course cards and the course page. Without one, a cover is generated from the category colors."
    >
      <div className="grid gap-6 sm:grid-cols-[280px_1fr] sm:items-center">
        <CourseCover
          slug={course.slug}
          color={course.category.color}
          imageUrl={course.coverImageUrl}
        />
        <div className="space-y-3">
          <label
            className={cn(
              'inline-flex cursor-pointer items-center gap-2 rounded-full border border-line bg-surface px-5 py-2.5 text-sm font-semibold text-ink hover:bg-surface-2',
              progress !== null && 'pointer-events-none opacity-60',
            )}
          >
            {progress !== null ? <Spinner /> : <ImagePlus className="size-4" aria-hidden />}
            {progress !== null ? `Uploading… ${progress}%` : 'Upload image'}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="sr-only"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                if (file) void upload(file);
              }}
            />
          </label>
          <p className="text-[13px] text-muted">
            JPG, PNG or WebP, up to 5 MB. It’s cropped to 16:9 (1280×720).
          </p>
          {course.coverImageUrl && (
            <Button
              variant="ghost"
              size="sm"
              disabled={removeCover.isPending}
              onClick={() => removeCover.mutate(undefined)}
            >
              <Trash2 className="size-4" aria-hidden /> Use the generated cover
            </Button>
          )}
        </div>
      </div>
    </Card>
  );
}

/** Free, or a price in rupees (stored in paise, the smallest unit: ₹499.50 → 49950; see ARCHITECTURE.md §10.1). */
function PriceField({
  priceCents,
  onChange,
  error,
  paymentsEnabled,
}: {
  priceCents: number;
  onChange: (cents: number) => void;
  error?: string;
  paymentsEnabled: boolean;
}) {
  const [text, setText] = useState(priceCents ? (priceCents / 100).toFixed(2) : '499.00');
  const paid = priceCents > 0;
  const toCents = (value: string) => Math.round(Number.parseFloat(value || '0') * 100) || 0;
  return (
    <fieldset className="space-y-3">
      <legend className="text-sm font-semibold text-ink">Price</legend>
      <div className="flex flex-wrap items-center gap-4">
        <label className="flex items-center gap-2 text-[15px] text-ink">
          <input
            type="radio"
            name="pricing"
            checked={!paid}
            onChange={() => onChange(0)}
            className="size-4 accent-[var(--accent-text)]"
          />
          Free
        </label>
        <label className="flex items-center gap-2 text-[15px] text-ink">
          <input
            type="radio"
            name="pricing"
            checked={paid}
            onChange={() => onChange(toCents(text) || 49_900)}
            className="size-4 accent-[var(--accent-text)]"
          />
          Paid
        </label>
        {paid && (
          <label className="flex items-center gap-2">
            <span className="text-[15px] text-muted" aria-hidden>
              ₹
            </span>
            <span className="sr-only">Price in Indian rupees</span>
            <input
              type="number"
              inputMode="decimal"
              min={1}
              max={99999}
              step={0.01}
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                onChange(toCents(e.target.value));
              }}
              className="h-11 w-32 rounded-xl border border-line bg-surface px-3.5 text-[15px] text-ink focus:border-accent-text focus:ring-4 focus:ring-accent/20 focus:outline-none"
            />
          </label>
        )}
      </div>
      {error && <p className="text-[13px] font-medium text-danger">{error}</p>}
      {paid && !paymentsEnabled && (
        <p className="rounded-xl bg-warning/10 px-4 py-3 text-[13px] text-ink">
          Payments aren’t switched on yet, so learners will see “Purchasing opens soon” until they
          are.
        </p>
      )}
    </fieldset>
  );
}

export function CourseDetailsPage() {
  const course = useStudioCourseContext();
  const { data: config } = useConfig();
  const { data: categories = [] } = useCategories();
  const { saveDetails } = useCourseMutations(course.id);
  const initial: UpdateCourseInput = {
    title: course.title,
    subtitle: course.subtitle,
    description: course.description,
    categorySlug: course.category.slug,
    level: course.level,
    priceCents: course.priceCents,
    tags: course.tags,
    outcomes: course.outcomes,
    requirements: course.requirements,
    audience: course.audience,
  };
  const [form, setForm] = useState<UpdateCourseInput>(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [showPreview, setShowPreview] = useState(false);
  const dirty = JSON.stringify(form) !== JSON.stringify(initial);
  const set = <K extends keyof UpdateCourseInput>(key: K, value: UpdateCourseInput[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  function save(e: React.FormEvent) {
    e.preventDefault();
    // Empty list entries are dropped, then the shared rules check everything.
    const cleaned = {
      ...form,
      tags: form.tags.filter((t) => t.trim()),
      outcomes: form.outcomes.filter((t) => t.trim()),
      requirements: form.requirements.filter((t) => t.trim()),
      audience: form.audience.filter((t) => t.trim()),
    };
    const parsed = updateCourseSchema.safeParse(cleaned);
    if (!parsed.success) {
      setErrors(Object.fromEntries(parsed.error.issues.map((i) => [String(i.path[0]), i.message])));
      toast.error('Some fields need attention.');
      return;
    }
    setErrors({});
    saveDetails.mutate(parsed.data, {
      onSuccess: (updated) => {
        setForm({ ...cleaned, title: updated.title });
        toast.success('Details saved');
      },
      onError: (err) =>
        toast.error(err instanceof ApiRequestError ? err.message : 'Couldn’t save.'),
    });
  }

  return (
    <form onSubmit={save} className="space-y-6" noValidate>
      <Card
        title="Basics"
        description="What learners see first, on cards and at the top of the course page."
      >
        <TextField
          label="Title"
          value={form.title}
          maxLength={120}
          onChange={(e) => set('title', e.target.value)}
          error={errors.title}
        />
        <TextField
          label="Subtitle"
          value={form.subtitle}
          maxLength={200}
          hint="One sentence: what will learners be able to do?"
          onChange={(e) => set('subtitle', e.target.value)}
          error={errors.subtitle}
        />
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="course-category" className="text-sm font-semibold text-ink">
              Category
            </label>
            <select
              id="course-category"
              value={form.categorySlug}
              onChange={(e) => set('categorySlug', e.target.value)}
              className="h-11 w-full rounded-xl border border-line bg-surface px-3 text-[15px] text-ink focus:border-accent-text focus:ring-4 focus:ring-accent/20 focus:outline-none"
            >
              {categories.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <label htmlFor="course-level" className="text-sm font-semibold text-ink">
              Level
            </label>
            <select
              id="course-level"
              value={form.level}
              onChange={(e) => set('level', e.target.value as UpdateCourseInput['level'])}
              className="h-11 w-full rounded-xl border border-line bg-surface px-3 text-[15px] text-ink focus:border-accent-text focus:ring-4 focus:ring-accent/20 focus:outline-none"
            >
              {COURSE_LEVELS.map((l) => (
                <option key={l} value={l}>
                  {levelLabel[l]}
                </option>
              ))}
            </select>
          </div>
        </div>
        <PriceField
          priceCents={form.priceCents}
          onChange={(v) => set('priceCents', v)}
          error={errors.priceCents}
          paymentsEnabled={Boolean(config?.paymentsEnabled)}
        />
      </Card>

      <CoverCard course={course} />

      <Card
        title="Description"
        description="Written in Markdown: ## for headings, **bold**, - for lists."
      >
        <div
          className="flex gap-1 rounded-full bg-surface-2 p-1 text-sm font-semibold"
          role="group"
          aria-label="Description view"
        >
          {[false, true].map((preview) => (
            <button
              key={String(preview)}
              type="button"
              aria-pressed={showPreview === preview}
              onClick={() => setShowPreview(preview)}
              className={cn(
                'flex-1 rounded-full px-4 py-1.5',
                showPreview === preview ? 'bg-surface text-ink shadow-card' : 'text-muted',
              )}
            >
              {preview ? 'Preview' : 'Write'}
            </button>
          ))}
        </div>
        {showPreview ? (
          <div className="min-h-40 rounded-xl border border-line px-5 py-4">
            {form.description.trim() ? (
              <Markdown>{form.description}</Markdown>
            ) : (
              <p className="text-muted">Nothing to preview yet.</p>
            )}
          </div>
        ) : (
          <TextAreaField
            label="Description"
            className="min-h-56 font-mono text-sm"
            value={form.description}
            onChange={(e) => set('description', e.target.value)}
            hint={`${form.description.trim().length} characters (at least 100 to publish).`}
            error={errors.description}
          />
        )}
      </Card>

      <Card
        title="For learners"
        description="Clear expectations help people choose the right course."
      >
        <StringListField
          label="What learners will learn"
          values={form.outcomes}
          onChange={(v) => set('outcomes', v)}
          max={12}
          addLabel="Add an outcome"
          placeholder="e.g. Explain how DNS works"
          hint="At least 2 to publish."
          error={errors.outcomes}
        />
        <StringListField
          label="Requirements"
          values={form.requirements}
          onChange={(v) => set('requirements', v)}
          max={10}
          addLabel="Add a requirement"
          error={errors.requirements}
        />
        <StringListField
          label="Who this course is for"
          values={form.audience}
          onChange={(v) => set('audience', v)}
          max={10}
          addLabel="Add an audience"
          error={errors.audience}
        />
        <StringListField
          label="Tags"
          hint="Words people might search for."
          values={form.tags}
          onChange={(v) => set('tags', v)}
          max={10}
          addLabel="Add a tag"
          error={errors.tags}
        />
      </Card>

      {Object.keys(errors).length > 0 && (
        <FormAlert>Some fields need attention: see the messages above.</FormAlert>
      )}

      <div className="sticky bottom-20 z-10 flex justify-end md:bottom-6">
        <Button
          type="submit"
          size="lg"
          disabled={!dirty || saveDetails.isPending}
          className="shadow-float"
        >
          {saveDetails.isPending && <Spinner />}
          {dirty ? 'Save changes' : 'All changes saved'}
        </Button>
      </div>
    </form>
  );
}
