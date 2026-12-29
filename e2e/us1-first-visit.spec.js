// US-1 · First visit: a new user gets a short tutorial so they know where things are.
import { test, expect } from '@playwright/test';
import { freezeTime, onboard, goTo } from './helpers.js';

test.beforeEach(async ({ page }) => freezeTime(page));

test('a new visitor sees the welcome page, sets a schedule and gets the 5-step tour', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: /You put it in\./ })).toBeVisible();
  await expect(page.getByText('No signup. Your records stay on your device.')).toBeVisible();

  await onboard(page, { skipTour: false });
  const tour = page.locator('#shavit-tutorial');
  await expect(tour).toContainText('1 / 5');
  for (let step = 2; step <= 5; step++) {
    await tour.getByRole('button', { name: /Next/ }).click();
    await expect(tour).toContainText(`${step} / 5`);
    // No plan with exercises yet: step 3 shows how to make one.
    if (step === 3) await expect(tour).toContainText('Make your first plan.');
    if (step === 5) await expect(tour).toContainText('Everything stays in this browser.');
  }
  await tour.getByRole('button', { name: /Next|Done|Finish|Let/ }).click();
  await expect(tour).toBeHidden();

  // The planner opens on today.
  await expect(page.getByRole('heading', { name: 'Today', exact: true, level: 1 })).toBeVisible();
  await expect(page.locator('header.top .h-sub')).toHaveText('Sunday 29 November');
});

test('the tour shows only once, and can be replayed from More', async ({ page }) => {
  await onboard(page);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Today', exact: true, level: 1 })).toBeVisible();
  await expect(page.locator('#shavit-tutorial')).toHaveCount(0);

  await goTo(page, 'settings');
  await page.getByRole('button', { name: /Help & tour/ }).click();
  await page.getByRole('button', { name: 'Show me the basics' }).click();
  await expect(page.locator('#shavit-tutorial')).toContainText('1 / 5');
});

test('after a starter plan, the tour says the plan is ready', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Build my day/ }).click();
  await page.getByRole('button', { name: /2 days a week/ }).click();
  await page.getByRole('button', { name: 'Let’s go' }).click();
  const tour = page.locator('#shavit-tutorial');
  await tour.getByRole('button', { name: /Next/ }).click();
  await tour.getByRole('button', { name: /Next/ }).click();
  await expect(tour).toContainText('Your plan is ready.');
});

test('a rest day says so above the timeline, with a way to add something', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Build my day/ }).click();
  await page.getByRole('button', { name: /2 days a week/ }).click(); // Mon + Thu; today is Sunday
  await page.getByRole('button', { name: 'Let’s go' }).click();
  await page.locator('#shavit-tutorial').getByRole('button', { name: 'Skip tour' }).click();
  const note = page.locator('.rest-day');
  await expect(note).toContainText('Rest day');
  await expect(note).toBeInViewport();
  await note.getByRole('button', { name: '＋ Add' }).click();
  await expect(page.locator('#add-kind-workout')).toBeVisible();
});
