import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../app.js';
import { Course } from '../../models/course.model.js';
import { Lesson } from '../../models/lesson.model.js';
import { User } from '../../models/user.model.js';
import { seedStarterContent, TEAM_EMAIL } from '../../seed/seed.js';
import { useTestDatabase } from '../../test/database.js';

useTestDatabase();
const app = createApp();

beforeEach(async () => {
  await seedStarterContent();
});

describe('starter content', () => {
  it('can be loaded twice without duplicates', async () => {
    const lessonsBefore = await Lesson.countDocuments();
    await seedStarterContent();
    expect(await Course.countDocuments()).toBe(6);
    expect(await Lesson.countDocuments()).toBe(lessonsBefore);
  });

  it('keeps lesson, question and answer ids when loaded again (so progress is never orphaned)', async () => {
    const snapshot = async () =>
      (await Lesson.find().select('+quiz.questions.correctOptionIds').sort({ _id: 1 }).lean()).map(
        (l) =>
          JSON.stringify([
            l._id,
            l.quiz?.questions?.map((q) => [q._id, q.options.map((o) => o._id), q.correctOptionIds]),
          ]),
      );
    const before = await snapshot();
    await seedStarterContent();
    expect(await snapshot()).toEqual(before);
  });

  it('never invents enrollments or ratings', async () => {
    const courses = await Course.find().lean();
    for (const course of courses) {
      expect(course.stats?.enrollmentCount).toBe(0);
      expect(course.stats?.ratingAvg).toBeNull();
      expect(course.stats?.ratingCount).toBe(0);
    }
  });
});

describe('GET /categories', () => {
  it('lists categories with their number of published courses', async () => {
    const res = await request(app).get('/api/v1/categories').expect(200);
    const bySlug = Object.fromEntries(
      res.body.categories.map((c: { slug: string; courseCount: number }) => [
        c.slug,
        c.courseCount,
      ]),
    );
    expect(bySlug['web-development']).toBe(2);
    expect(bySlug.science).toBe(1);
    expect(bySlug.literature).toBe(1);
    expect(bySlug['design']).toBe(1);
    expect(bySlug['business']).toBe(0);
  });
});

describe('GET /courses (Explore)', () => {
  it('lists published courses, newest first', async () => {
    const res = await request(app).get('/api/v1/courses').expect(200);
    expect(res.body.total).toBe(6);
    expect(res.body.items[0].slug).toBe('how-the-web-works');
    expect(res.body.items[0]).toMatchObject({
      priceCents: 0,
      category: { slug: 'web-development' },
    });
  });

  it('filters by category, level, price and duration', async () => {
    const byCategory = await request(app).get('/api/v1/courses?category=design');
    expect(byCategory.body.items.map((c: { slug: string }) => c.slug)).toEqual([
      'visual-design-fundamentals',
    ]);

    expect((await request(app).get('/api/v1/courses?level=advanced')).body.total).toBe(0);
    expect((await request(app).get('/api/v1/courses?price=free')).body.total).toBe(3);
    const paid = await request(app).get('/api/v1/courses?price=paid');
    expect(paid.body.total).toBe(3);
    expect(paid.body.items).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          slug: 'git-and-github-essentials',
          priceCents: 19_900,
          currency: 'INR',
        }),
        expect.objectContaining({ slug: 'thinking-like-a-scientist', priceCents: 24_900 }),
        expect.objectContaining({ slug: 'the-art-of-close-reading', priceCents: 24_900 }),
      ]),
    );
    expect((await request(app).get('/api/v1/courses?duration=short')).body.total).toBe(5);
    expect((await request(app).get('/api/v1/courses?duration=long')).body.total).toBe(0);
  });

  it('finds courses by words in their title, tags or description', async () => {
    const dns = await request(app).get('/api/v1/courses?q=dns').expect(200);
    expect(dns.body.items[0].slug).toBe('how-the-web-works');

    const typography = await request(app).get('/api/v1/courses?q=typography').expect(200);
    expect(typography.body.items[0].slug).toBe('visual-design-fundamentals');
  });

  it('returns an empty list for an unknown category', async () => {
    const res = await request(app)
      .get('/api/v1/courses?category=underwater-basket-weaving')
      .expect(200);
    expect(res.body).toMatchObject({ items: [], total: 0 });
  });

  it('rejects invalid filter values', async () => {
    await request(app).get('/api/v1/courses?level=expert').expect(400);
    await request(app).get('/api/v1/courses?sort=random').expect(400);
  });

  it('never lists unpublished courses', async () => {
    await Course.updateOne({ slug: 'study-smarter' }, { status: 'draft' });
    const res = await request(app).get('/api/v1/courses').expect(200);
    expect(res.body.total).toBe(5);
    await request(app).get('/api/v1/courses/study-smarter').expect(404);
  });
});

describe('GET /courses/:slug', () => {
  it('returns the course with its curriculum outline', async () => {
    const res = await request(app).get('/api/v1/courses/how-the-web-works').expect(200);
    const { course } = res.body;
    expect(course.sections).toHaveLength(3);
    expect(course.sections[0].lessons[0]).toMatchObject({ type: 'article', isPreview: true });
    expect(course.lessonCount).toBe(12); // 10 articles and quizzes, plus 2 YouTube videos
    expect(course.outcomes.length).toBeGreaterThan(0);
  });

  it('never sends lesson content or quiz answers', async () => {
    const res = await request(app).get('/api/v1/courses/how-the-web-works').expect(200);
    const text = JSON.stringify(res.body);
    expect(text).not.toContain('correctOptionIds');
    expect(text).not.toContain('Imagine you type'); // the first article's text
  });

  it('answers 404 for a course that does not exist', async () => {
    const res = await request(app).get('/api/v1/courses/nope').expect(404);
    expect(res.body.error.code).toBe('COURSE_NOT_FOUND');
  });
});

describe('GET /instructors/:id', () => {
  it('shows an instructor with their published courses', async () => {
    const team = await User.findOne({ email: TEAM_EMAIL });
    const res = await request(app).get(`/api/v1/instructors/${team!.id}`).expect(200);
    expect(res.body.instructor).toMatchObject({ name: 'Meridian Team', courseCount: 6 });
    expect(JSON.stringify(res.body)).not.toContain(TEAM_EMAIL); // emails stay private
  });

  it('does not expose ordinary learners or invalid ids', async () => {
    const agent = request.agent(app);
    const signup = await agent
      .post('/api/v1/auth/signup')
      .send({ name: 'Ana', email: 'ana@example.com', password: 'correct horse battery' });
    await request(app).get(`/api/v1/instructors/${signup.body.user.id}`).expect(404);
    await request(app).get('/api/v1/instructors/not-an-id').expect(404);
  });
});
