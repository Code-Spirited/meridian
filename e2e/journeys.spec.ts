import { expect, test, type Page } from '@playwright/test';
import {
  COURSE,
  coursePlan,
  expectAccessible,
  PASSWORD,
  setRoles,
  signUp,
  uniqueEmail,
} from './helpers';

/**
 * The main journeys from ARCHITECTURE.md §5, clicked through in a real browser, with an
 * accessibility scan (axe) on every important page, in light and dark mode.
 */

/** The API, called the way the website calls it (same cookies, same-site origin). */
const api = (page: Page) => {
  const origin = new URL(page.url()).origin;
  const headers = { Origin: origin, 'Content-Type': 'application/json' };
  return {
    post: (path: string, data?: unknown) =>
      page.request.post(`${origin}/api/v1${path}`, { headers, data: data ?? {} }),
    put: (path: string, data: unknown) =>
      page.request.put(`${origin}/api/v1${path}`, { headers, data }),
    patch: (path: string, data: unknown) =>
      page.request.patch(`${origin}/api/v1${path}`, { headers, data }),
  };
};

test.describe('J1 · a visitor looks around', () => {
  test('home → courses → search → course → free preview, all accessible', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expectAccessible(page, 'the home page');

    await page
      .getByRole('navigation', { name: 'Main' })
      .getByRole('link', { name: 'Courses' })
      .click();
    await expect(page).toHaveURL(/\/courses/);
    await page.getByRole('searchbox').first().fill('web');
    await page.getByRole('searchbox').first().press('Enter');
    await expect(page).toHaveURL(/\/courses\?q=web/);
    await expect(page.locator('[aria-busy="true"]')).toHaveCount(0); // results settled
    await expect(page.getByRole('link', { name: /How the Web Works/ }).first()).toBeVisible();
    await expectAccessible(page, 'Explore with a search');

    await page
      .getByRole('link', { name: /How the Web Works/ })
      .first()
      .click();
    await expect(page.getByRole('heading', { level: 1, name: 'How the Web Works' })).toBeVisible();
    await expect(page.getByText('No reviews yet')).toBeVisible(); // honest, not invented
    await expectAccessible(page, 'the course page');

    // The first lesson is a free preview: visitors may read it.
    const plan = await coursePlan();
    await page.goto(`/learn/${COURSE}/${plan[0]!.id}`);
    await expect(page.getByRole('heading', { name: plan[0]!.title })).toBeVisible();
    await expect(page.getByText(/Sign in.*to ask the AI tutor/)).toBeVisible();
    await expectAccessible(page, 'a free preview lesson');

    await page.goto('/login');
    await expectAccessible(page, 'the sign-in page');
    await page.goto('/signup');
    await expectAccessible(page, 'the sign-up page');
  });
});

test.describe('YouTube video lessons', () => {
  test('a free preview video plays in YouTube’s privacy-enhanced player, with credit', async ({
    page,
  }) => {
    // The strict security policy must allow YouTube's player and nothing else new.
    const blocked: string[] = [];
    page.on('console', (m) => {
      if (m.type() === 'error' && /Content Security Policy|Refused to frame/i.test(m.text()))
        blocked.push(m.text());
    });
    const video = (await coursePlan()).find((l) => l.type === 'video')!;
    await page.goto(`/learn/${COURSE}/${video.id}`);
    await expect(page.getByRole('heading', { name: video.title })).toBeVisible();

    const player = page.locator('iframe[src^="https://www.youtube-nocookie.com/embed/"]');
    await expect(player).toBeVisible();
    await expect(page.getByRole('link', { name: /DNS Resolution, Step by Step/ })).toHaveAttribute(
      'href',
      /^https:\/\/www\.youtube\.com\/watch\?v=/,
    );
    await expect(page.getByText(/Licensed under CC BY/)).toBeVisible();
    await expectAccessible(page, 'a YouTube video lesson');
    expect(blocked).toEqual([]);
  });
});

