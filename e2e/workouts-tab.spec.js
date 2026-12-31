// The Workouts tab: Plans / History / Progress, compact plan rows.
import { test, expect } from '@playwright/test';
import { freezeTime, onboard, createPlan, goTo } from './helpers.js';

test.beforeEach(async ({ page }) => {
  await freezeTime(page);
  await onboard(page); // "Upper" on Sundays
});

test('a plan row shows its days and when it was last done', async ({ page }) => {
  await createPlan(page, 'Upper', 'Bench press 40x8 60x6');
  const row = page.locator('[data-plan-card]', { hasText: 'Upper' });
  await expect(row).toContainText('Sun');
  await expect(row).toContainText('not done yet');

  await goTo(page, 'today');
  await page.getByRole('button', { name: 'Open Upper →' }).click();
  await expect(page.locator('#finish-workout')).toBeDisabled(); // workout screen is open
  for (const box of await page.locator('input[data-done]').all()) await box.check();
  await page.locator('#finish-workout').click();
  await goTo(page, 'plans');
  await expect(row).toContainText('last: today ✓');
});

test('History lists finished workouts; Progress keeps the graphs', async ({ page }) => {
  await createPlan(page, 'Upper', 'Bench press 40x8 60x6');
  await page.getByRole('tab', { name: 'History' }).click();
  await expect(page.locator('main')).toContainText('No workouts logged yet.');

  await goTo(page, 'today');
  await page.getByRole('button', { name: 'Open Upper →' }).click();
  await expect(page.locator('#finish-workout')).toBeDisabled(); // workout screen is open
  for (const box of await page.locator('input[data-done]').all()) await box.check();
  await page.locator('#finish-workout').click();
  await goTo(page, 'plans');
  await page.getByRole('tab', { name: 'History' }).click();
  await expect(page.locator('[data-history]')).toContainText('Upper');

  await page.getByRole('tab', { name: 'Progress' }).click();
  const row = page.getByRole('button', { name: /Bench press, best 60 kg × 6/ });
  await expect(row).toContainText('Best 60 × 6');
  await expect(page.locator('details.plan-group', { has: row })).toContainText('Upper');
  await row.click();
  await expect(page.locator('#graph-exercise')).toHaveValue('Bench press');
  await page.locator('#back-progress').click();
  await expect(row).toBeVisible();
});

test('search filters the plan list', async ({ page }) => {
  await createPlan(page, 'Upper', 'Bench press 40x8 60x6');
  await createPlan(page, 'Legs', 'Squat 60x5 100x5');
  await page.locator('#plan-search').fill('squat');
  await expect(page.locator('[data-plan-card]:visible')).toHaveCount(1);
  await expect(page.locator('[data-plan-card]:visible')).toContainText('Legs');
});

test('the tab bar has four tabs; streaks live in Workouts → Progress', async ({ page }) => {
  await expect(page.locator('nav [data-view]')).toHaveCount(4);
  await expect(page.locator('nav [data-view="progress"]')).toHaveCount(0);
  await goTo(page, 'plans');
  await page.getByRole('tab', { name: 'Progress' }).click();
  await page.locator('#recap-strip summary').click();
  await expect(page.locator('.stats .card', { hasText: 'Training-day streak' })).toBeVisible();
});

test('the This week card counts workouts and jumps to the next one', async ({ page }) => {
  await createPlan(page, 'Upper', 'Bench press 40x8 60x6'); // Sundays; today is Sun 29 Nov
  const card = page.locator('.week-card');
  await expect(card).toContainText('THIS WEEK · 0 OF 1 DONE');
  await expect(card).toContainText('Next: Upper today');
  await card.getByRole('button', { name: /Next: Upper today/ }).click();
  await expect(page.getByRole('button', { name: 'Open Upper →' })).toBeVisible();

  await page.getByRole('button', { name: 'Open Upper →' }).click();
  await expect(page.locator('#finish-workout')).toBeDisabled();
  for (const box of await page.locator('input[data-done]').all()) await box.check();
  await page.locator('#finish-workout').click();
  await goTo(page, 'plans');
  await expect(card).toContainText('THIS WEEK · 1 OF 1 DONE');
  await expect(card).toContainText('Week done. Nice work.');
  await expect(card.getByRole('button', { name: /Upper, done/ })).toContainText('✓');
});

test('missed workouts are counted honestly, not as "week done"', async ({ page }) => {
  // Today is Sunday 29 Nov; a workout on every day, only today's done.
  await createPlan(page, 'Upper', 'Bench press 40x8 60x6');
  await page.clock.setFixedTime(new Date('2026-12-05T20:00:00')); // Saturday, nothing logged
  await page.reload();
  await page.getByRole('button', { name: 'Not now' }).click(); // the evening "How was today?"
  await goTo(page, 'plans');
  const card = page.locator('.week-card');
  await expect(card).toContainText('0 OF 1 DONE');
  await expect(card).toContainText('0 of 1 this week. Fresh start tomorrow.');
  await expect(card).not.toContainText('Week done');
  await expect(card.getByRole('button', { name: /Upper, missed/ })).toContainText('×');
});

test('Progress: exercises grouped by plan, folded after the first', async ({ page }) => {
  await createPlan(page, 'Upper', 'Bench press 40x8 60x6');
  await createPlan(page, 'Legs', 'Squat 60x5 100x5');
  await page.getByRole('tab', { name: 'Progress' }).click();
  const groups = page.locator('details.plan-group');
  await expect(groups).toHaveCount(2);
  await expect(groups.nth(0)).toHaveAttribute('open', '');
  await expect(groups.nth(1)).not.toHaveAttribute('open', '');
  await expect(page.locator('[data-progress-exercise]:visible')).toHaveCount(1);
  await groups.nth(1).locator('summary').click();
  await expect(page.locator('[data-progress-exercise]:visible')).toHaveCount(2);
  await expect(
    groups.filter({ hasText: 'Legs' }).locator('[data-progress-exercise]'),
  ).toContainText('No sessions yet');
});
