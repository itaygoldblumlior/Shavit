import { test, expect } from '@playwright/test';
test.use({ viewport: { width: 390, height: 844 } });
test('a workout next to an event keeps its name visible', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-11-30T16:40:00') });
  await page.goto('/');
  await page.getByRole('button', { name: /Build my day/ }).click();
  await page.locator('[data-add-activity="1"]').click();
  await page.locator('[data-day-activities="1"] [data-name]').last().fill('Legs');
  await page.getByRole('button', { name: 'Let’s go' }).click();
  await page.locator('#shavit-tutorial').getByRole('button', { name: 'Skip tour' }).click();
  const box = page.getByLabel('Tell Shavit what to add');
  await box.fill('team dinner today from 6 to 8pm');
  await box.press('Enter');
  await page.locator('#editor-save').click();
  await expect(page.locator('.slot-event', { hasText: 'Team dinner' })).toBeVisible();
  const name = page.locator('.slot-workout strong', { hasText: 'Legs' });
  await expect
    .poll(() => name.evaluate((el) => el.getBoundingClientRect().height))
    .toBeGreaterThan(14);
});
