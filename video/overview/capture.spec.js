// Captures real app states (demo data only) for the overview video into video/overview/cap/.
// Copy into e2e/ to run (it uses the e2e config and server), then remove the copy. See VIDEO-GUIDE.md.
import { test, expect } from '@playwright/test';
import { goTo } from './helpers.js';
const OUT = new URL('../video/overview/cap', import.meta.url).pathname;
test.use({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3 });
const shot = (page, name) =>
  page.screenshot({ path: `${OUT}/${name}.jpg`, type: 'jpeg', quality: 92 });
const settle = (page, ms = 600) => page.clock.runFor(ms);

test('gym week: today, drag, workout, how-to', async ({ page }) => {
  test.setTimeout(180000);
  await page.clock.install({ time: new Date('2026-12-07T19:00:00') }); // Monday evening
  await page.goto('/');
  await page.getByRole('button', { name: /Build my day/ }).click();
  await page.getByRole('button', { name: /4 days a week/ }).click();
  await page.getByRole('button', { name: 'Let’s go' }).click();
  await page.locator('#shavit-tutorial').getByRole('button', { name: 'Skip tour' }).click();
  // Finish Monday's Upper A so Tuesday shows a ✓ and the fire.
  await page.getByRole('button', { name: /Open Upper A/ }).click();
  for (const box of await page.locator('input[data-done]').all()) await box.check();
  await page.locator('#finish-workout').click();
  await settle(page, 3000);
  // Tuesday afternoon.
  await page.clock.setSystemTime(new Date('2026-12-08T14:00:00'));
  await page.reload();
  await settle(page, 3000);
  await shot(page, 'today');
  const lower = page.getByRole('button', { name: 'Open Lower A →' });
  await lower.scrollIntoViewIfNeeded();
  await settle(page, 1500);
  await shot(page, 'today2');
  const b = await lower.boundingBox();
  const x = b.x + b.width * 0.55,
    y = b.y + 16;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await settle(page, 700);
  await shot(page, 'drag-00');
  for (let i = 1; i <= 16; i++) {
    await page.mouse.move(x, y + (56 * i) / 16);
    await shot(page, `drag-${String(i).padStart(2, '0')}`);
  }
  await page.mouse.up();
  await page.locator('#editor-save').click(); // Just 8 Dec
  await settle(page, 9000);
  await expect(page.locator('#toast')).toBeHidden();
  await shot(page, 'today-after');
  // The workout, with demo weights.
  await page.getByRole('button', { name: 'Open Lower A →' }).click();
  await settle(page);
  const kg = [40, 60, 60, 60];
  for (let j = 0; j < 4; j++) await page.locator(`[data-set="0,${j},kg"]`).fill(String(kg[j]));
  await page.locator('[data-set="0,0,kg"]').blur();
  await settle(page, 9000);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page
    .locator('.exercise')
    .first()
    .scrollIntoViewIfNeeded()
    .catch(() => {});
  await page.evaluate(() =>
    document
      .querySelector('[data-howto]')
      .closest('section,article,div')
      .scrollIntoView({ block: 'start' }),
  );
  await page.evaluate(() => window.scrollBy(0, -110));
  await settle(page);
  await shot(page, 'work-0');
  for (let j = 0; j < 4; j++) {
    const y = await page.evaluate(() => window.scrollY);
    await page.locator(`[data-done="0,${j}"]`).check();
    await page.evaluate((y) => window.scrollTo(0, y), y);
    await settle(page, 450);
    await shot(page, `work-${j + 1}`);
  }
  await page.locator('[data-howto]').first().click();
  await expect(page.locator('dialog#howto img').first()).toBeVisible();
  await page.waitForTimeout(800);
  await settle(page);
  await shot(page, 'howto');
});

test('hybrid: picker, free days, run guide', async ({ page }) => {
  test.setTimeout(120000);
  await page.clock.install({ time: new Date('2026-12-07T10:00:00') });
  await page.goto('/');
  await page.getByRole('button', { name: /Build my day/ }).click();
  await settle(page);
  await page.locator('.starter-choices').nth(1).scrollIntoViewIfNeeded();
  await page.evaluate(() => {
    const s = document.querySelector('.starter');
    s.scrollIntoView({ block: 'start' });
  });
  await settle(page);
  await shot(page, 'pick-0');
  await page.getByRole('button', { name: /3 lifts \+ 2 runs/ }).click();
  await settle(page);
  await page.evaluate(() =>
    document
      .querySelector('.starter-choices.hybrid, .starter-choices:nth-of-type(2)')
      ?.scrollIntoView({ block: 'start' }),
  );
  await page.evaluate(() =>
    document.querySelector('#starter-fit').scrollIntoView({ block: 'center' }),
  );
  await settle(page);
  await shot(page, 'pick-1');
  const days = page.getByRole('group', { name: 'Days you can train' });
  let n = 2;
  for (const d of ['Tuesday', 'Sunday', 'Thursday']) {
    await days.getByRole('button', { name: d }).click();
    await settle(page, 300);
    await shot(page, `pick-${n++}`);
  }
  await page.getByRole('button', { name: 'Morning' }).click();
  await settle(page, 300);
  await shot(page, `pick-${n++}`);
  await page.locator('[data-day-activities="1"]').scrollIntoViewIfNeeded();
  await settle(page, 300);
  await shot(page, 'week');
  await page.getByRole('button', { name: 'Let’s go' }).click();
  await page.locator('#shavit-tutorial').getByRole('button', { name: 'Skip tour' }).click();
  for (const d of [
    '2026-12-07',
    '2026-12-08',
    '2026-12-09',
    '2026-12-10',
    '2026-12-11',
    '2026-12-12',
    '2026-12-13',
  ]) {
    const run = page.getByRole('button', { name: 'Open Easy run →' });
    if (await run.count()) {
      await run.click();
      await settle(page);
      await shot(page, 'run');
      break;
    }
    await page.locator(`[data-day="${d}"]`).click();
  }
  await goTo(page, 'plans');
  await settle(page);
  await shot(page, 'workouts');
});
