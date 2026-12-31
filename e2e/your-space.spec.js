// Your space: a short settings list; each row opens its own screen.
import { test, expect } from '@playwright/test';
import { freezeTime, onboard, goTo } from './helpers.js';

test('a short list with status on the right; backup remembers the last export', async ({
  page,
}) => {
  await freezeTime(page);
  await onboard(page); // "Upper" on Sundays
  await goTo(page, 'settings');
  const main = page.locator('main');
  await expect(page.locator('.space-row')).toHaveCount(5); // schedule, Today’s fit, Ask how my day was, backup, help (browser)
  await expect(page.getByRole('button', { name: /Weekly schedule/ })).toContainText('Sun');
  await expect(main).not.toContainText('Meet Shavit');

  const backup = page.getByRole('button', { name: /Backup/ });
  await expect(backup).toContainText('Never exported');
  await backup.click();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export backup' }).click();
  await download;
  await page.locator('#back-space').click();
  await expect(page.getByRole('button', { name: /Backup/ })).toContainText('Exported today');

  // Tapping the tab again returns from a sub-screen to the list.
  await page.getByRole('button', { name: /Help & tour/ }).click();
  await expect(main).toContainText('What’s new');
  await goTo(page, 'settings');
  await expect(page.locator('.space-row')).toHaveCount(5);

  // The schedule row opens the weekly schedule editor.
  await page.getByRole('button', { name: /Weekly schedule/ }).click();
  await expect(page.locator('#editor')).toContainText('Your weekly schedule');
});
