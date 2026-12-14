import type { EnrollmentInfo, SectionOutline } from '@meridian/shared';

/** All lessons in curriculum order, with their section. */
export function flattenLessons(sections: SectionOutline[]) {
  return sections.flatMap((section, sectionIndex) =>
    section.lessons.map((lesson) => ({ ...lesson, sectionTitle: section.title, sectionIndex })),
  );
}

/**
 * Where to send someone who opens a course:
 * - enrolled: the last lesson if unfinished, otherwise the next unfinished one, otherwise the first;
 * - not enrolled: the first free-preview lesson (or null: no lesson can be opened).
 */
export function resumeLessonId(
  sections: SectionOutline[],
  enrollment: EnrollmentInfo | null,
): string | null {
  const lessons = flattenLessons(sections);
  if (!enrollment) return lessons.find((l) => l.isPreview)?.id ?? null;
  const done = new Set(enrollment.completedLessonIds);
  const last = enrollment.lastLessonId;
  if (last && lessons.some((l) => l.id === last) && !done.has(last)) return last;
  const lastIndex = last ? lessons.findIndex((l) => l.id === last) : -1;
  const after = lessons.slice(lastIndex + 1).find((l) => !done.has(l.id));
  return after?.id ?? lessons.find((l) => !done.has(l.id))?.id ?? lessons[0]?.id ?? null;
}
