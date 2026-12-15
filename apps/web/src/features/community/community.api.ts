import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from '@tanstack/react-query';
import type {
  CourseSummary,
  MyReviewResponse,
  NotificationsResponse,
  QuestionDetail,
  QuestionInput,
  QuestionSummary,
  ReviewInfo,
  ReviewInput,
  ReviewListResponse,
  StudioQuestion,
  WishlistResponse,
} from '@meridian/shared';
import { api } from '../../lib/api';
import { useMe } from '../auth/auth.api';

/** Data hooks for reviews, wishlist, lesson Q&A and notifications. */
export const communityKeys = {
  reviews: (slug: string) => ['reviews', slug] as const,
  reviewPage: (slug: string, page: number) => ['reviews', slug, 'page', page] as const,
  myReview: (slug: string) => ['reviews', slug, 'mine'] as const,
  wishlist: ['me', 'wishlist'] as const,
  questions: (slug: string, lessonId: string) => ['questions', slug, lessonId] as const,
  question: (id: string) => ['question', id] as const,
  studioQuestions: (filter: string) => ['studio', 'questions', filter] as const,
  notifications: ['me', 'notifications'] as const,
};

const enc = encodeURIComponent;

// ─── Reviews ─────────────────────────────────────────────────────────────────

export function useReviews(slug: string, page: number) {
  return useQuery({
    queryKey: communityKeys.reviewPage(slug, page),
    queryFn: () => api.get<ReviewListResponse>(`/courses/${enc(slug)}/reviews?page=${page}`),
    placeholderData: keepPreviousData,
  });
}

export function useMyReview(slug: string, enabled: boolean) {
  return useQuery({
    queryKey: communityKeys.myReview(slug),
    queryFn: () => api.get<MyReviewResponse>(`/courses/${enc(slug)}/reviews/mine`),
    enabled,
  });
}

/** After a review changes, the list, the rating on the page and the course cards all refresh. */
function refreshAfterReview(queryClient: QueryClient, slug: string) {
  void queryClient.invalidateQueries({ queryKey: communityKeys.reviews(slug) });
  void queryClient.invalidateQueries({ queryKey: ['course', slug] });
  void queryClient.invalidateQueries({ queryKey: ['courses'] });
}

export function useSaveReview(slug: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: ReviewInput) =>
      api.put<{ review: ReviewInfo }>(`/courses/${enc(slug)}/reviews/mine`, input),
    onSuccess: () => refreshAfterReview(queryClient, slug),
  });
}

export function useDeleteReview(slug: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api.delete<void>(`/courses/${enc(slug)}/reviews/mine`),
    onSuccess: () => refreshAfterReview(queryClient, slug),
  });
}

export function useReplyToReview(slug: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ reviewId, body }: { reviewId: string; body: string | null }) =>
      body
        ? api.put<{ review: ReviewInfo }>(`/reviews/${reviewId}/reply`, { body })
        : api.delete<{ review: ReviewInfo }>(`/reviews/${reviewId}/reply`),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: communityKeys.reviews(slug) }),
  });
}

// ─── Wishlist ────────────────────────────────────────────────────────────────

export function useWishlist() {
  const { data: user } = useMe();
  return useQuery({
    queryKey: communityKeys.wishlist,
    queryFn: async () => (await api.get<WishlistResponse>('/me/wishlist')).courses,
    enabled: Boolean(user),
  });
}

/**
 * Save or unsave a course. "Optimistic": the heart changes immediately and the request runs
 * in the background; if it fails, the change is undone (ARCHITECTURE.md §12).
 */
export function useToggleWishlist() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ course, saved }: { course: CourseSummary; saved: boolean }) =>
      saved
        ? api.put<void>(`/me/wishlist/${course.id}`)
        : api.delete<void>(`/me/wishlist/${course.id}`),
    onMutate: async ({ course, saved }) => {
      await queryClient.cancelQueries({ queryKey: communityKeys.wishlist });
      const previous = queryClient.getQueryData<CourseSummary[]>(communityKeys.wishlist);
      queryClient.setQueryData<CourseSummary[]>(communityKeys.wishlist, (old = []) =>
        saved
          ? [course, ...old.filter((c) => c.id !== course.id)]
          : old.filter((c) => c.id !== course.id),
      );
      return { previous };
    },
    onError: (_error, _vars, context) => {
      queryClient.setQueryData(communityKeys.wishlist, context?.previous);
    },
    onSettled: () => void queryClient.invalidateQueries({ queryKey: communityKeys.wishlist }),
  });
}

