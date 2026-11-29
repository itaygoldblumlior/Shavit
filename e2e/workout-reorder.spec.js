// Change the order of exercises during a workout; keep it in the plan or not.
import { test, expect } from '@playwright/test';
import { freezeTime, onboard, createPlan, goTo } from './helpers.js';

const NOTE = 'Bench press 40x8 60x6\nRow 40x10\nCurl 10x12';
const order = (page) => page.locator('section.exercise h3').allInnerTexts();

async function openWorkout(page) {
  await freezeTime(page);
  await onboard(page);
  await createPlan(page, 'Upper', NOTE);
  await goTo(page, 'today');
  await page.getByRole('button', { name: 'Open Upper →' }).click();
  await expect(page.locator('#finish-workout')).toBeDisabled();
}
async function finishAll(page) {
  for (const box of await page.locator('input[data-done]').all()) await box.check();
  if (await page.locator('#rest-skip').isVisible()) await page.locator('#rest-skip').click();
  await page.locator('#finish-workout').click();
}

test('move Curl to the top with the arrows, keep the order in the plan', async ({ page }) => {
  await openWorkout(page);
  await page.locator('#reorder-exercises').click();
  await page.getByRole('button', { name: 'Move Curl up' }).click();
  await page.getByRole('button', { name: 'Move Curl up' }).click();
  await page.locator('#editor-save').click();
  await expect.poll(() => order(page)).toEqual(['Curl', 'Bench press', 'Row']);

  await finishAll(page);
  await expect(page.locator('#editor')).toContainText('Keep this order in Upper?');
  await page.locator('#editor-save').click();
  await goTo(page, 'plans');
  await page.getByRole('button', { name: 'Open Upper plan' }).click();
  await expect
    .poll(() => page.locator('.ex-row strong').allInnerTexts())
    .toEqual(['Curl', 'Bench press', 'Row']);
});

test('drag ≡ to reorder; "No, just today" leaves the plan alone', async ({ page }) => {
  await openWorkout(page);
  await page.locator('#reorder-exercises').click();
  const handle = await page.locator('[data-reorder-drag="0"]').boundingBox();
  const row = await page.locator('.reorder-item').first().boundingBox();
  const x = handle.x + handle.width / 2,
    y = handle.y + handle.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y + row.height * 2, { steps: 8 });
  await page.mouse.up();
  await expect
    .poll(() => page.locator('.reorder-item .grow').allInnerTexts())
    .toEqual([
      expect.stringContaining('Row'),
      expect.stringContaining('Curl'),
      expect.stringContaining('Bench press'),
    ]);
  await page.locator('#editor-save').click();
  await expect.poll(() => order(page)).toEqual(['Row', 'Curl', 'Bench press']);
  await finishAll(page);
  await page.locator('#order-keep-no').click();
  await expect(page.locator('#editor')).toBeHidden();
  await goTo(page, 'plans');
  await page.getByRole('button', { name: 'Open Upper plan' }).click();
  await expect
    .poll(() => page.locator('.ex-row strong').allInnerTexts())
    .toEqual(['Bench press', 'Row', 'Curl']);
});
