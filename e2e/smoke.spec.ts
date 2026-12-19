import { expect, test, type Page } from '@playwright/test';
import { signUp } from './helpers';

/*
 * Every page, as a visitor and as a signed-in learner: it must load, show its heading,
 * fit the window (no sideways scrolling) and produce NO console errors or page crashes.
 * Catches problems no single journey test would notice, on pages nobody clicked lately.
 */

const PUBLIC_PAGES = [
  '/',
  '/courses',
  '/courses?price=paid',
  '/courses/how-the-web-works',
  '/courses/thinking-like-a-scientist',
  '/categories/science',
  '/login',
  '/signup',
  '/forgot-password',
  '/privacy',
  '/terms',
  '/this-page-does-not-exist',
];

const SIGNED_IN_PAGES = [
  '/',
  '/home',
  '/learn',
  '/wishlist',
  '/certificates',
  '/purchases',
  '/notifications',
  '/settings/profile',
  '/settings/account',
  '/teach',
  '/courses/git-and-github-essentials',
];

function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  page.on('pageerror', (e) => errors.push(e.message));
  return errors;
}

async function checkPage(page: Page, path: string, errors: string[]) {
  errors.length = 0;
  await page.goto(path);
  await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible();
  await page.waitForLoadState('networkidle');
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow, `${path} scrolls sideways`).toBeLessThanOrEqual(0);
  expect(errors, `console errors on ${path}`).toEqual([]);
}

test('every public page loads cleanly', async ({ page }) => {
  const errors = watchErrors(page);
  for (const path of PUBLIC_PAGES) await checkPage(page, path, errors);
});

test('every signed-in page loads cleanly', async ({ page }) => {
  const errors = watchErrors(page);
  await signUp(page, 'Sam Smoke');
  for (const path of SIGNED_IN_PAGES) await checkPage(page, path, errors);
});

test.describe('On a phone @phone', () => {
  test('public pages fit the screen', async ({ page }) => {
    const errors = watchErrors(page);
    for (const path of PUBLIC_PAGES) await checkPage(page, path, errors);
  });

  test('signed-in pages fit the screen', async ({ page }) => {
    const errors = watchErrors(page);
    await signUp(page, 'Pat Phone');
    for (const path of SIGNED_IN_PAGES) await checkPage(page, path, errors);
  });
});