// ─── Lesson Q&A ──────────────────────────────────────────────────────────────

export function useQuestions(slug: string, lessonId: string) {
  return useQuery({
    queryKey: communityKeys.questions(slug, lessonId),
    queryFn: async () =>
      (
        await api.get<{ questions: QuestionSummary[] }>(
          `/learn/${enc(slug)}/lessons/${lessonId}/questions`,
        )
      ).questions,
  });
}

export function useQuestion(id: string | null) {
  return useQuery({
    queryKey: communityKeys.question(id ?? ''),
    queryFn: async () => (await api.get<{ question: QuestionDetail }>(`/questions/${id}`)).question,
    enabled: Boolean(id),
    retry: false,
  });
}

export function useAskQuestion(slug: string, lessonId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: QuestionInput) =>
      (
        await api.post<{ question: QuestionSummary }>(
          `/learn/${enc(slug)}/lessons/${lessonId}/questions`,
          input,
        )
      ).question,
    onSuccess: () =>
      void queryClient.invalidateQueries({ queryKey: communityKeys.questions(slug, lessonId) }),
  });
}

export function useQuestionMutations(slug: string, lessonId: string, questionId: string) {
  const queryClient = useQueryClient();
  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: communityKeys.questions(slug, lessonId) });
    void queryClient.invalidateQueries({ queryKey: ['studio', 'questions'] });
  };
  return {
    answer: useMutation({
      mutationFn: async (body: string) =>
        (await api.post<{ question: QuestionDetail }>(`/questions/${questionId}/answers`, { body }))
          .question,
      onSuccess: (question) => {
        queryClient.setQueryData(communityKeys.question(questionId), question);
        refresh();
      },
    }),
    removeAnswer: useMutation({
      mutationFn: (answerId: string) => api.delete<void>(`/answers/${answerId}`),
      onSuccess: () => {
        void queryClient.invalidateQueries({ queryKey: communityKeys.question(questionId) });
        refresh();
      },
    }),
    removeQuestion: useMutation({
      mutationFn: () => api.delete<void>(`/questions/${questionId}`),
      onSuccess: refresh,
    }),
  };
}

export function useStudioQuestions(filter: 'unanswered' | 'all') {
  return useQuery({
    queryKey: communityKeys.studioQuestions(filter),
    queryFn: async () =>
      (await api.get<{ questions: StudioQuestion[] }>(`/studio/questions?filter=${filter}`))
        .questions,
  });
}

// ─── Notifications ───────────────────────────────────────────────────────────

/**
 * Checked once a minute and whenever the tab gets focus again ("polling"). Simple and robust;
 * instant delivery would need a live connection (WebSockets), which we don't need yet.
 */
export function useNotifications() {
  const { data: user } = useMe();
  return useQuery({
    queryKey: communityKeys.notifications,
    queryFn: () => api.get<NotificationsResponse>('/me/notifications'),
    enabled: Boolean(user),
    refetchInterval: 60_000,
    refetchOnWindowFocus: true,
  });
}

export function useMarkNotificationsRead() {
  const queryClient = useQueryClient();
  const update = (change: (old: NotificationsResponse) => NotificationsResponse) =>
    queryClient.setQueryData<NotificationsResponse>(communityKeys.notifications, (old) =>
      old ? change(old) : old,
    );
  return {
    one: useMutation({
      mutationFn: (id: string) => api.post<void>(`/me/notifications/${id}/read`),
      onMutate: (id) =>
        update((old) => {
          const wasUnread = old.items.some((n) => n.id === id && !n.read);
          return {
            items: old.items.map((n) => (n.id === id ? { ...n, read: true } : n)),
            unreadCount: Math.max(0, old.unreadCount - (wasUnread ? 1 : 0)),
          };
        }),
    }),
    all: useMutation({
      mutationFn: () => api.post<void>('/me/notifications/read-all'),
      onMutate: () =>
        update((old) => ({
          items: old.items.map((n) => ({ ...n, read: true })),
          unreadCount: 0,
        })),
    }),
  };
}
