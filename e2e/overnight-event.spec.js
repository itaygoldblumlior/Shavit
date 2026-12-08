// An event can run past midnight: an end time before the start means the next day.
import { test, expect } from '@playwright/test';
import { freezeTime, onboard, MONDAY } from './helpers.js';

test.beforeEach(async ({ page }) => {
  await freezeTime(page); // Sunday 29 Nov 2026
  await onboard(page);
});

test('work 20:55 → 02:00 ends the next day and shows on both days', async ({ page }) => {
  await page.getByRole('button', { name: 'Add a task or event' }).click();
  await page.locator('#add-kind-event').click();
  await page.locator('#task-name').fill('Work');
  await page.locator('#task-time').fill('20:55');
  await page.locator('#task-end').fill('02:00');
  await expect(page.locator('#task-end-note')).toHaveText('Ends 02:00 the next day.');
  await page.locator('#editor-save').click();
  await expect(page.locator('#editor')).toBeHidden();
  const today = page.locator('.slot-event').filter({ hasText: 'Work' });
  await expect(today).toContainText('20:55 – 02:00 next day');
  await today.getByLabel('Complete Work').check();

  // Monday: the rest of it from midnight, ticked with Sunday, no second checkbox.
  await page.locator(`[data-day="${MONDAY}"]`).click();
  const rest = page.locator('.slot-event.from-yesterday');
  await expect(rest).toContainText('until 02:00 · from yesterday');
  await expect(rest).toHaveClass(/is-done/);
  await expect(rest.getByLabel('Complete Work')).toHaveCount(0);

  // Editing keeps the next-day end.
  await rest.getByRole('button', { name: 'Edit Work' }).click();
  await expect(page.locator('#task-end')).toHaveValue('02:00');
  await expect(page.locator('#task-end-note')).toHaveText('Ends 02:00 the next day.');
});

test('the same start and end time is still refused', async ({ page }) => {
  await page.getByRole('button', { name: 'Add a task or event' }).click();
  await page.locator('#add-kind-event').click();
  await page.locator('#task-name').fill('Nap');
  await page.locator('#task-time').fill('14:00');
  await page.locator('#task-end').fill('14:00');
  await page.locator('#editor-save').click();
  await expect(page.locator('#editor-error')).toHaveText('The event has to end after it starts.');
});
