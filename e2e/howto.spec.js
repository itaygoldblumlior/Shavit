// Help for new gym goers: How to on every exercise, and Gym basics in Help & tour.
import { test, expect } from '@playwright/test';
import { freezeTime, goTo, createPlan, MONDAY } from './helpers.js';

test.beforeEach(async ({ page }) => {
  await freezeTime(page);
  await page.goto('/');
  await page.getByRole('button', { name: /Build my day/ }).click();
  await page.getByRole('button', { name: /2 days a week/ }).click();
  await page.getByRole('button', { name: 'Let’s go' }).click();
  await page.locator('#shavit-tutorial').getByRole('button', { name: 'Skip tour' }).click();
});

test('How to in a workout: photos, muscles, steps, watch-outs and a starting weight', async ({
  page,
}) => {
  await page.locator(`[data-day="${MONDAY}"]`).click();
  await page.getByRole('button', { name: 'Open Full body A →' }).click();
  await page.getByRole('button', { name: 'How to do Goblet squat' }).click();
  const sheet = page.locator('dialog#howto');
  await expect(sheet.getByRole('heading', { name: 'Goblet squat' })).toBeVisible();
  const photo = sheet.getByRole('img', { name: /start position/ });
  await expect(photo).toBeVisible();
  // The photo really loaded from the app's own files.
  await expect.poll(() => photo.evaluate((img) => img.complete && img.naturalWidth > 0)).toBe(true);
  await expect(sheet).toContainText('Works');
  await expect(sheet.getByRole('heading', { name: 'How to do it' })).toBeVisible();
  await expect(sheet.getByRole('heading', { name: 'Watch out for' })).toBeVisible();
  await expect(sheet).toContainText('First time? Pick a starting weight');
  await sheet.getByRole('button', { name: 'Close' }).click();
  await expect(sheet).toHaveCount(0);
});

test('an unknown name offers a search of the library', async ({ page }) => {
  await createPlan(page, 'Odd', 'Zercher wobble press 40x8');
  await page.getByRole('button', { name: 'Open Odd plan' }).click();
  await page.getByRole('button', { name: 'How to do Zercher wobble press' }).click();
  const sheet = page.locator('dialog#howto');
  await expect(sheet).toContainText('Shavit doesn’t know');
  await sheet.getByLabel('Search exercises').fill('lunge');
  await sheet.locator('[data-howto-pick]').first().click();
  await expect(sheet.getByRole('heading', { name: 'How to do it' })).toBeVisible();
});

test('plans have a ? for each exercise, and Help & tour has Gym basics', async ({ page }) => {
  await goTo(page, 'plans');
  await page.getByRole('button', { name: 'Open Full body B plan' }).click();
  await page.getByRole('button', { name: 'How to do Leg press' }).click();
  await expect(
    page.locator('dialog#howto').getByRole('heading', { name: 'Leg press' }),
  ).toBeVisible();
  await page.locator('dialog#howto').getByRole('button', { name: 'Close' }).click();

  await goTo(page, 'settings');
  await page.getByRole('button', { name: /Help & tour/ }).click();
  await expect(page.getByRole('heading', { name: 'Gym basics' })).toBeVisible();
  await page.getByText('Sets and reps').click();
  await expect(page.getByText('A rep is one lift.')).toBeVisible();
});
