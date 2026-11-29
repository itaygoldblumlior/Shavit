// One-arm exercises: left and right reps per set.
import { test, expect } from '@playwright/test';
import { freezeTime, onboard, createPlan, goTo } from './helpers.js';

test('mark an exercise one arm, log L and R, see them next time', async ({ page }) => {
  await freezeTime(page); // Sunday 29 Nov
  await onboard(page); // "Upper" on Sundays
  await createPlan(page, 'Upper', 'Dumbbell row 12x10 20x8');
  await goTo(page, 'today');
  await page.getByRole('button', { name: 'Open Upper →' }).click();
  await page.locator('[data-exercise-edit="0"]').click();
  await page.locator('#exercise-one-arm').check();
  await page.locator('#editor-save').click();
  await expect(page.locator('section.exercise h3')).toContainText('one arm');

  // Both sides are needed to check a set.
  await page.getByLabel('Dumbbell row set 1 left reps').fill('10');
  await page.getByLabel('Dumbbell row set 1 right reps').fill('10');
  await page.getByLabel('Dumbbell row set 2 left reps').fill('8');
  await page.getByLabel('Dumbbell row set 2 right reps').fill('');
  await page.getByLabel('Complete Dumbbell row set 2').click(); // refused: right side missing
  await expect(page.getByLabel('Complete Dumbbell row set 2')).not.toBeChecked();
  await page.getByLabel('Dumbbell row set 2 right reps').fill('7');
  await page.getByLabel('Complete Dumbbell row set 1').check();
  await page.getByLabel('Complete Dumbbell row set 2').check();
  if (await page.locator('#rest-skip').isVisible()) await page.locator('#rest-skip').click();
  await page.locator('#finish-workout').click();
  await expect(page.locator('#toast')).toContainText('Workout saved');

  // Next Sunday: L/R come back, and "last time" shows both sides.
  await page.clock.setFixedTime(new Date('2026-12-06T10:00:00'));
  await page.reload();
  await goTo(page, 'today');
  await page.getByRole('button', { name: 'Open Upper →' }).click();
  await expect(page.getByLabel('Dumbbell row set 2 left reps')).toHaveValue('8');
  await expect(page.getByLabel('Dumbbell row set 2 right reps')).toHaveValue('7');
  await expect(page.locator('.set-last').nth(1)).toContainText('8L 7R');
});
