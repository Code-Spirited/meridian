import { MessageSquareReply, Pencil, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router';
import { toast } from 'sonner';
import {
  REVIEW_BODY_MAX,
  REVIEW_MIN_PERCENT,
  type CourseDetail,
  type ReviewInfo,
  type ReviewListResponse,
} from '@meridian/shared';
import { Avatar } from '../../components/ui/avatar';
import { Button } from '../../components/ui/button';
import { Spinner } from '../../components/ui/loader';
import { StarInput, Stars } from '../../components/ui/stars';
import { ApiRequestError } from '../../lib/api';
import { useMe } from '../auth/auth.api';
import {
  useDeleteReview,
  useMyReview,
  useReplyToReview,
  useReviews,
  useSaveReview,
} from './community.api';

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' });
const errorMessage = (e: unknown) =>
  e instanceof ApiRequestError ? e.message : 'Something went wrong. Try again.';
const textareaClass =
  'min-h-28 w-full rounded-xl border border-line bg-surface px-3.5 py-3 text-[15px] text-ink placeholder:text-muted/80 focus:border-accent-text focus:ring-4 focus:ring-accent/20 focus:outline-none';
const FORMER = 'Former learner';

function RatingSummary({ summary }: { summary: ReviewListResponse['summary'] }) {
  const max = Math.max(1, ...summary.distribution);
  return (
    // "@container": the layout follows the space this box has, not the screen width.
    <div className="@container rounded-card bg-surface p-6 shadow-card sm:p-8">
      <div className="flex flex-col gap-6 @md:flex-row @md:items-center @md:gap-10">
        <div className="shrink-0 text-center @md:w-36">
          <p className="text-5xl font-bold tracking-tight text-ink tabular-nums">
            {summary.ratingAvg?.toFixed(1)}
          </p>
          <Stars value={summary.ratingAvg ?? 0} size="md" className="mt-2" />
          <p className="mt-1.5 text-sm text-muted">
            {summary.ratingCount} {summary.ratingCount === 1 ? 'review' : 'reviews'}
          </p>
        </div>
        <ul className="flex-1 space-y-2" aria-label="Ratings breakdown">
          {[5, 4, 3, 2, 1].map((stars) => {
            const count = summary.distribution[stars - 1]!;
            return (
              <li key={stars} className="flex items-center gap-3 text-sm">
                <span className="w-14 shrink-0 text-muted">{stars} stars</span>
                <span className="h-2 flex-1 overflow-hidden rounded-full bg-surface-2" aria-hidden>
                  <span
                    className="block h-full rounded-full bg-accent"
                    style={{ width: `${(count / max) * 100}%` }}
                  />
                </span>
                <span className="w-8 shrink-0 text-right text-muted tabular-nums">{count}</span>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

function ReviewForm({
  slug,
  initial,
  onDone,
}: {
  slug: string;
  initial?: ReviewInfo;
  onDone?: () => void;
}) {
  const [rating, setRating] = useState(initial?.rating ?? 0);
  const [body, setBody] = useState(initial?.body ?? '');
  const save = useSaveReview(slug);
  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (!rating) {
          toast.error('Choose a star rating first.');
          return;
        }
        save.mutate(
          { rating, body },
          {
            onSuccess: () => {
              toast.success(initial ? 'Review updated' : 'Thanks for your review!');
              onDone?.();
            },
            onError: (err) => toast.error(errorMessage(err)),
          },
        );
      }}
    >
      <StarInput value={rating} onChange={setRating} name={`rating-${slug}`} />
      <div>
        <label htmlFor={`review-body-${slug}`} className="text-sm font-semibold text-ink">
          Your review <span className="font-normal text-muted">(optional)</span>
        </label>
        <textarea
          id={`review-body-${slug}`}
          value={body}
          maxLength={REVIEW_BODY_MAX}
          onChange={(e) => setBody(e.target.value)}
          placeholder="What was most useful? What could be better?"
          className={`mt-2 ${textareaClass}`}
        />
      </div>
      <div className="flex justify-end gap-2">
        {onDone && initial && (
          <Button variant="ghost" size="sm" onClick={onDone}>
            Cancel
          </Button>
        )}
        <Button type="submit" size="sm" disabled={save.isPending}>
          {save.isPending && <Spinner />}
          {initial ? 'Save changes' : 'Post review'}
        </Button>
      </div>
    </form>
  );
}

/** The signed-in learner's own box: progress hint, the form, or their posted review. */
function MyReviewBox({ slug }: { slug: string }) {
  const { data } = useMyReview(slug, true);
  const remove = useDeleteReview(slug);
  const [editing, setEditing] = useState(false);
  if (!data || data.eligibility === 'not_enrolled' || data.eligibility === 'is_instructor') {
    return null;
  }

  const box = (children: React.ReactNode) => (
    <div className="rounded-card border border-line bg-surface p-6 sm:p-8">{children}</div>
  );

  if (data.eligibility === 'needs_progress') {
    return box(
      <>
        <p className="font-semibold text-ink">Reviews open as you learn</p>
        <p className="mt-1 text-sm text-muted">
          Complete {REVIEW_MIN_PERCENT}% of the course to share your rating. You’re at{' '}
          {data.progressPercent}%. This keeps every review based on real experience.
        </p>
      </>,
    );
  }

  if (!data.review || editing) {
    return box(
      <>
        <p className="mb-4 font-semibold text-ink">
          {data.review ? 'Edit your review' : 'How is this course for you?'}
        </p>
        <ReviewForm
          key={data.review?.updatedAt ?? 'new'}
          slug={slug}
          initial={data.review ?? undefined}
          onDone={data.review ? () => setEditing(false) : undefined}
        />
      </>,
    );
  }

  return box(
    <>
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-ink">Your review</p>
          <Stars value={data.review.rating} className="mt-2" />
        </div>
        <div className="flex gap-1">
          <button
            type="button"
            aria-label="Edit your review"
            onClick={() => setEditing(true)}
            className="grid size-9 place-items-center rounded-lg text-muted hover:bg-surface-2 hover:text-ink"
          >
            <Pencil className="size-4" aria-hidden />
          </button>
          <button
            type="button"
            aria-label="Delete your review"
            onClick={() =>
              remove.mutate(undefined, {
                onSuccess: () => toast.success('Review deleted'),
                onError: (err) => toast.error(errorMessage(err)),
              })
            }
            className="grid size-9 place-items-center rounded-lg text-muted hover:bg-danger/10 hover:text-danger"
          >
            <Trash2 className="size-4" aria-hidden />
          </button>
        </div>
      </div>
      {data.review.body && (
        <p className="mt-3 text-[15px] leading-relaxed whitespace-pre-wrap text-ink">
          {data.review.body}
        </p>
      )}
    </>,
  );
}

function ReplyForm({
  slug,
  review,
  onDone,
}: {
  slug: string;
  review: ReviewInfo;
  onDone: () => void;
}) {
  const [body, setBody] = useState(review.instructorReply?.body ?? '');
  const reply = useReplyToReview(slug);
  return (
    <form
      className="mt-4 space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        reply.mutate(
          { reviewId: review.id, body: body.trim() },
          {
            onSuccess: () => {
              toast.success('Reply posted');
              onDone();
            },
            onError: (err) => toast.error(errorMessage(err)),
          },
        );
      }}
    >
      <label htmlFor={`reply-${review.id}`} className="sr-only">
        Your public reply
      </label>
      <textarea
        id={`reply-${review.id}`}
        value={body}
        maxLength={REVIEW_BODY_MAX}
        onChange={(e) => setBody(e.target.value)}
        placeholder="Write a public reply…"
        className={textareaClass}
        autoFocus
      />
      <div className="flex justify-end gap-2">
        <Button variant="ghost" size="sm" onClick={onDone}>
          Cancel
        </Button>
        <Button
          type="submit"
          size="sm"
          variant="secondary"
          disabled={!body.trim() || reply.isPending}
        >
          {reply.isPending && <Spinner />}
          Post reply
        </Button>
      </div>
    </form>
  );
}

function ReviewCard({
  slug,
  review,
  canReply,
  instructorName,
}: {
  slug: string;
  review: ReviewInfo;
  canReply: boolean;
  instructorName: string;
}) {
  const [replying, setReplying] = useState(false);
  const removeReply = useReplyToReview(slug);
  const name = review.author.name ?? FORMER;
  return (
    <li className="py-6 first:pt-0 last:pb-0">
      <div className="flex items-center gap-3">
        <Avatar name={name} imageUrl={review.author.avatarUrl} size="sm" />
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-ink">
            {name}
            {review.isMine && <span className="font-normal text-muted"> (you)</span>}
          </p>
          <div className="flex items-center gap-2">
            <Stars value={review.rating} />
            <span className="text-xs text-muted">
              {dateFormat.format(new Date(review.createdAt))}
            </span>
          </div>
        </div>
      </div>
      {review.body && (
        <p className="mt-3 text-[15px] leading-relaxed whitespace-pre-wrap text-ink">
          {review.body}
        </p>
      )}

      {review.instructorReply && !replying && (
        <div className="mt-4 rounded-xl border-l-4 border-accent bg-surface-2 px-4 py-3">
          <p className="text-xs font-semibold text-ink">Reply from {instructorName}, instructor</p>
          <p className="mt-1 text-sm leading-relaxed whitespace-pre-wrap text-ink/90">
            {review.instructorReply.body}
          </p>
        </div>
      )}

      {canReply &&
        (replying ? (
          <ReplyForm slug={slug} review={review} onDone={() => setReplying(false)} />
        ) : (
          <div className="mt-3 flex gap-2">
            <Button variant="ghost" size="sm" onClick={() => setReplying(true)}>
              <MessageSquareReply className="size-4" aria-hidden />
              {review.instructorReply ? 'Edit reply' : 'Reply'}
            </Button>
            {review.instructorReply && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() =>
                  removeReply.mutate(
                    { reviewId: review.id, body: null },
                    { onError: (err) => toast.error(errorMessage(err)) },
                  )
                }
              >
                Remove reply
              </Button>
            )}
          </div>
        ))}
    </li>
  );
}

