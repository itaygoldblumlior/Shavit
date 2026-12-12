// The Month tab: the month at a glance with a fit circle on each day that has one; tap a day
// for its fit, its list and a way there. Uses a made-up photo (a plain coloured picture).
import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { freezeTime, onboard, goTo, toast } from './helpers.js';

const photo = {
  name: 'fit.jpg',
  mimeType: 'image/jpeg',
  buffer: await readFile(new URL('./fixtures/fit.jpg', import.meta.url)),
};

test.beforeEach(async ({ page }) => {
  await freezeTime(page); // Sunday 29 Nov 2026; "Upper" on Sundays
  await onboard(page);
});

test('the month: days, today, planned workouts; next month and back', async ({ page }) => {
  await goTo(page, 'month');
  await expect(page.getByRole('heading', { name: /November/ })).toBeVisible();
  await expect(page.locator('.month-sum')).toHaveText('0 fits · 0 workouts');
  await expect(page.locator('.month-cell[data-month-day]')).toHaveCount(30);
  await expect(page.locator('.month-cell.today')).toHaveAttribute('data-month-day', '2026-11-29');
  await expect(page.locator('[data-month-day="2026-11-29"] .month-mark')).toHaveClass(/planned/);
  await page.getByRole('button', { name: 'Next month' }).click();
  await expect(page.getByRole('heading', { name: /December/ })).toBeVisible();
  await expect(page.locator('[data-month-day="2026-12-06"] .month-mark')).toHaveClass(/planned/);
  await page.getByRole('button', { name: 'Back to this month' }).click();
  await expect(page.getByRole('heading', { name: /November/ })).toBeVisible();
});

test('tap today: add a fit, see it big and as a circle; go to the day; remove and undo', async ({
  page,
}) => {
  await goTo(page, 'month');
  await page.locator('[data-month-day="2026-11-29"]').click();
  const sheet = page.locator('dialog.month-day');
  await expect(sheet.getByRole('heading', { name: /Sun · 29 Nov/ })).toBeVisible();
  await expect(sheet.locator('.month-list')).toContainText('Upper');
  const chooser = page.waitForEvent('filechooser');
  await sheet.getByRole('button', { name: /Add the fit for/ }).click();
  await (await chooser).setFiles(photo);
  await expect(toast(page)).toContainText('Fit saved');
  await expect(sheet.locator('.month-photo img')).toBeVisible();
  await expect(page.locator('[data-month-day="2026-11-29"] .month-fit img')).toBeVisible();
  await expect(page.locator('.month-sum')).toHaveText('1 fit · 0 workouts');
  await sheet.getByRole('button', { name: 'Remove' }).click();
  await expect(sheet).toHaveCount(0);
  await expect(page.locator('[data-month-day="2026-11-29"] .month-fit')).toHaveCount(0);
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.locator('[data-month-day="2026-11-29"] .month-fit img')).toBeVisible();
  await page.locator('[data-month-day="2026-11-29"]').click();
  await expect(sheet.locator('.month-photo img')).toBeVisible();
  await sheet.getByRole('button', { name: 'Go to this day →' }).click();
  await expect(sheet).toHaveCount(0);
  await expect(page.locator('header h1')).toContainText('Today');
});

test('a future day has no photo box, only its plan', async ({ page }) => {
  await goTo(page, 'month');
  await page.getByRole('button', { name: 'Next month' }).click();
  await page.locator('[data-month-day="2026-12-06"]').click();
  const sheet = page.locator('dialog.month-day');
  await expect(sheet.locator('.month-photo')).toHaveCount(0);
  await expect(sheet.locator('.month-list')).toContainText('Upper');
  await sheet.getByRole('button', { name: 'Close' }).click();
  await expect(sheet).toHaveCount(0);
});
