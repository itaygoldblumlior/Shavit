import { test, expect } from '@playwright/test';
import { freezeTime, onboard, toast } from './helpers.js';

async function tell(page, text) {
  const box = page.getByLabel('Tell Shavit what to add');
  await box.fill(text);
  await box.press('Enter');
}

test('move an event by typing, then undo', async ({ page }) => {
  await freezeTime(page);
  await onboard(page);
  await tell(page, 'dentist on tuesday at 3');
  await page.getByRole('button', { name: 'Add', exact: true }).click();
  await expect(page.locator('#editor')).not.toBeVisible(); // wait for the "Shavit got it" sheet to close
  await tell(page, 'move the dentist to wednesday at 10');
  const card = page.locator('.tell-card');
  await expect(card).toContainText('MOVE · EVENT');
  await expect(card).toContainText('Tue 1 Dec · 15:00');
  await expect(card).toContainText('Wed 2 Dec · 10:00');
  await expect(page.locator('.tell-repeat')).toHaveCount(0);
  await page.getByRole('button', { name: 'Move', exact: true }).click();
  await expect(toast(page)).toContainText('Moved');
  await expect(page.locator('.week .day.selected')).toHaveAttribute('data-day', '2026-12-02');
  await expect(page.locator('main')).toContainText('Dentist');
  await page.locator('.week .day[data-day="2026-12-01"]').click();
  await expect(page.locator('main')).not.toContainText('Dentist');
  // Undo puts it back.
  await tell(page, 'move dentist to thursday');
  await page.getByRole('button', { name: 'Move', exact: true }).click();
  await toast(page).getByRole('button', { name: 'Undo' }).click();
  await expect(toast(page)).toBeHidden();
  await page.locator('.week .day[data-day="2026-12-02"]').click();
  await expect(page.locator('main')).toContainText('Dentist');
});

test('move this week’s workout just once', async ({ page }) => {
  await freezeTime(page);
  await onboard(page);
  await tell(page, 'move upper to tuesday at 6pm');
  await expect(page.locator('.tell-card')).toContainText('MOVE · WORKOUT');
  await expect(page.locator('.tell-card')).toContainText('Tue 1 Dec · 18:00');
  await expect(page.getByLabel('Just this once')).toBeChecked();
  await page.getByRole('button', { name: 'Move', exact: true }).click();
  await expect(page.locator('.week .day.selected')).toHaveAttribute('data-day', '2026-12-01');
  await expect(page.locator('main')).toContainText('Upper');
  // Next Sunday still has it: only this week moved.
  await page.locator('#next-week').click();
  await page.locator('.week .day[data-day="2026-12-06"]').click();
  await expect(page.locator('main')).toContainText('Upper');
});

test('move a weekly workout every week', async ({ page }) => {
  await freezeTime(page);
  await onboard(page);
  await tell(page, 'move upper to monday');
  await page.getByLabel(/Every week from then/).check();
  await page.getByRole('button', { name: 'Move', exact: true }).click();
  await expect(page.locator('.week .day.selected')).toHaveAttribute('data-day', '2026-11-30');
  await expect(page.locator('main')).toContainText('Upper');
  await page.locator('#next-week').click();
  await page.locator('.week .day[data-day="2026-12-06"]').click();
  await expect(page.locator('main')).not.toContainText('Upper');
  await page.locator('.week .day[data-day="2026-12-07"]').click();
  await expect(page.locator('main')).toContainText('Upper');
});

test('nothing by that name: Shavit says so and changes nothing', async ({ page }) => {
  await freezeTime(page);
  await onboard(page);
  await tell(page, 'move piano to friday');
  await expect(toast(page)).toContainText('Nothing called “piano” coming up');
  await expect(page.locator('.tell-card')).toHaveCount(0);
});
