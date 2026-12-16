import { useQuery } from '@tanstack/react-query';
import type { AdminOverview, CourseAnalytics } from '@meridian/shared';
import { api } from '../../lib/api';

export function useCourseAnalytics(courseId: string) {
  return useQuery({
    queryKey: ['studio', 'analytics', courseId],
    queryFn: async () =>
      (await api.get<{ analytics: CourseAnalytics }>(`/studio/courses/${courseId}/analytics`))
        .analytics,
  });
}

export function useAdminOverview() {
  return useQuery({
    queryKey: ['admin', 'overview'],
    queryFn: async () => (await api.get<{ overview: AdminOverview }>('/admin/overview')).overview,
  });
}
