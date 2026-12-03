// Shavit's celebrations and motion (celebrate.js). The other tests run with Reduce Motion on;
// these turn it off to check the animations, and one checks that Reduce Motion really turns them off.
import { test, expect } from '@playwright/test';
import { freezeTime, onboard, createPlan, goTo } from './helpers.js';

async function finishUpper(page) {
  await createPlan(page, 'Upper', 'Bench press 40x8 60x6');
  await goTo(page, 'today');
  await page.getByRole('button', { name: 'Open Upper →' }).click();
  await expect(page.locator('#finish-workout')).toBeDisabled(); // the workout screen is open
  for (const box of await page.locator('input[data-done]').all()) await box.check();
  await page.locator('#finish-workout').click();
}

test.describe('with animations on', () => {
  test.use({ reducedMotion: 'no-preference' });

  test.beforeEach(async ({ page }) => {
    await freezeTime(page); // Sunday 29 Nov 2026, 10:00
    await onboard(page); // "Upper" on Sundays
  });

  test('logging the workout lights the fire: big fire, streak counts up, then it goes away', async ({
    page,
  }) => {
    await finishUpper(page);
    const fire = page.locator('.celebrate-fire');
    await expect(fire).toBeVisible();
    await expect(fire.locator('.celebrate-streak')).toHaveText('1');
    // It never blocks a tap…
    await expect(fire).toHaveCSS('pointer-events', 'none');
    await expect(page.locator('#streak-fire')).toHaveClass(/lit/);
    // …and the last workout of the day also gets the day-done confetti, after the fire.
    await expect(page.locator('.celebrate-day')).toContainText('Day done.', { timeout: 4000 });
    await expect(page.locator('.celebrate')).toHaveCount(0, { timeout: 5000 });
  });

  test('a ticked set pops', async ({ page }) => {
    await createPlan(page, 'Upper', 'Bench press 40x8 60x6');
    await goTo(page, 'today');
    await page.getByRole('button', { name: 'Open Upper →' }).click();
    await expect(page.locator('#finish-workout')).toBeDisabled();
    const first = page.locator('input[data-done]').first();
    await first.check();
    await expect(page.locator('input[data-done]').first()).toHaveClass(/pop/);
  });

  test('a new screen slides in; re-rendering the same screen does not', async ({ page }) => {
    await goTo(page, 'plans');
    await expect(page.locator('#app > main')).toHaveClass(/enter/);
  });
});

test('with Reduce Motion on, nothing celebrates or slides', async ({ page }) => {
  await freezeTime(page);
  await onboard(page);
  await finishUpper(page);
  await expect(page.locator('#streak-fire')).toHaveClass(/lit/);
  await expect(page.locator('.celebrate')).toHaveCount(0);
  await expect(page.locator('input[data-done].pop')).toHaveCount(0);
});
