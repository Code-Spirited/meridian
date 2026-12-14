import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  CompleteLessonResponse,
  EnrollmentInfo,
  LearningStats,
  MyCourse,
  NoteInfo,
  PlayerLessonResponse,
  PlayerOutlineResponse,
  QuizResult,
  QuizSubmission,
} from '@meridian/shared';
import { api } from '../../lib/api';

/**
 * Data hooks for learning. Query keys group related data, so after "lesson completed" we can
 * refresh exactly what changed: this course's progress, My Learning, and the stats.
 */
export const learnKeys = {
  outline: (slug: string) => ['learn', slug] as const,
  lesson: (slug: string, lessonId: string) => ['learn', slug, 'lesson', lessonId] as const,
  notes: (slug: string, lessonId: string) => ['learn', slug, 'notes', lessonId] as const,
  myCourses: ['me', 'courses'] as const,
  stats: ['me', 'learning-stats'] as const,
};

export function usePlayerOutline(slug: string, enabled = true) {
  return useQuery({
    queryKey: learnKeys.outline(slug),
    queryFn: () => api.get<PlayerOutlineResponse>(`/learn/${encodeURIComponent(slug)}`),
    enabled,
    retry: false,
  });
}

export function useLesson(slug: string, lessonId: string) {
  return useQuery({
    queryKey: learnKeys.lesson(slug, lessonId),
    queryFn: () =>
      api.get<PlayerLessonResponse>(`/learn/${encodeURIComponent(slug)}/lessons/${lessonId}`),
    retry: false,
  });
}

function useProgressUpdater(slug: string) {
  const queryClient = useQueryClient();
  return (progress: EnrollmentInfo | null) => {
    if (progress) {
      queryClient.setQueryData<PlayerOutlineResponse>(learnKeys.outline(slug), (old) =>
        old ? { ...old, enrollment: progress } : old,
      );
    }
    void queryClient.invalidateQueries({ queryKey: learnKeys.myCourses });
    void queryClient.invalidateQueries({ queryKey: learnKeys.stats });
  };
}

export function useEnroll(slug: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () =>
      api.post<{ enrollment: EnrollmentInfo }>(`/courses/${encodeURIComponent(slug)}/enroll`),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['learn', slug] });
      void queryClient.invalidateQueries({ queryKey: learnKeys.myCourses });
      void queryClient.invalidateQueries({ queryKey: ['course', slug] });
    },
  });
}

export function useMarkVisited(slug: string) {
  return useMutation({
    mutationFn: (lessonId: string) =>
      api.post<void>(`/learn/${encodeURIComponent(slug)}/lessons/${lessonId}/visit`),
  });
}

export function useCompleteLesson(slug: string) {
  const queryClient = useQueryClient();
  const updateProgress = useProgressUpdater(slug);
  return useMutation({
    mutationFn: (lessonId: string) =>
      api.post<CompleteLessonResponse>(
        `/learn/${encodeURIComponent(slug)}/lessons/${lessonId}/complete`,
      ),
    onSuccess: (result, lessonId) => {
      updateProgress(result.progress);
      queryClient.setQueryData<PlayerLessonResponse>(learnKeys.lesson(slug, lessonId), (old) =>
        old ? { ...old, completed: true } : old,
      );
    },
  });
}

export function useSubmitQuiz(slug: string, lessonId: string) {
  const queryClient = useQueryClient();
  const updateProgress = useProgressUpdater(slug);
  return useMutation({
    mutationFn: (submission: QuizSubmission) =>
      api.post<QuizResult>(
        `/learn/${encodeURIComponent(slug)}/lessons/${lessonId}/quiz-attempts`,
        submission,
      ),
    onSuccess: (result) => {
      updateProgress(result.progress);
      if (result.progress) {
        queryClient.setQueryData<PlayerLessonResponse>(learnKeys.lesson(slug, lessonId), (old) =>
          old
            ? {
                ...old,
                completed: old.completed || result.passed,
                bestScore: Math.max(old.bestScore ?? 0, result.scorePercent),
              }
            : old,
        );
      }
    },
  });
}

export function useNotes(slug: string, lessonId: string, enabled: boolean) {
  return useQuery({
    queryKey: learnKeys.notes(slug, lessonId),
    queryFn: async () =>
      (
        await api.get<{ notes: NoteInfo[] }>(
          `/learn/${encodeURIComponent(slug)}/lessons/${lessonId}/notes`,
        )
      ).notes,
    enabled,
  });
}

export function useNoteMutations(slug: string, lessonId: string) {
  const queryClient = useQueryClient();
  const key = learnKeys.notes(slug, lessonId);
  const refresh = () => queryClient.invalidateQueries({ queryKey: key });
  return {
    add: useMutation({
      mutationFn: (body: string) =>
        api.post<{ note: NoteInfo }>(
          `/learn/${encodeURIComponent(slug)}/lessons/${lessonId}/notes`,
          { body },
        ),
      onSuccess: refresh,
    }),
    update: useMutation({
      mutationFn: ({ id, body }: { id: string; body: string }) =>
        api.patch<{ note: NoteInfo }>(`/notes/${id}`, { body }),
      onSuccess: refresh,
    }),
    remove: useMutation({
      mutationFn: (id: string) => api.delete<void>(`/notes/${id}`),
      onSuccess: refresh,
    }),
  };
}

export function useMyCourses(enabled = true) {
  return useQuery({
    queryKey: learnKeys.myCourses,
    queryFn: async () => (await api.get<{ courses: MyCourse[] }>('/me/courses')).courses,
    enabled,
  });
}

export function useLearningStats(enabled = true) {
  return useQuery({
    queryKey: learnKeys.stats,
    queryFn: async () => (await api.get<{ stats: LearningStats }>('/me/learning-stats')).stats,
    enabled,
  });
}
