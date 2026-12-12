// A note on cardio: saved with the day's cardio, shown in History and as "Last time" next week.
import { test, expect } from '@playwright/test';
import { freezeTime, onboard, goTo, toast } from './helpers.js';

test.beforeEach(async ({ page }) => {
  await freezeTime(page); // Sunday 29 Nov 2026
  await onboard(page);
  await goTo(page, 'today');
});

test('add a note to cardio; it shows in History and as Last time a week later', async ({
  page,
}) => {
  await page.getByRole('button', { name: 'Add a task or event' }).click();
  await page.locator('#add-kind-workout').click();
  await page.locator('#new-workout-type').selectOption('cardio');
  await page.locator('#new-workout-time').fill('19:00');
  await page.getByLabel(/Repeat every/).check();
  await page.locator('#editor-save').click();
  await page.getByRole('button', { name: 'Open Treadmill →' }).click();
  await expect(page.locator('.cardio-last')).toHaveCount(0);
  await page.locator('#cardio-minutes').fill('30');
  await page.locator('#cardio-note').fill('Incline 8, speed 5.5');
  await page.locator('#finish-cardio').click();
  await expect(toast(page)).toContainText('Cardio saved');

  await page.getByRole('button', { name: 'View Treadmill →' }).click();
  await expect(page.locator('.cardio-note-saved')).toContainText('Incline 8, speed 5.5');
  await page.locator('#edit-cardio').click();
  await expect(page.locator('#cardio-note')).toHaveValue('Incline 8, speed 5.5');

  await goTo(page, 'plans');
  await page.locator('[data-workout-tab="history"]').click();
  await expect(page.locator('.list-row', { hasText: 'Treadmill' })).toContainText(
    '30 min cardio · Incline 8, speed 5.5',
  );

  await page.clock.setSystemTime(new Date('2026-12-06T10:00:00'));
  await page.reload();
  await goTo(page, 'today');
  await page.getByRole('button', { name: 'Open Treadmill →' }).click();
  await expect(page.locator('.cardio-last')).toContainText('Last time · ');
  await expect(page.locator('.cardio-last')).toContainText('Incline 8, speed 5.5');
  await expect(page.locator('#cardio-note')).toHaveValue('');
});

test('clearing the note removes it', async ({ page }) => {
  await page.getByRole('button', { name: 'Add a task or event' }).click();
  await page.locator('#add-kind-workout').click();
  await page.locator('#new-workout-type').selectOption('cardio');
  await page.locator('#editor-save').click();
  await page.getByRole('button', { name: 'Open Treadmill →' }).click();
  await page.locator('#cardio-note').fill('Too hot today');
  await page.locator('#finish-cardio').click();
  await page.getByRole('button', { name: 'View Treadmill →' }).click();
  await page.locator('#edit-cardio').click();
  await page.locator('#cardio-note').fill('   ');
  await page.locator('#finish-cardio').click();
  await page.getByRole('button', { name: 'View Treadmill →' }).click();
  await expect(page.locator('.cardio-note-saved')).toHaveCount(0);
});
