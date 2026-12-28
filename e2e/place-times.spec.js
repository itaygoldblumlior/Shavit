// "Give everything a time": a workout without a time can get one, or be moved to another day
// (only those dates, never the weekly routine). The time and minutes fields line up.
import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { freezeTime, onboard, goTo, toast } from './helpers.js';

// A workout with no time: export a backup, drop the times, import it back.
async function untimedWorkout(page) {
  await freezeTime(page); // Sunday 29 Nov 2026
  await onboard(page); // "Upper" on Sundays
  await goTo(page, 'settings');
  const downloading = page.waitForEvent('download');
  await page.locator('[data-space="backup"]').click();
  await page.getByRole('button', { name: 'Export backup' }).click();
  const backup = JSON.parse(await readFile(await (await downloading).path(), 'utf8'));
  for (const list of Object.values(backup.schedule)) for (const a of list) delete a.time;
  await page.locator('#import-backup').setInputFiles({
    name: 'untimed.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(backup)),
  });
  await page.locator('#import-mode').selectOption('replace');
  await page.locator('#editor-save').click();
  await expect(page.locator('#editor')).toBeHidden();
  await goTo(page, 'today');
  await page.locator('#place-times').click();
  await expect(page.locator('#editor')).toContainText('Give everything a time');
}

test('a workout without a time can be moved to another day from the "give it a time" sheet', async ({
  page,
}) => {
  await untimedWorkout(page);
  await page.getByRole('button', { name: 'Move Upper to another day' }).click();
  await expect(page.locator('#editor')).toContainText('Move this workout');
  await expect(page.locator('#editor')).toContainText('not your weekly routine');
  await page.locator('#move-date').fill('2026-11-30');
  await page.locator('#editor-save').click();
  await expect(page.locator('#editor')).toBeHidden();
  // It's on Monday now (still waiting for a time), and Sunday is free.
  await expect(page.locator('main')).toContainText('Monday 30 November');
  await page.locator('#place-times').click();
  await expect(page.locator('#editor')).toContainText('Upper');
  await page.locator('#close-editor').click();
  await expect(page.locator('[data-day="2026-11-29"]')).toHaveAttribute('aria-label', /Rest/);
});

test('the time and minutes fields are the same height and side by side', async ({ page }) => {
  await untimedWorkout(page);
  const time = await page.locator('#editor input[type="time"]').first().boundingBox();
  const minutes = await page.locator('#editor input[type="number"]').first().boundingBox();
  expect(Math.abs(time.height - minutes.height)).toBeLessThanOrEqual(1);
  expect(time.x + time.width).toBeLessThanOrEqual(minutes.x); // no overlap
});

test('the sheet lets you skip it today (with Undo), remove it, add something, or close it', async ({
  page,
}) => {
  await untimedWorkout(page);
  // The buttons sit below the fields, never on top of them.
  const minutes = await page.locator('#editor input[type="number"]').first().boundingBox();
  const move = await page.getByRole('button', { name: 'Move Upper to another day' }).boundingBox();
  expect(minutes.y + minutes.height).toBeLessThanOrEqual(move.y);

  await page.getByRole('button', { name: 'Skip Upper today' }).click();
  await expect(page.locator('#editor')).toBeHidden();
  await expect(toast(page)).toContainText('Upper removed from');
  await page.getByRole('button', { name: 'Undo' }).click();
  await page.locator('#place-times').click();

  await page.getByRole('button', { name: 'Remove Upper' }).click();
  await expect(page.locator('#editor')).toContainText('Upper');
  await expect(page.locator('#editor')).toContainText(/every/i);
  await page.locator('#close-editor').click();

  await page.locator('#place-times').click();
  await page.getByRole('button', { name: 'Not now' }).click();
  await expect(page.locator('#editor')).toBeHidden();

  await page.locator('#place-times').click();
  await page.getByRole('button', { name: '＋ Add something' }).click();
  await expect(page.locator('#add-kind-workout')).toBeVisible();
});
