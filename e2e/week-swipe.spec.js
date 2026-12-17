import { test, expect } from '@playwright/test';
import { freezeTime, onboard, SUNDAY, NEXT_SUNDAY } from './helpers.js';

async function swipe(page, dx, dy = 0) {
  const box = await page.locator('.planner-bar + .week').boundingBox();
  const x = box.x + box.width / 2,
    y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + dx / 2, y + dy / 2);
  await page.mouse.move(x + dx, y + dy);
  await page.mouse.up();
}

test('swipe the week row to change week', async ({ page }) => {
  await freezeTime(page);
  await onboard(page);
  const selected = page.locator('.week .day.selected');
  await expect(selected).toHaveAttribute('data-day', SUNDAY);
  await swipe(page, -160);
  await expect(selected).toHaveAttribute('data-day', NEXT_SUNDAY);
  await expect(page.locator('.planner-bar + .week')).toHaveClass(/slide-next/);
  await swipe(page, 160);
  await expect(selected).toHaveAttribute('data-day', SUNDAY);
  // A short or mostly vertical drag doesn't change the week.
  const firstDay = page.locator('.week .day').first();
  await swipe(page, -20);
  await swipe(page, -60, 120);
  await expect(firstDay).toHaveAttribute('data-day', SUNDAY);
  // Tapping a day still picks it.
  await page.locator(`.week .day[data-day="2026-12-01"]`).click();
  await expect(selected).toHaveAttribute('data-day', '2026-12-01');
});
