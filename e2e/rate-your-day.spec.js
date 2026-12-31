// Rate your day: the evening question, Month → Days, and the year.
import { test, expect } from '@playwright/test';
import { freezeTime, onboard, goTo } from './helpers.js';

test('from 20:00 Shavit asks once; the rating shows in Month → Days and the year', async ({
  page,
}) => {
  await freezeTime(page); // Sunday 29 Nov, 10:00
  await onboard(page);
  await expect(page.locator('dialog.rate-sheet')).toHaveCount(0); // not in the morning

  await page.clock.setFixedTime(new Date('2026-11-29T21:30:00'));
  await page.reload();
  const sheet = page.locator('dialog.rate-sheet');
  await expect(sheet.getByRole('heading', { name: 'How was today?' })).toBeVisible();
  await expect(sheet.getByRole('button', { name: 'Pick a face' })).toBeDisabled();
  await sheet.getByRole('radio', { name: 'Solid' }).click();
  await sheet.getByLabel(/One line about today/).fill('Legs felt strong.');
  await sheet.getByRole('button', { name: 'Save Solid' }).click();
  await expect(page.locator('#toast')).toContainText('Today saved as solid.');

  // Once rated, it doesn't ask again.
  await page.reload();
  await expect(page.locator('dialog.rate-sheet')).toHaveCount(0);

  await goTo(page, 'month');
  await page.getByRole('tab', { name: 'Days' }).click();
  await expect(page.getByRole('button', { name: /Sunday 29 Nov.*Solid/ })).toHaveClass(/rated r4/);
  // A past day can be rated from here; it keeps its line.
  await page.getByRole('button', { name: /Saturday 28 Nov, not rated/ }).click();
  await page.locator('dialog.rate-sheet').getByRole('radio', { name: 'Great day' }).click();
  await page.locator('dialog.rate-sheet').getByRole('button', { name: 'Save Great' }).click();
  await expect(page.getByRole('button', { name: /Saturday 28 Nov.*Great day/ })).toBeVisible();

  await page.getByRole('button', { name: /Your year/ }).click();
  await expect(page.locator('.year-grid')).toHaveAttribute('aria-label', /2 solid or great days/);
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Share my year' }).click();
  expect((await download).suggestedFilename()).toBe('shavit-year-2026.png');
});

test('"Not now" puts it off until tomorrow, and it can be turned off in You', async ({ page }) => {
  await freezeTime(page, '2026-11-29T21:00:00');
  await onboard(page);
  await page.reload();
  await page.locator('dialog.rate-sheet').getByRole('button', { name: 'Not now' }).click();
  await page.reload();
  await expect(page.locator('dialog.rate-sheet')).toHaveCount(0);

  await goTo(page, 'settings');
  await page.getByRole('switch', { name: /Ask how my day was/ }).click();
  await expect(page.getByRole('switch', { name: /Ask how my day was/ })).toHaveAttribute(
    'aria-checked',
    'false',
  );
  await page.clock.setFixedTime(new Date('2026-11-30T21:00:00'));
  await page.reload();
  await expect(page.locator('dialog.rate-sheet')).toHaveCount(0);
});
