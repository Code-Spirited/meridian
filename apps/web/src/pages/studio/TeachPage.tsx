import { BadgeCheck, ClipboardCheck, PenLine, Send } from 'lucide-react';
import { Link, useNavigate } from 'react-router';
import { toast } from 'sonner';
import { Button, buttonStyles } from '../../components/ui/button';
import { Spinner } from '../../components/ui/loader';
import { useBecomeInstructor } from '../../features/account/account.api';
import { useMe } from '../../features/auth/auth.api';
import { ResendVerificationButton } from '../../features/auth/ResendVerificationButton';
import { ApiRequestError } from '../../lib/api';
import { usePageTitle } from '../../lib/usePageTitle';

const steps = [
  {
    icon: PenLine,
    title: 'Build your course',
    text: 'Write lessons, upload videos and create quizzes in the Studio.',
  },
  {
    icon: ClipboardCheck,
    title: 'Check the essentials',
    text: 'A short checklist makes sure learners get a complete course.',
  },
  {
    icon: Send,
    title: 'Submit for review',
    text: 'Our team reviews every course before it’s published, so quality stays high.',
  },
];

export function TeachPage() {
  usePageTitle('Teach on Meridian');
  const { data: user } = useMe();
  const become = useBecomeInstructor();
  const navigate = useNavigate();
  if (!user) return null;
  const isInstructor = user.roles.includes('instructor');

  return (
    <div className="mx-auto max-w-3xl px-5 py-12 sm:px-8 sm:py-16">
      <p className="text-sm font-semibold text-accent-text">Teach on Meridian</p>
      <h1 className="mt-2 text-4xl font-bold tracking-tight text-balance text-ink">
        Share what you know, calmly and clearly
      </h1>
      <p className="mt-4 text-lg leading-relaxed text-muted">
        Meridian courses are short, well structured and reviewed before they go live. The Studio
        gives you everything you need to build one.
      </p>

      <ol className="mt-10 grid gap-4 sm:grid-cols-3">
        {steps.map(({ icon: Icon, title, text }, i) => (
          <li key={title} className="rounded-card bg-surface p-5 shadow-card">
            <Icon className="size-5 text-ember" aria-hidden />
            <p className="mt-3 font-semibold text-ink">
              {i + 1}. {title}
            </p>
            <p className="mt-1 text-sm leading-relaxed text-muted">{text}</p>
          </li>
        ))}
      </ol>

      <div className="mt-10 rounded-card bg-surface p-6 shadow-card sm:p-8">
        {isInstructor ? (
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="inline-flex items-center gap-2 font-semibold text-success">
              <BadgeCheck className="size-5" aria-hidden /> You’re an instructor
            </p>
            <Link to="/studio" className={buttonStyles('primary')}>
              Open the Studio
            </Link>
          </div>
        ) : !user.emailVerified ? (
          <div className="space-y-4">
            <p className="text-ink">
              <span className="font-semibold">First, confirm your email.</span> Learners should be
              able to trust who is behind a course. We sent a link to {user.email} (if it isn’t in
              your inbox, check your spam folder).
            </p>
            <ResendVerificationButton variant="secondary" />
          </div>
        ) : (
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-ink">Ready? You can start your first course right away.</p>
            <Button
              disabled={become.isPending}
              onClick={() =>
                become.mutate(undefined, {
                  onSuccess: () => {
                    toast.success('Welcome to teaching on Meridian');
                    navigate('/studio');
                  },
                  onError: (e) =>
                    toast.error(e instanceof ApiRequestError ? e.message : 'Something went wrong.'),
                })
              }
            >
              {become.isPending && <Spinner />}
              Become an instructor
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
