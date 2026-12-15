import { isValidObjectId, trusted, type Types } from 'mongoose';
import type {
  AnswerInfo,
  QaAuthor,
  QuestionDetail,
  QuestionInput,
  QuestionSummary,
  StudioQuestion,
} from '@meridian/shared';
import { AppError } from '../../middleware/errors.js';
import { Answer } from '../../models/answer.model.js';
import { Course, type CourseDocument } from '../../models/course.model.js';
import { Enrollment } from '../../models/enrollment.model.js';
import { Lesson } from '../../models/lesson.model.js';
import { Question, type QuestionDocument } from '../../models/question.model.js';
import { User, type UserDocument } from '../../models/user.model.js';
import { notify } from './notifications.service.js';

/**
 * Lesson Q&A. The discussion is part of the course, so the same door applies: enrolled
 * learners, the course's instructor and admins may read and write; nobody else.
 */

const LIST_LIMIT = 50;
const notFoundQuestion = () =>
  new AppError(404, 'QUESTION_NOT_FOUND', 'This question doesn’t exist any more.');

const isStaffOf = (course: CourseDocument, user: UserDocument) =>
  course.instructorId.equals(user._id) || user.roles.includes('admin');

async function assertCanTakePart(course: CourseDocument, user: UserDocument) {
  if (isStaffOf(course, user)) return;
  const enrolled = await Enrollment.exists({
    userId: user._id,
    courseId: course._id,
    status: 'active',
  });
  if (course.status !== 'published' || !enrolled) {
    throw new AppError(403, 'NOT_ENROLLED', 'Enroll in this course to join its discussions.');
  }
}

/** The course (by slug) and one of its lessons, if this viewer may see them. */
async function loadLessonContext(slug: string, lessonId: string, user: UserDocument) {
  const course = await Course.findOne({ slug });
  const lessonInCourse =
    course &&
    isValidObjectId(lessonId) &&
    course.sections.some((s) => s.lessonIds.some((id) => id.equals(lessonId)));
  if (!course || !lessonInCourse || (course.status !== 'published' && !isStaffOf(course, user))) {
    throw new AppError(404, 'LESSON_NOT_FOUND', 'This lesson doesn’t exist.');
  }
  await assertCanTakePart(course, user);
  return course;
}

async function loadQuestionContext(questionId: string, user: UserDocument) {
  const question = isValidObjectId(questionId) ? await Question.findById(questionId) : null;
  const course = question ? await Course.findById(question.courseId) : null;
  if (!question || !course) throw notFoundQuestion();
  if (course.status !== 'published' && !isStaffOf(course, user)) throw notFoundQuestion();
  await assertCanTakePart(course, user);
  return { question, course };
}

async function peopleById(ids: (Types.ObjectId | null | undefined)[]) {
  const users = await User.find(
    { _id: trusted({ $in: ids.filter(Boolean) }) },
    { name: 1, avatarUrl: 1 },
  ).lean();
  return new Map(users.map((u) => [u._id.toString(), u]));
}

function author(
  people: Awaited<ReturnType<typeof peopleById>>,
  userId: Types.ObjectId | null | undefined,
  isInstructor: boolean,
): QaAuthor {
  const person = userId ? people.get(userId.toString()) : undefined;
  return { name: person?.name ?? null, avatarUrl: person?.avatarUrl ?? null, isInstructor };
}

const canDelete = (
  ownerId: Types.ObjectId | null | undefined,
  course: CourseDocument,
  user: UserDocument,
) => Boolean(ownerId?.equals(user._id)) || isStaffOf(course, user);

function toSummary(
  q: QuestionDocument,
  course: CourseDocument,
  user: UserDocument,
  people: Awaited<ReturnType<typeof peopleById>>,
): QuestionSummary {
  return {
    id: q.id as string,
    lessonId: q.lessonId.toString(),
    title: q.title,
    body: q.body,
    author: author(people, q.userId, Boolean(q.userId?.equals(course.instructorId))),
    answerCount: q.answerCount,
    hasInstructorAnswer: q.hasInstructorAnswer,
    createdAt: q.createdAt.toISOString(),
    canDelete: canDelete(q.userId, course, user),
  };
}

export async function listQuestions(
  slug: string,
  lessonId: string,
  user: UserDocument,
): Promise<QuestionSummary[]> {
  const course = await loadLessonContext(slug, lessonId, user);
  const questions = await Question.find({ lessonId })
    .sort({ createdAt: -1, _id: -1 })
    .limit(LIST_LIMIT);
  const people = await peopleById(questions.map((q) => q.userId));
  return questions.map((q) => toSummary(q, course, user, people));
}

export async function askQuestion(
  slug: string,
  lessonId: string,
  user: UserDocument,
  input: Required<QuestionInput>,
): Promise<QuestionSummary> {
  const course = await loadLessonContext(slug, lessonId, user);
  const question = await Question.create({
    courseId: course._id,
    lessonId,
    userId: user._id,
    title: input.title,
    body: input.body,
  });
  if (!course.instructorId.equals(user._id)) {
    await notify(course.instructorId, 'new_question', {
      title: `New question in ${course.title}`,
      body: input.title,
      link: `/learn/${course.slug}/${lessonId}?question=${question.id as string}`,
    });
  }
  return toSummary(question, course, user, await peopleById([user._id]));
}

