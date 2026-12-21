import { test, expect } from '@playwright/test';
import { freezeTime, onboard, toast } from './helpers.js';

test('tell Shavit a sentence: confirm card, then it is on Today', async ({ page }) => {
  await freezeTime(page);
  await onboard(page);
  const box = page.getByLabel('Tell Shavit what to add');
  await box.fill('remind me to call mom today at 6pm');
  await box.press('Enter');
  const card = page.locator('.tell-card');
  await expect(card).toContainText('Call mom');
  await expect(card).toContainText('18:00');
  await expect(card).toContainText('TASK');
  await expect(page.getByLabel('First reminder')).toHaveValue('0');
  await page.getByRole('button', { name: 'Add', exact: true }).click();
  await expect(toast(page)).toContainText('Added');
  await expect(page.locator('main')).toContainText('Call mom');
  await page.reload();
  await expect(page.locator('main')).toContainText('Call mom');
});

test('an event with a repeat, and Edit opens the normal editor filled in', async ({ page }) => {
  await freezeTime(page);
  await onboard(page);
  const box = page.getByLabel('Tell Shavit what to add');
  await box.fill('Guitar lesson every Wednesday at 4');
  await box.press('Enter');
  await expect(page.locator('.tell-card')).toContainText('Every Wednesday · 16:00–17:00');
  await page.getByRole('button', { name: 'Edit…' }).click();
  await expect(page.locator('#task-name')).toHaveValue('Guitar lesson');
  await expect(page.locator('#task-time')).toHaveValue('16:00');
  await expect(page.locator('#task-end')).toHaveValue('17:00');
  await expect(page.locator('input[name="days"][value="3"]')).toBeChecked();
  await expect(page.locator('input[name="days"][value="2"]')).not.toBeChecked();
  await expect(page.getByLabel('First reminder')).toHaveValue('45');
});

test('no time: Shavit asks and opens the editor', async ({ page }) => {
  await freezeTime(page);
  await onboard(page);
  const box = page.getByLabel('Tell Shavit what to add');
  await box.fill('buy milk');
  await box.press('Enter');
  await expect(toast(page)).toContainText('Didn’t catch the time');
  await expect(page.locator('#task-name')).toHaveValue('Buy milk');
});

test('"in 10 minutes" goes straight to the card with the right time', async ({ page }) => {
  await freezeTime(page);
  await onboard(page);
  const box = page.getByLabel('Tell Shavit what to add');
  await box.fill('remind me to stretch in 10 minutes');
  await box.press('Enter');
  const card = page.locator('.tell-card');
  await expect(card).toContainText('Stretch');
  await expect(card).not.toContainText('minutes');
  await expect(card).toContainText(/10:1[01]/);
});