test.describe('J2 · a learner enrolls and studies', () => {
  test('sign up → enroll → lesson → note → Q&A → My Learning', async ({ page }) => {
    await signUp(page, 'Lena Learner');
    await expectAccessible(page, 'the learner dashboard');

    await page.goto(`/courses/${COURSE}`);
    await page.getByRole('button', { name: 'Enroll for free' }).click();
    await expect(page).toHaveURL(new RegExp(`/learn/${COURSE}/`));

    const plan = await coursePlan();
    await page.goto(`/learn/${COURSE}/${plan[0]!.id}`);
    await page.getByRole('button', { name: /Complete and continue/ }).click();
    await expect(page).toHaveURL(new RegExp(plan[1]!.id));
    await expect(page.getByText('8%')).toBeVisible(); // 1 of 12 lessons

    // The tutor says plainly that it's off (no AI keys in tests) and points to the Q&A.
    await expect(page.getByText(/The tutor isn’t switched on yet/)).toBeVisible();

    await page.getByLabel('New note').fill('Clients ask, servers answer.');
    await page.getByRole('button', { name: 'Save note' }).click();
    await expect(page.getByText('Clients ask, servers answer.')).toBeVisible();

    await page.getByRole('button', { name: 'Ask a question' }).click();
    await page.getByLabel('Your question').fill('Can one computer be both a client and a server?');
    await page.getByRole('button', { name: 'Post question' }).click();
    await expect(page.getByText('Can one computer be both a client and a server?')).toBeVisible();
    await expectAccessible(page, 'the lesson player with notes and Q&A');

    await page.goto('/learn');
    await expect(page.getByText('How the Web Works').first()).toBeVisible();
    await expectAccessible(page, 'My Learning');
  });
});

test.describe('J3 · a learner finishes and gets a certificate', () => {
  test('last lesson → celebration → public certificate page → PDF', async ({
    page,
    browser,
    baseURL,
  }) => {
    await signUp(page, 'Cara Complete');
    await page.goto(`/courses/${COURSE}`);
    await page.getByRole('button', { name: 'Enroll for free' }).click();
    await expect(page).toHaveURL(new RegExp(`/learn/${COURSE}/`));

    // Every lesson through the API, quizzes with the right answers. (The celebration dialog
    // itself was checked by hand; here we prove the certificate that comes out of it.)
    const plan = await coursePlan();
    const call = api(page);
    for (const lesson of plan.slice(0, -1)) {
      const res = lesson.answers
        ? await call.post(`/learn/${COURSE}/lessons/${lesson.id}/quiz-attempts`, {
            answers: lesson.answers,
          })
        : await call.post(`/learn/${COURSE}/lessons/${lesson.id}/complete`);
      expect(res.ok()).toBe(true);
    }
    const last = plan.at(-1)!;
    expect(last.type).toBe('quiz');
    const res = await call.post(`/learn/${COURSE}/lessons/${last.id}/quiz-attempts`, {
      answers: last.answers,
    });
    const code = (await res.json()).certificateCode as string;
    expect(code).toMatch(/^MRD-[2-9A-Z]{4}-[2-9A-Z]{4}$/);

    await page.goto('/certificates');
    await expect(page.getByRole('heading', { name: 'How the Web Works' })).toBeVisible();
    await expectAccessible(page, 'My certificates');

    // Anyone can check it, signed out, in a separate browser.
    const strangerContext = await browser.newContext({ baseURL });
    const stranger = await strangerContext.newPage();
    await stranger.goto(`/certificates/${code}`);
    await expect(stranger.getByText('Verified by Meridian')).toBeVisible();
    await expect(stranger.getByText('Cara Complete')).toBeVisible();
    await expectAccessible(stranger, 'the public certificate page');
    const pdf = await stranger.request.get(`/api/v1/certificates/${code}/pdf`);
    expect(pdf.headers()['content-type']).toBe('application/pdf');
    await strangerContext.close();
  });
});

