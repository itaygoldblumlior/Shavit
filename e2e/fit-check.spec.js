// Fit check: a daily outfit photo, the week in fits, a shareable image, and backups that carry
// the photos. Uses a made-up photo (a plain coloured picture).
import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { freezeTime, onboard, goTo } from './helpers.js';

const photo = {
  name: 'fit.jpg',
  mimeType: 'image/jpeg',
  // 300×480 orange JPEG, made for this test
  buffer: await readFile(new URL('./fixtures/fit.jpg', import.meta.url)),
};

async function addFit(
  page,
  button = page.locator('.fit-card').getByRole('button', { name: 'Add your fit' }),
) {
  const chooser = page.waitForEvent('filechooser');
  await button.click();
  await (await chooser).setFiles(photo);
  await expect(page.locator('#toast')).toContainText('Fit saved');
}

// Today's fit starts off; turn it on in You.
async function fitOn(page) {
  await goTo(page, 'settings');
  await page.locator('#fit-toggle').click();
  await expect(page.locator('#fit-toggle')).toHaveAttribute('aria-checked', 'true');
  await goTo(page, 'today');
}

test.beforeEach(async ({ page }) => {
  await freezeTime(page); // Sunday 29 Nov 2026
  await onboard(page);
  await fitOn(page);
});

test('Today’s fit starts off and can be turned off again', async ({ page }) => {
  await expect(page.locator('.fit-card')).toBeVisible();
  await goTo(page, 'settings');
  await page.locator('#fit-toggle').click();
  await goTo(page, 'today');
  await expect(page.locator('.fit-card')).toHaveCount(0);
});

test('add today’s fit; it stays after a reload', async ({ page }) => {
  const card = page.locator('.fit-card');
  await expect(card).toContainText('Today’s fit');
  await expect(card).toContainText('What are you wearing? Snap it.');
  await addFit(page);
  await expect(card.locator('.fit-thumb img')).toBeVisible();
  await page.reload();
  await expect(page.locator('.fit-card .fit-thumb img')).toBeVisible();
});

test('the week in fits: 7 days, photo on Sunday, future days locked; download the collage', async ({
  page,
}) => {
  await addFit(page);
  // It's Sunday: the card offers the week that just ended…
  await page.locator('.fit-card').getByRole('button', { name: 'Last week’s fits →' }).click();
  const week = page.locator('dialog.fits-week');
  await expect(week).toContainText('22 Nov – 28 Nov');
  await week.getByRole('button', { name: 'Close' }).click();
  // …and tapping today's photo opens this week.
  await page.locator('[data-fit-view]').click();
  await expect(week).toContainText('1 of 7 fits this week.');
  await expect(week.locator('.fits-day')).toHaveCount(7);
  await expect(week.locator('.fits-tile img')).toHaveCount(1);
  await expect(week.locator('.fits-tile:disabled')).toHaveCount(6); // Mon–Sat are still ahead
  const downloading = page.waitForEvent('download');
  await week.getByRole('button', { name: /Download your week/ }).click();
  const download = await downloading;
  expect(download.suggestedFilename()).toBe('shavit-fits-2026-11-29.png');
  const png = await readFile(await download.path());
  expect(png.subarray(1, 4).toString()).toBe('PNG');
  // Last week: empty days can be filled in after the fact.
  await week.getByRole('button', { name: 'Previous week' }).click();
  await expect(week).toContainText('No fits this week yet.');
  await addFit(page, week.getByRole('button', { name: /Wed .*add a fit/ }));
  await expect(week.locator('.fits-tile img')).toHaveCount(1);
});

test('a backup carries the fit photos to a new browser', async ({ page, browser }) => {
  await addFit(page);
  await goTo(page, 'settings');
  const downloading = page.waitForEvent('download');
  await page.locator('[data-space="backup"]').click();
  await page.getByRole('button', { name: 'Export backup' }).click();
  const path = await (await downloading).path();
  const backup = JSON.parse(await readFile(path, 'utf8'));
  expect(Object.keys(backup.fitPhotos)).toEqual(['2026-11-29']);
  expect(backup.fitPhotos['2026-11-29']).toMatch(/^data:image\/jpeg;base64,/);

  const fresh = await browser.newContext();
  const page2 = await fresh.newPage();
  await freezeTime(page2);
  await onboard(page2, { liftName: 'Lower' });
  await fitOn(page2);
  await expect(page2.locator('.fit-card .fit-thumb')).toHaveCount(0);
  await goTo(page2, 'settings');
  await page2.locator('#import-backup').setInputFiles(path);
  await expect(page2.locator('#editor')).toContainText('1 fit photos');
  await page2.locator('#import-mode').selectOption('replace');
  await page2.locator('#editor-save').click();
  await expect(page2.locator('#editor')).toBeHidden();
  await goTo(page2, 'today');
  await expect(page2.locator('.fit-card .fit-thumb img')).toBeVisible();
  await fresh.close();
});
