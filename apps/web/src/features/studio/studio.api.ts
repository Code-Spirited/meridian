import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  CreateCourseInput,
  LessonType,
  MoveDirection,
  StudioCourse,
  StudioCourseSummary,
  StudioLesson,
  UpdateCourseInput,
  UpdateLessonInput,
  YoutubeInput,
} from '@meridian/shared';
import { api } from '../../lib/api';

/** Data hooks for the Instructor Studio. Most changes return the updated course, which goes straight into the cache. */
export const studioKeys = {
  courses: ['studio', 'courses'] as const,
  course: (id: string) => ['studio', 'course', id] as const,
  lesson: (id: string) => ['studio', 'lesson', id] as const,
};

export function useStudioCourses() {
  return useQuery({
    queryKey: studioKeys.courses,
    queryFn: async () =>
      (await api.get<{ courses: StudioCourseSummary[] }>('/studio/courses')).courses,
  });
}

export function useStudioCourse(id: string) {
  return useQuery({
    queryKey: studioKeys.course(id),
    queryFn: async () => (await api.get<{ course: StudioCourse }>(`/studio/courses/${id}`)).course,
    retry: false,
  });
}

/** After any change: put the fresh course in the cache and refresh the course list. */
export function useCourseUpdater() {
  const queryClient = useQueryClient();
  return (course: StudioCourse) => {
    queryClient.setQueryData(studioKeys.course(course.id), course);
    void queryClient.invalidateQueries({ queryKey: studioKeys.courses });
    // The public catalog and player may show this course too.
    void queryClient.invalidateQueries({ queryKey: ['course', course.slug] });
    void queryClient.invalidateQueries({ queryKey: ['learn', course.slug] });
  };
}

export function useCreateCourse() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: CreateCourseInput) =>
      (await api.post<{ course: StudioCourse }>('/studio/courses', input)).course,
    onSuccess: (course) => {
      queryClient.setQueryData(studioKeys.course(course.id), course);
      void queryClient.invalidateQueries({ queryKey: studioKeys.courses });
    },
  });
}

/** A Studio action that answers with the updated course. */
function useCourseAction<A>(fn: (args: A) => Promise<{ course: StudioCourse }>) {
  const update = useCourseUpdater();
  return useMutation({ mutationFn: async (args: A) => (await fn(args)).course, onSuccess: update });
}

export function useCourseMutations(courseId: string) {
  const update = useCourseUpdater();
  const queryClient = useQueryClient();
  const base = `/studio/courses/${courseId}`;

  return {
    saveDetails: useCourseAction((input: UpdateCourseInput) =>
      api.put<{ course: StudioCourse }>(base, input),
    ),
    removeCover: useCourseAction(() => api.delete<{ course: StudioCourse }>(`${base}/cover`)),
    submit: useCourseAction(() => api.post<{ course: StudioCourse }>(`${base}/submit`)),
    addSection: useCourseAction((title: string) =>
      api.post<{ course: StudioCourse }>(`${base}/sections`, { title }),
    ),
    renameSection: useCourseAction(({ sectionId, title }: { sectionId: string; title: string }) =>
      api.patch<{ course: StudioCourse }>(`${base}/sections/${sectionId}`, { title }),
    ),
    deleteSection: useCourseAction((sectionId: string) =>
      api.delete<{ course: StudioCourse }>(`${base}/sections/${sectionId}`),
    ),
    moveSection: useCourseAction(
      ({ sectionId, direction }: { sectionId: string; direction: MoveDirection }) =>
        api.post<{ course: StudioCourse }>(`${base}/sections/${sectionId}/move`, { direction }),
    ),
    addLesson: useMutation({
      mutationFn: ({
        sectionId,
        title,
        type,
      }: {
        sectionId: string;
        title: string;
        type: LessonType;
      }) =>
        api.post<{ course: StudioCourse; lessonId: string }>(
          `${base}/sections/${sectionId}/lessons`,
          { title, type },
        ),
      onSuccess: (result) => update(result.course),
    }),
    moveLesson: useCourseAction(
      ({ lessonId, direction }: { lessonId: string; direction: MoveDirection }) =>
        api.post<{ course: StudioCourse }>(`/studio/lessons/${lessonId}/move`, { direction }),
    ),
    deleteLesson: useMutation({
      mutationFn: async (lessonId: string) =>
        (await api.delete<{ course: StudioCourse }>(`/studio/lessons/${lessonId}`)).course,
      onSuccess: (course, lessonId) => {
        update(course);
        queryClient.removeQueries({ queryKey: studioKeys.lesson(lessonId) });
      },
    }),
    deleteCourse: useMutation({
      mutationFn: () => api.delete<void>(base),
      onSuccess: () => {
        queryClient.removeQueries({ queryKey: studioKeys.course(courseId) });
        void queryClient.invalidateQueries({ queryKey: studioKeys.courses });
      },
    }),
  };
}

export function useStudioLesson(lessonId: string) {
  return useQuery({
    queryKey: studioKeys.lesson(lessonId),
    queryFn: async () =>
      (await api.get<{ lesson: StudioLesson }>(`/studio/lessons/${lessonId}`)).lesson,
    retry: false,
  });
}

export function useLessonMutations(courseId: string, lessonId: string) {
  const queryClient = useQueryClient();
  const setLesson = (lesson: StudioLesson) => {
    queryClient.setQueryData(studioKeys.lesson(lessonId), lesson);
    // Lesson titles, lengths and "ready" states show in the course outline too.
    void queryClient.invalidateQueries({ queryKey: studioKeys.course(courseId) });
  };
  return {
    setLesson,
    save: useMutation({
      mutationFn: async (input: UpdateLessonInput) =>
        (await api.patch<{ lesson: StudioLesson }>(`/studio/lessons/${lessonId}`, input)).lesson,
      onSuccess: setLesson,
    }),
    removeVideo: useMutation({
      mutationFn: async () =>
        (await api.delete<{ lesson: StudioLesson }>(`/studio/lessons/${lessonId}/video`)).lesson,
      onSuccess: setLesson,
    }),
    setYouTube: useMutation({
      mutationFn: async (input: YoutubeInput) =>
        (await api.put<{ lesson: StudioLesson }>(`/studio/lessons/${lessonId}/youtube`, input))
          .lesson,
      onSuccess: setLesson,
    }),
    removeYouTube: useMutation({
      mutationFn: async () =>
        (await api.delete<{ lesson: StudioLesson }>(`/studio/lessons/${lessonId}/youtube`)).lesson,
      onSuccess: setLesson,
    }),
    removeCaption: useMutation({
      mutationFn: async (index: number) =>
        (
          await api.delete<{ lesson: StudioLesson }>(
            `/studio/lessons/${lessonId}/captions/${index}`,
          )
        ).lesson,
      onSuccess: setLesson,
    }),
  };
}
