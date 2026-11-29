// Rest timer between sets, and the backup reminder on Today.
import { test, expect } from '@playwright/test';
import { freezeTime, onboard, createPlan, goTo } from './helpers.js';

test('checking a set starts a 90 s rest; +15s, done buzz, change the default', async ({ page }) => {
  await freezeTime(page); // the clock is controlled by the test
  await onboard(page);
  await createPlan(page, 'Upper', 'Bench press 40x8 60x6 60x6');
  await goTo(page, 'today');
  await page.getByRole('button', { name: 'Open Upper →' }).click();
  const bar = page.locator('#rest-bar');
  await page.locator('input[data-done]').first().check(); // warm-up
  await expect(bar).toBeVisible();
  await expect(bar).toContainText('Next: Bench press · set 1');
  await expect(page.locator('#rest-time')).toHaveText('1:30');
  await page.locator('#rest-plus').click();
  await expect(page.locator('#rest-time')).toHaveText('1:45');
  await page.clock.fastForward(106_000);
  await expect(bar).toContainText('REST DONE');

  // Pick 2:00 as the new default; the next set starts a 2:00 rest.
  await page.locator('input[data-done]').nth(1).check();
  await page.locator('#rest-time').click();
  await page.getByRole('button', { name: '2:00' }).click();
  await expect(page.locator('#rest-time')).toHaveText('2:00');
  await page.locator('#rest-skip').click();
  await expect(bar).toBeHidden();
  await page.locator('input[data-done]').nth(2).check(); // the last set: no rest
  await expect(bar).toBeHidden();
  // Leaving the workout stops any rest.
  await page.locator('input[data-done]').nth(2).uncheck();
  await page.locator('input[data-done]').nth(1).uncheck();
  await page.locator('input[data-done]').nth(1).check();
  await expect(page.locator('#rest-time')).toHaveText('2:00');
  await page.locator('#back-workout').click();
  await expect(bar).toBeHidden();
});

test('after 14 days a backup card shows on Today; × puts it off for a week', async ({ page }) => {
  await freezeTime(page); // Sunday 29 Nov 2026
  await onboard(page);
  await createPlan(page, 'Upper', 'Bench press 40x8 60x6');
  await goTo(page, 'today');
  await expect(page.locator('.backup-card')).toHaveCount(0);

  await page.clock.setFixedTime(new Date('2026-12-14T10:00:00'));
  await page.reload();
  const card = page.locator('.backup-card');
  await expect(card).toContainText('Time for a little backup?');
  await expect(card).toContainText('You haven’t saved one yet.');
  await page.locator('#backup-later').click();
  await expect(card).toHaveCount(0);

  await page.clock.setFixedTime(new Date('2026-12-21T10:00:00'));
  await page.reload();
  await expect(card).toBeVisible();
  const download = page.waitForEvent('download');
  await page.locator('#backup-save').click();
  await download;
  await expect(card).toHaveCount(0);
});
