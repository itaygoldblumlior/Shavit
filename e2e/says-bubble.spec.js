// Shavit's speech bubble must sit on top of the planner bar and week strip, also while
// the screen's entrance animation is on (on iPhone it slid under them).
import { test, expect } from '@playwright/test';
import { freezeTime, onboard } from './helpers.js';

test.use({ reducedMotion: 'no-preference', viewport: { width: 390, height: 844 } });

test('the speech bubble is drawn above the planner bar', async ({ page }) => {
  await freezeTime(page);
  await onboard(page);
  // Switching tabs plays the screen's entrance animation, which is when it went wrong.
  await page.locator('nav [data-view="plans"]').click();
  await page.locator('nav [data-view="today"]').click();
  await page.waitForTimeout(600);
  await page.locator('#face-says').click();
  const bubble = page.locator('#says-bubble');
  await expect(bubble).toBeVisible();
  await page.waitForTimeout(600); // let the entrance and pop animations finish
  const onTop = await bubble.evaluate((b) => {
    const r = b.getBoundingClientRect();
    return [
      [r.left + 20, r.top + 20],
      [r.left + r.width / 2, r.top + r.height / 2],
      [r.right - 20, r.bottom - 20],
    ].every(([x, y]) => b.contains(document.elementFromPoint(x, y)));
  });
  expect(onTop).toBe(true);
});
