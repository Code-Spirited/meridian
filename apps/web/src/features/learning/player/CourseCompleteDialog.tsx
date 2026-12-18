import { Award, PartyPopper } from 'lucide-react';
import { Link } from 'react-router';
import { buttonStyles } from '../../../components/ui/button';
import { Dialog } from '../../../components/ui/dialog';

/** A calm celebration when the last lesson is done. */
export function CourseCompleteDialog({
  open,
  onOpenChange,
  courseTitle,
  certificateCode,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  courseTitle: string;
  certificateCode: string | null;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange} title="You finished the course">
      <div className="text-center">
        <span className="mx-auto grid size-16 place-items-center rounded-full bg-accent-soft text-accent-text motion-safe:animate-[pop-badge_500ms_ease-out]">
          <PartyPopper className="size-8" aria-hidden />
        </span>
        <p className="mt-5 text-lg font-bold text-ink">{courseTitle}</p>
        <p className="mt-2 text-[15px] leading-relaxed text-muted">
          Every lesson done and every quiz passed. To make it last, come back in a few days and
          retake the quizzes: spaced review is one of the best ways to remember.
        </p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
          {certificateCode ? (
            <Link to={`/certificates/${certificateCode}`} className={buttonStyles('primary')}>
              <Award className="size-4" aria-hidden /> See your certificate
            </Link>
          ) : (
            <Link to="/learn" className={buttonStyles('primary')}>
              Go to My Learning
            </Link>
          )}
          <Link to="/courses" className={buttonStyles('secondary')}>
            Find your next course
          </Link>
        </div>
      </div>
    </Dialog>
  );
}
