import { Navigate, useParams } from 'react-router';
import { FullPageLoader } from '../../components/ui/loader';
import { useMe } from '../../features/auth/auth.api';
import { usePlayerOutline } from '../../features/learning/learning.api';
import { resumeLessonId } from '../../features/learning/next-lesson';

/** /learn/:slug → opens the right lesson: where you left off, or the first free preview. */
export function ResumePage() {
  const { slug = '' } = useParams();
  const { isPending: mePending } = useMe();
  const { data, isPending, isError } = usePlayerOutline(slug, !mePending);
  if (mePending || isPending) return <FullPageLoader />;
  if (isError || !data) return <Navigate to="/explore" replace />;
  const lessonId = resumeLessonId(data.course.sections, data.enrollment);
  return <Navigate to={lessonId ? `/learn/${slug}/${lessonId}` : `/courses/${slug}`} replace />;
}
