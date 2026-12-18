import { Navigate, useLocation } from 'react-router';

/** The catalog used to live at /explore: old links and bookmarks still arrive at /courses. */
export function ExploreRedirect() {
  const { search } = useLocation();
  return <Navigate to={`/courses${search}`} replace />;
}
