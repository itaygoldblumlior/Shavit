// Nothing should stick out sideways, even on the narrowest iPhone width.
import { test, expect } from '@playwright/test';
import { freezeTime, onboard, goTo, MONDAY } from './helpers.js';

test.use({ viewport: { width: 320, height: 700 } });
test.beforeEach(async ({ page }) => freezeTime(page));

const noSideways = async (page) =>
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
  ).toBeLessThanOrEqual(0);

test('Today, another day, a workout and the schedule fit a 320 px screen', async ({ page }) => {
  await onboard(page, { liftName: 'Heavy legs and posterior chain day' });
  await noSideways(page);
  await page.locator(`[data-day="${MONDAY}"]`).click();
  await expect(page.getByRole('button', { name: 'Back to today' })).toBeVisible();
  await noSideways(page);
  await page.getByRole('button', { name: 'Back to today' }).click();
  await page.getByRole('button', { name: /Open Heavy legs/ }).click();
  await expect(page.getByText('No exercises yet.')).toBeVisible();
  await noSideways(page);
  await goTo(page, 'settings');
  await page.locator('#edit-schedule').click();
  const row = page.locator('[data-day-activities="0"] [data-row]').first();
  const remove = await row.locator('[data-remove-activity]').boundingBox();
  const time = await row.locator('[data-time]').boundingBox();
  const sheet = await page.locator('#editor').boundingBox();
  expect(remove.x + remove.width).toBeLessThanOrEqual(sheet.x + sheet.width);
  expect(time.x + time.width).toBeLessThanOrEqual(sheet.x + sheet.width);
});