export async function getQuestion(questionId: string, user: UserDocument): Promise<QuestionDetail> {
  const { question, course } = await loadQuestionContext(questionId, user);
  const answers = await Answer.find({ questionId: question._id }).sort({ createdAt: 1, _id: 1 });
  const people = await peopleById([question.userId, ...answers.map((a) => a.userId)]);
  return {
    ...toSummary(question, course, user, people),
    answers: answers.map((a): AnswerInfo => ({
      id: a.id as string,
      body: a.body,
      author: author(people, a.userId, a.isInstructor),
      createdAt: a.createdAt.toISOString(),
      canDelete: canDelete(a.userId, course, user),
    })),
  };
}

export async function answerQuestion(
  questionId: string,
  user: UserDocument,
  body: string,
): Promise<QuestionDetail> {
  const { question, course } = await loadQuestionContext(questionId, user);
  const isInstructor = course.instructorId.equals(user._id);
  await Answer.create({ questionId: question._id, userId: user._id, body, isInstructor });
  await Question.updateOne(
    { _id: question._id },
    { $inc: { answerCount: 1 }, ...(isInstructor && { hasInstructorAnswer: true }) },
  );
  if (question.userId && !question.userId.equals(user._id)) {
    await notify(question.userId, 'question_answered', {
      title: isInstructor
        ? 'The instructor answered your question'
        : `${user.name} answered your question`,
      body: question.title,
      link: `/learn/${course.slug}/${question.lessonId.toString()}?question=${question.id as string}`,
    });
  }
  return getQuestion(questionId, user);
}

export async function deleteQuestion(questionId: string, user: UserDocument): Promise<void> {
  const { question, course } = await loadQuestionContext(questionId, user);
  if (!canDelete(question.userId, course, user))
    throw new AppError(403, 'FORBIDDEN', 'You can only delete your own questions.');
  await Answer.deleteMany({ questionId: question._id });
  await question.deleteOne();
}

export async function deleteAnswer(answerId: string, user: UserDocument): Promise<void> {
  const answer = isValidObjectId(answerId) ? await Answer.findById(answerId) : null;
  if (!answer) throw new AppError(404, 'ANSWER_NOT_FOUND', 'This answer doesn’t exist any more.');
  const { question, course } = await loadQuestionContext(answer.questionId.toString(), user);
  if (!canDelete(answer.userId, course, user))
    throw new AppError(403, 'FORBIDDEN', 'You can only delete your own answers.');
  await answer.deleteOne();
  const stillHasInstructorAnswer =
    (await Answer.exists({ questionId: question._id, isInstructor: true })) !== null;
  await Question.updateOne(
    { _id: question._id },
    { $inc: { answerCount: -1 }, hasInstructorAnswer: stillHasInstructorAnswer },
  );
}

/** The instructor's inbox: questions across all their courses, unanswered ones by default. */
export async function listStudioQuestions(
  user: UserDocument,
  filter: 'unanswered' | 'all',
): Promise<StudioQuestion[]> {
  const courses = await Course.find({ instructorId: user._id }, { slug: 1, title: 1 }).lean();
  const questions = await Question.find({
    courseId: trusted({ $in: courses.map((c) => c._id) }),
    ...(filter === 'unanswered' && { hasInstructorAnswer: false }),
  })
    .sort({ createdAt: -1, _id: -1 })
    .limit(100)
    .lean();
  const [lessons, people] = await Promise.all([
    Lesson.find({ _id: trusted({ $in: questions.map((q) => q.lessonId) }) }, { title: 1 }).lean(),
    User.find(
      { _id: trusted({ $in: questions.map((q) => q.userId).filter(Boolean) }) },
      { name: 1 },
    ).lean(),
  ]);
  const courseById = new Map(courses.map((c) => [c._id.toString(), c]));
  const lessonById = new Map(lessons.map((l) => [l._id.toString(), l]));
  const nameById = new Map(people.map((p) => [p._id.toString(), p.name]));
  return questions.map((q) => {
    const course = courseById.get(q.courseId.toString())!;
    return {
      id: q._id.toString(),
      title: q.title,
      authorName: q.userId ? (nameById.get(q.userId.toString()) ?? null) : null,
      course: { id: course._id.toString(), slug: course.slug, title: course.title },
      lesson: {
        id: q.lessonId.toString(),
        title: lessonById.get(q.lessonId.toString())?.title ?? 'Removed lesson',
      },
      answerCount: q.answerCount,
      hasInstructorAnswer: q.hasInstructorAnswer,
      createdAt: q.createdAt.toISOString(),
    };
  });
}

/**
 * Account deletion: questions and answers stay (others' replies would lose their meaning
 * without them), but the link to the person is removed. They show as "Former learner".
 */
export async function anonymizeQaByUser(userId: string): Promise<void> {
  await Promise.all([
    Question.updateMany({ userId }, { userId: null }),
    Answer.updateMany({ userId }, { userId: null }),
  ]);
}
