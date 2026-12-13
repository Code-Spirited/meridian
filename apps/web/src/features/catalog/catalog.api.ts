import { keepPreviousData, useQuery } from '@tanstack/react-query';
import type {
  CatalogQuery,
  CategoryInfo,
  CourseDetail,
  CourseListResponse,
  InstructorProfile,
} from '@meridian/shared';
import { api } from '../../lib/api';

/** Turns a query object into "?level=beginner&sort=newest", leaving out empty values. */
export function toSearchString(query: CatalogQuery): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== '') params.set(key, String(value));
  }
  const text = params.toString();
  return text ? `?${text}` : '';
}

export function useCategories() {
  return useQuery({
    queryKey: ['categories'],
    queryFn: async () => (await api.get<{ categories: CategoryInfo[] }>('/categories')).categories,
    staleTime: 5 * 60_000,
  });
}

export function useCourses(query: CatalogQuery) {
  return useQuery({
    queryKey: ['courses', query],
    queryFn: () => api.get<CourseListResponse>(`/courses${toSearchString(query)}`),
    // While new results load, keep showing the previous ones (no flash of empty content).
    placeholderData: keepPreviousData,
  });
}

export function useCourse(slug: string) {
  return useQuery({
    queryKey: ['course', slug],
    queryFn: async () =>
      (await api.get<{ course: CourseDetail }>(`/courses/${encodeURIComponent(slug)}`)).course,
    retry: false,
  });
}

export function useInstructor(id: string) {
  return useQuery({
    queryKey: ['instructor', id],
    queryFn: async () =>
      (await api.get<{ instructor: InstructorProfile }>(`/instructors/${encodeURIComponent(id)}`))
        .instructor,
    retry: false,
  });
}