test.describe('J6 + J7 · an instructor publishes, an admin approves', () => {
  test('create course → build it → submit → admin publishes → it appears in Explore', async ({
    page,
    browser,
    baseURL,
  }) => {
    const teacherEmail = await signUp(page, 'Theo Teacher');
    await setRoles(teacherEmail, ['learner', 'instructor']);

    await page.goto('/studio');
    await expectAccessible(page, 'the Studio');
    await page.getByRole('button', { name: 'New course' }).first().click();
    const title = `Practical Kitchen Science ${Date.now() % 10000}`;
    await page.getByLabel('Course title').fill(title);
    await page.getByLabel('Category').selectOption({ index: 1 });
    await page.getByRole('button', { name: /^Create/ }).click();
    await expect(page).toHaveURL(/\/studio\/courses\/[a-f0-9]{24}\/details/);
    await expectAccessible(page, 'the course details editor');
    const courseId = page.url().match(/courses\/([a-f0-9]{24})/)![1]!;

    // The content itself, through the same API the editor uses.
    const call = api(page);
    expect(
      (
        await call.put(`/studio/courses/${courseId}`, {
          title,
          subtitle: 'Why recipes work, explained with simple experiments.',
          description:
            'Cooking is chemistry and physics you can eat. In this course you will run small, safe experiments in your own kitchen and learn why bread rises, why onions brown and why salt matters.',
          categorySlug: 'personal-growth',
          level: 'beginner',
          priceCents: 0,
          tags: ['cooking'],
          outcomes: ['Explain why dough rises', 'Brown onions on purpose'],
          requirements: [],
          audience: [],
        })
      ).ok(),
    ).toBe(true);
    const sectionRes = await call.post(`/studio/courses/${courseId}/sections`, { title: 'Basics' });
    const sectionId = (await sectionRes.json()).course.sections[0].id as string;
    for (const [i, lessonTitle] of ['Heat', 'Salt', 'Sugar'].entries()) {
      const created = await call.post(`/studio/courses/${courseId}/sections/${sectionId}/lessons`, {
        title: lessonTitle,
        type: 'article',
      });
      const lessonId = (await created.json()).lessonId as string;
      const updated = await call.patch(`/studio/lessons/${lessonId}`, {
        isPreview: i === 0,
        articleBody: `# ${lessonTitle}\n\n${'A clear explanation with an experiment you can try. '.repeat(12)}`,
      });
      expect(updated.ok()).toBe(true);
    }

    await page.goto(`/studio/courses/${courseId}/publish`);
    await page.getByRole('button', { name: 'Submit for review' }).click();
    await expect(page.getByText(/In review|waiting for review/i).first()).toBeVisible();

    // An admin publishes it.
    const adminContext = await browser.newContext({ baseURL });
    const admin = await adminContext.newPage();
    const adminEmail = await signUp(admin, 'Ada Admin', uniqueEmail('ada'));
    await setRoles(adminEmail, ['learner', 'admin']);
    await admin.goto('/admin/reviews');
    await expect(admin.getByText(title)).toBeVisible();
    await expectAccessible(admin, 'the review queue');
    await admin.getByRole('button', { name: 'Publish' }).first().click();
    await expect(admin.getByText(`“${title}” is now published`)).toBeVisible();
    await admin.goto('/admin');
    await expectAccessible(admin, 'the admin overview');
    await adminContext.close();

    // The instructor is told, and the course is live for everyone.
    await page.goto('/notifications');
    await expect(page.getByText(`“${title}” is live`)).toBeVisible();
    await page.goto(`/courses?q=${encodeURIComponent('Kitchen Science')}`);
    await expect(page.getByRole('link', { name: new RegExp(title) }).first()).toBeVisible();
    await page.goto(`/studio/courses/${courseId}/analytics`);
    await expect(page.getByText('New learners per week')).toBeVisible();
    await expectAccessible(page, 'course analytics');
  });
});

test.describe('Dark mode', () => {
  test('key pages stay accessible in dark mode', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Switch to dark theme' }).click();
    await expect(page.locator('html')).toHaveClass(/dark/);
    await expectAccessible(page, 'the home page (dark)');
    await page.goto(`/courses/${COURSE}`);
    await expectAccessible(page, 'the course page (dark)');

    await signUp(page, 'Dana Dark');
    await expectAccessible(page, 'the dashboard (dark)');
    await page.goto(`/courses/${COURSE}`);
    await page.getByRole('button', { name: 'Enroll for free' }).click();
    await expect(page).toHaveURL(new RegExp(`/learn/${COURSE}/`));
    await expectAccessible(page, 'the lesson player (dark)');
  });
});

test.describe('Phone @phone', () => {
  test('the bottom tab bar reaches the main places', async ({ page }) => {
    await signUp(page, 'Pia Phone');
    const tabs = page.getByRole('navigation', { name: 'Main' }).last();
    await tabs.getByRole('link', { name: 'Courses' }).click();
    await expect(page).toHaveURL(/\/courses/);
    await expectAccessible(page, 'Explore on a phone');
    await tabs.getByRole('link', { name: 'My Learning' }).click();
    await expect(page).toHaveURL(/\/learn$/);
    await expectAccessible(page, 'My Learning on a phone');
  });
});

test.describe('Signing in again', () => {
  test('a returning learner signs in and lands on their home', async ({ page, context }) => {
    const email = await signUp(page, 'Rita Return');
    await context.clearCookies();
    await page.goto('/login');
    await page.getByLabel('Email').fill(email);
    await page.getByLabel('Password', { exact: true }).fill(PASSWORD);
    await page.getByRole('button', { name: /sign in/i }).click();
    await expect(page).toHaveURL(/\/home/);
  });
});
