import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { ReviewQueueItem } from '@meridian/shared';
import { api } from '../../lib/api';

export function useReviewQueue() {
  return useQuery({
    queryKey: ['admin', 'reviews'],
    queryFn: async () => (await api.get<{ courses: ReviewQueueItem[] }>('/admin/reviews')).courses,
  });
}

export function useReviewDecision() {
  const queryClient = useQueryClient();
  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: ['admin', 'reviews'] });
    void queryClient.invalidateQueries({ queryKey: ['courses'] });
    void queryClient.invalidateQueries({ queryKey: ['categories'] });
  };
  return {
    approve: useMutation({
      mutationFn: (id: string) => api.post<void>(`/admin/courses/${id}/approve`),
      onSuccess: refresh,
    }),
    reject: useMutation({
      mutationFn: ({ id, note }: { id: string; note: string }) =>
        api.post<void>(`/admin/courses/${id}/reject`, { note }),
      onSuccess: refresh,
    }),
  };
}
