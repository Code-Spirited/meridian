import AxeBuilder from '@axe-core/playwright';
import { expect, type Page } from '@playwright/test';
import type { ObjectId } from 'mongodb';
import { MongoClient } from 'mongodb';

export const PASSWORD = 'quiet morning river';
export const COURSE = 'how-the-web-works';
const DB_URI = 'mongodb://127.0.0.1:27017/meridian-e2e';

/** A fresh email for every person, so journeys never collide. */
export const uniqueEmail = (name: string) =>
  `${name}.${Date.now()}.${Math.floor(Math.random() * 1e4)}@example.com`;

/**
 * Scans the page for accessibility problems (WCAG 2.2 A and AA rules) with axe.
 * The test fails with a readable list if anything is found.
 */
export async function expectAccessible(page: Page, where: string) {
  // Scan the settled page, not content dimmed while new results load.
  await expect(page.locator('[aria-busy="true"]')).toHaveCount(0);
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  const problems = results.violations.map(
    (v) =>
      `${v.id} (${v.impact}): ${v.help} → ${v.nodes
        .slice(0, 3)
        .map((n) => n.html.replace(/\s+/g, ' ').slice(0, 160))
        .join(' | ')}`,
  );
  expect(problems, `Accessibility problems on ${where}`).toEqual([]);
}

export async function signUp(
  page: Page,
  name: string,
  email = uniqueEmail(name.split(' ')[0]!.toLowerCase()),
) {
  await page.goto('/signup');
  await page.getByLabel('Your name').fill(name);
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD);
  await page.getByRole('button', { name: /create account/i }).click();
  await expect(page).toHaveURL(/\/home/);
  return email;
}

/** Direct database access for test set-up only (roles, quiz answers), never for checks. */
export async function withDb<T>(run: (db: ReturnType<MongoClient['db']>) => Promise<T>) {
  const client = await MongoClient.connect(DB_URI);
  try {
    return await run(client.db());
  } finally {
    await client.close();
  }
}

export const setRoles = (email: string, roles: string[], verified = true) =>
  withDb((db) =>
    db
      .collection('users')
      .updateOne({ email }, { $set: { roles, ...(verified && { emailVerifiedAt: new Date() }) } }),
  );

/** Lesson ids in course order, with the right answers for quizzes (read like the server does). */
export const coursePlan = () =>
  withDb(async (db) => {
    const course = await db.collection('courses').findOne({ slug: COURSE });
    const ids: ObjectId[] = course!.sections.flatMap((s: { lessonIds: ObjectId[] }) => s.lessonIds);
    const lessons = await db
      .collection('lessons')
      .find({ _id: { $in: ids } })
      .toArray();
    const byId = new Map(lessons.map((l) => [l._id.toString(), l]));
    return ids.map((id) => {
      const l = byId.get(id.toString())!;
      return {
        id: id.toString(),
        title: l.title as string,
        type: l.type as string,
        answers:
          l.type === 'quiz'
            ? (l.quiz.questions as { _id: ObjectId; correctOptionIds: ObjectId[] }[]).map((q) => ({
                questionId: q._id.toString(),
                optionIds: q.correctOptionIds.map(String),
              }))
            : null,
      };
    });
  });
