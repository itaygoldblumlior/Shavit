// Press and hold a workout on Today's timeline to remove it: just this day, or every week.
import { test, expect } from '@playwright/test';
import { freezeTime, onboard, toast } from './helpers.js';

test.beforeEach(async ({ page }) => {
  await freezeTime(page); // Sunday 29 Nov 2026
  await onboard(page); // "Upper" on Sundays
});

const holdOn = async (page, locator) => {
  // Let anything still settling after setup (timeline sizing, toasts) finish first.
  await page.clock.runFor(3000);
  await locator.scrollIntoViewIfNeeded();
  const box = await locator.boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  // The page's clock is frozen for these tests, so move it on by hand.
  await page.clock.runFor(700);
  await page.mouse.up();
};

test('hold → just this day; undo brings it back; a tap still opens the workout', async ({
  page,
}) => {
  const upper = page.getByRole('button', { name: 'Open Upper →' });
  await holdOn(page, upper);
  await expect(page.getByRole('heading', { name: 'Remove Upper?' })).toBeVisible();
  await expect(page.locator('#editor')).toContainText('on your schedule every Sunday');
  await page.locator('#editor-save').click(); // "Just 29 Nov"
  await expect(upper).toHaveCount(0);
  await expect(toast(page)).toContainText('Upper removed from 29 Nov');
  // Next Sunday still has it.
  await page.locator('#next-week').click();
  await page.locator('[data-day="2026-12-06"]').click();
  await expect(page.getByRole('button', { name: 'Open Upper →' })).toBeVisible();
  await page.locator('[data-day="2026-12-06"]').click();

  // Undo restores today, and a normal tap opens the workout.
  await page.getByRole('button', { name: 'Back to today' }).click();
  await page.getByRole('button', { name: 'Undo' }).click();
  await page.getByRole('button', { name: 'Open Upper →' }).click();
  await expect(page.locator('#finish-workout')).toBeVisible();
});

test('⋯ → Remove… → every Sunday from now on', async ({ page }) => {
  await page.getByRole('button', { name: 'Time for Upper' }).click();
  await page.getByRole('button', { name: 'Remove…' }).click();
  await page.getByRole('button', { name: 'Every Sunday from now on' }).click();
  await expect(toast(page)).toContainText('Upper removed from every Sunday');
  await expect(page.getByRole('button', { name: 'Open Upper →' })).toHaveCount(0);
  await page.locator('#next-week').click();
  await page.locator('[data-day="2026-12-06"]').click();
  await expect(page.getByRole('button', { name: 'Open Upper →' })).toHaveCount(0);
});
