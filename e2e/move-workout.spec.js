// Hold a workout on Today's timeline, then drag it: to a new time, or onto another day.
import { test, expect } from '@playwright/test';
import { freezeTime, onboard, toast } from './helpers.js';

test.beforeEach(async ({ page }) => {
  await freezeTime(page); // Sunday 29 Nov 2026
  await onboard(page); // "Upper" on Sundays
});

const HOUR = 56;
const dragFrom = async (page, locator, to) => {
  await page.clock.runFor(3000);
  await locator.scrollIntoViewIfNeeded();
  const box = await locator.boundingBox();
  const x = box.x + box.width / 2,
    y = box.y + 12;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.clock.runFor(700); // hold: it lifts
  await expect(page.locator('.slot.lifted')).toHaveCount(1);
  const end = typeof to === 'number' ? { x, y: y + to } : to;
  for (let i = 1; i <= 8; i++)
    await page.mouse.move(x + ((end.x - x) * i) / 8, y + ((end.y - y) * i) / 8);
  await page.mouse.up();
};

test('drag an hour later → just today; other Sundays keep their time; undo', async ({ page }) => {
  const upper = page.getByRole('button', { name: 'Open Upper →' });
  const before = await upper.locator('small').textContent();
  await dragFrom(page, upper, HOUR);
  await expect(page.getByRole('heading', { name: /^Upper at \d\d:\d\d\?$/ })).toBeVisible();
  const time = (await page.locator('#editor-title').textContent()).match(/\d\d:\d\d/)[0];
  await page.locator('#editor-save').click(); // "Just 29 Nov"
  await expect(toast(page)).toContainText(`Upper at ${time} on 29 Nov`);
  await expect(upper.locator('small')).toContainText(time);
  expect(before.startsWith(time)).toBe(false);
  await page.locator('#next-week').click();
  await page.locator('[data-day="2026-12-06"]').click();
  await expect(page.getByRole('button', { name: 'Open Upper →' }).locator('small')).toHaveText(
    before,
  );
  await page.getByRole('button', { name: 'Back to today' }).click();
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(upper.locator('small')).toHaveText(before);
});

test('drag onto Wednesday → every Wednesday from now on', async ({ page }) => {
  const upper = page.getByRole('button', { name: 'Open Upper →' });
  const wed = await page.locator('[data-day="2026-12-02"]').boundingBox();
  await dragFrom(page, upper, { x: wed.x + wed.width / 2, y: wed.y + wed.height / 2 });
  await expect(page.getByRole('heading', { name: 'Move Upper to Wednesday?' })).toBeVisible();
  await page.getByRole('button', { name: 'Every Wednesday from now on' }).click();
  await expect(toast(page)).toContainText('Upper moved to every Wednesday');
  await expect(upper).toHaveCount(0);
  await page.locator('[data-day="2026-12-02"]').click();
  await expect(page.getByRole('button', { name: 'Open Upper →' })).toBeVisible();
  await page.locator('#next-week').click();
  await page.locator('[data-day="2026-12-09"]').click();
  await expect(page.getByRole('button', { name: 'Open Upper →' })).toBeVisible();
});

test('closing the question puts it back; hold without dragging still offers Remove', async ({
  page,
}) => {
  const upper = page.getByRole('button', { name: 'Open Upper →' });
  const before = await upper.locator('small').textContent();
  await dragFrom(page, upper, HOUR * 2);
  await page.locator('#close-editor').click();
  await expect(upper.locator('small')).toHaveText(before);
  await expect(page.locator('.slot.lifted')).toHaveCount(0);
  await dragFrom(page, upper, 0);
  await expect(page.getByRole('heading', { name: 'Remove Upper?' })).toBeVisible();
});
