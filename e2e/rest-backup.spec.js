// Rest timer between sets, and the backup reminder on Today.
import { test, expect } from '@playwright/test';
import { freezeTime, onboard, createPlan, goTo } from './helpers.js';

test('rest timer: 2:00 default, +15s, pause holds, resume, done, change the default', async ({
  page,
}) => {
  await freezeTime(page); // the clock is controlled by the test
  await onboard(page);
  await createPlan(page, 'Upper', 'Bench press 40x8 60x6 60x6');
  await goTo(page, 'today');
  await page.getByRole('button', { name: 'Open Upper →' }).click();
  const bar = page.locator('#rest-bar'),
    time = page.locator('#rest-time');
  await page.locator('input[data-done]').first().check(); // warm-up
  await expect(bar).toContainText('Next: Bench press · set 1');
  await expect(time).toHaveText('2:00');
  await page.locator('#rest-plus').click();
  await expect(time).toHaveText('2:15');

  // Pause really holds the time; resume carries on from there.
  await page.getByRole('button', { name: 'Pause rest' }).click();
  await expect(bar).toContainText('PAUSED');
  await page.clock.fastForward(30_000);
  await expect(time).toHaveText('2:15');
  await page.getByRole('button', { name: 'Resume rest' }).click();
  await page.clock.fastForward(10_000);
  await expect(time).toHaveText('2:05');
  await page.clock.fastForward(126_000);
  await expect(bar).toContainText('REST DONE');

  // Change the default to 1:30: it restarts at 1:30 and the next set uses it too.
  await page.locator('input[data-done]').nth(1).check();
  await page.locator('#rest-default').click();
  await page.getByRole('button', { name: '1:30' }).click();
  await expect(time).toHaveText('1:30');
  await page.clock.fastForward(5_000);
  await expect(time).toHaveText('1:25'); // still counting after the change
  await page.locator('#rest-skip').click();
  await expect(bar).toBeHidden();
  await page.locator('input[data-done]').nth(2).check(); // the last set: no rest
  await expect(bar).toBeHidden();
  await page.locator('input[data-done]').nth(2).uncheck();
  await page.locator('input[data-done]').nth(1).uncheck();
  await page.locator('input[data-done]').nth(1).check();
  await expect(time).toHaveText('1:30');
  // Leaving the workout keeps the rest on every screen; tapping it goes back.
  await page.locator('#back-workout').click();
  await expect(bar).toBeVisible();
  await goTo(page, 'plans');
  await expect(bar).toBeVisible();
  await goTo(page, 'settings');
  await expect(time).toHaveText(/1:\d\d/);
  await page.locator('#rest-open').click();
  await expect(page.locator('#finish-workout')).toBeVisible();
  // Checking the last set ends the rest; then the workout can be finished.
  // One at a time: the list of unticked sets shrinks with each tick, so never reuse its positions.
  const open = page.locator('input[data-done]:not(:checked)');
  for (let left = await open.count(); left > 0; left--) {
    await page
      .locator(`input[data-done="${await open.first().getAttribute('data-done')}"]`)
      .check();
    await expect(open).toHaveCount(left - 1);
  }
  await expect(bar).toBeHidden();
  await page.locator('#finish-workout').click();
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
