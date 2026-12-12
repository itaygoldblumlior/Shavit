// The exercise picker: a pop-down of your own exercises and the library, in Add exercise,
// Swap exercise and the Workouts search.
import { test, expect } from '@playwright/test';
import { freezeTime, onboard, createPlan, goTo } from './helpers.js';

const NOTE = 'Bench press 40x8 60x6\nRow 40x10 50x8\nDB curls 10x12';

test.beforeEach(async ({ page }) => {
  await freezeTime(page); // Sunday 29 Nov 2026
  await onboard(page);
  await createPlan(page, 'Upper', NOTE); // on Sundays
});

test('Add exercise on a plan: type, pick from the pop-down', async ({ page }) => {
  await page.getByRole('button', { name: 'Open Upper plan' }).click();
  await page.locator('#add-exercise').click();
  await page.locator('#new-ex-name').fill('curl');
  const list = page.locator('#new-ex-name-options');
  await expect(list.getByRole('option').first()).toContainText('DB curls');
  await expect(list.getByRole('option').first()).toContainText('Yours');
  await expect(list.getByRole('option', { name: /Hammer Curls/i }).first()).toBeVisible();
  await list
    .getByRole('option', { name: /Hammer Curls/i })
    .first()
    .click();
  await expect(page.locator('#new-ex-name')).toHaveValue(/Hammer Curls/i);
  await expect(list).toBeHidden();
  await page.locator('#new-ex-sets').fill('10x12');
  await page.locator('#editor-save').click();
  await expect(page.locator('.ex-row strong').last()).toHaveText(/Hammer Curls/i);
});

test('Add exercise in a workout and Swap use the same pop-down', async ({ page }) => {
  await goTo(page, 'today');
  await page.getByRole('button', { name: /Open Upper/ }).click();
  await page.locator('[data-exercise-swap="2"]').click();
  await page.locator('#swap-name').fill('hammer');
  await page
    .locator('#swap-name-options')
    .getByRole('option', { name: /Hammer Curls/i })
    .first()
    .click();
  await expect(page.locator('#swap-name')).toHaveValue(/Hammer Curls/i);
  await page.locator('#editor-save').click();
  await expect(page.getByRole('heading', { name: /Hammer Curls/i }).first()).toBeVisible();

  await page.locator('#add-exercise').click();
  await page.locator('#exercise-name').fill('bench');
  await expect(page.locator('#exercise-name-options').getByRole('option').first()).toContainText(
    'Bench press',
  );
});

test('Workouts search finds exercises too, and a tap opens How to', async ({ page }) => {
  await goTo(page, 'plans');
  await page.locator('#plan-search').fill('lunge');
  await expect(page.locator('#no-plans-found')).toBeVisible();
  const option = page.locator('#plan-search-options').getByRole('option').first();
  await expect(option).toContainText(/lunge/i);
  await option.click();
  await expect(page.locator('dialog.howto')).toBeVisible();
  await expect(page.locator('#howto-title')).toContainText(/lunge/i);
});