/** "Reviews" on the course page: honest numbers, real reviews only, no invented praise. */
export function ReviewsSection({ course }: { course: CourseDetail }) {
  const { data: user } = useMe();
  const [page, setPage] = useState(1);
  const { data, isPending, isPlaceholderData } = useReviews(course.slug, page);
  const location = useLocation();
  const sectionRef = useRef<HTMLElement>(null);

  // Notifications link to "#reviews": scroll there once the reviews have loaded.
  useEffect(() => {
    if (location.hash === '#reviews' && data) sectionRef.current?.scrollIntoView();
  }, [location.hash, data]);

  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  return (
    <section
      ref={sectionRef}
      id="reviews"
      className="scroll-mt-24 space-y-5"
      aria-labelledby="reviews-title"
    >
      <h2 id="reviews-title" className="text-2xl font-bold tracking-tight text-ink">
        Reviews
      </h2>

      {isPending ? (
        <div className="h-40 animate-pulse rounded-card bg-surface" aria-hidden />
      ) : data && data.summary.ratingCount > 0 ? (
        <RatingSummary summary={data.summary} />
      ) : (
        <div className="rounded-card border border-dashed border-line px-6 py-10 text-center">
          <p className="font-bold text-ink">No reviews yet</p>
          <p className="mt-1 text-sm text-muted">
            Learners can review this course after completing {REVIEW_MIN_PERCENT}% of it.
          </p>
        </div>
      )}

      {user && <MyReviewBox slug={course.slug} />}

      {/* Your own review is shown in its own box above, so the list skips it. */}
      {data && data.items.some((r) => !r.isMine) && (
        <div className="rounded-card bg-surface p-6 shadow-card sm:p-8">
          <ul
            className={`divide-y divide-line transition-opacity ${isPlaceholderData ? 'opacity-60' : ''}`}
          >
            {data.items
              .filter((review) => !review.isMine)
              .map((review) => (
                <ReviewCard
                  key={review.id}
                  slug={course.slug}
                  review={review}
                  canReply={data.canReply}
                  instructorName={course.instructor.name}
                />
              ))}
          </ul>
          {pages > 1 && (
            <nav
              aria-label="Review pages"
              className="mt-6 flex items-center justify-between gap-3 border-t border-line pt-5"
            >
              <Button
                variant="ghost"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage(page - 1)}
              >
                Newer
              </Button>
              <span className="text-sm text-muted">
                Page {page} of {pages}
              </span>
              <Button
                variant="ghost"
                size="sm"
                disabled={page >= pages}
                onClick={() => setPage(page + 1)}
              >
                Older
              </Button>
            </nav>
          )}
        </div>
      )}
    </section>
  );
}
