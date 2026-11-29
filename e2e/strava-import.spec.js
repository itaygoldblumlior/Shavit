// "From a Strava screenshot": the phone reads the text, Shavit fills the form, you check and save.
// The phone's text recognition is replaced here by fixed lines (window.__shavitTestOcr).
import { test, expect } from '@playwright/test';
import { freezeTime, goTo } from './helpers.js';

const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
  'base64',
);
const screenshot = { name: 'strava.png', mimeType: 'image/png', buffer: PNG };

async function setup(page, lines) {
  await page.addInitScript((l) => {
    window.__shavitTestOcr = async () => l;
  }, lines);
  await freezeTime(page); // Sunday 29 Nov 2026
  await page.goto('/');
  await page.getByRole('button', { name: /Build my day/ }).click();
  await page.locator('[data-add-activity="0"]').click();
  await page.getByLabel('Sunday activity type').selectOption('run');
  await page.getByRole('button', { name: 'Let’s go' }).click();
  await page.locator('#shavit-tutorial').getByRole('button', { name: 'Skip tour' }).click();
}

test('an older Strava run fills the form; saving adds it as an extra run', async ({ page }) => {
  await setup(page, [
    'Runner',
    '26 October 2026 at 18:57 · City',
    'Distance',
    'Avg Pace',
    '3.00 km',
    '4:46 /km',
    'Moving Time',
    'Elevation Gain',
    '14:18',
    '30 m',
  ]);
  await goTo(page, 'plans');
  await page.getByRole('tab', { name: 'Progress' }).click();
  await page.locator('#log-run').click();
  await page.locator('#strava-file').setInputFiles(screenshot);
  await expect(page.locator('#strava-note')).toContainText('Check it, then save.');
  await expect(page.locator('#log-date')).toHaveValue('2026-10-26');
  await expect(page.locator('#log-km')).toHaveValue('3');
  await expect(page.locator('#log-time')).toHaveValue('14:18');
  await page.locator('#editor-save').click();
  await expect(page.locator('.list-row', { hasText: '3 km · 14:18' })).toContainText(
    '26 Oct · 4:46 /km · extra',
  );
});

test('on today’s planned run, "Today at" fills that run', async ({ page }) => {
  await setup(page, [
    'Today at 15:43 · City',
    'Distance',
    'Avg Pace',
    '5.00 km',
    '4:49 /km',
    'Moving Time',
    'Elevation Gain',
    '24:08',
    '75 m',
  ]);
  await goTo(page, 'today');
  await page.getByRole('button', { name: /Open Run/ }).click();
  await page.locator('#run-from-strava').click();
  await page.locator('#strava-file').setInputFiles(screenshot);
  await expect(page.locator('#log-date')).toHaveValue('2026-11-29');
  await page.locator('#editor-save').click();
  await expect(page.locator('#run-km')).toHaveValue('5');
  await expect(page.locator('main')).toContainText('Run saved ✓');
  await expect(page.locator('main')).not.toContainText('EXTRA RUN');
});

test('a photo that isn’t a Strava run shows a clear message', async ({ page }) => {
  await setup(page, ['A cat', 'on a sofa']);
  await goTo(page, 'plans');
  await page.getByRole('tab', { name: 'Progress' }).click();
  await page.locator('#log-run').click();
  await page.locator('#strava-file').setInputFiles(screenshot);
  await expect(page.locator('#editor-error')).toContainText('Couldn’t read the distance');
  await expect(page.locator('#log-km')).toHaveValue('');
});

test('without the iPhone app, there is no screenshot button', async ({ page }) => {
  await freezeTime(page);
  await page.goto('/');
  await page.getByRole('button', { name: /Build my day/ }).click();
  await page.getByRole('button', { name: 'Let’s go' }).click();
  await page.locator('#shavit-tutorial').getByRole('button', { name: 'Skip tour' }).click();
  await goTo(page, 'plans');
  await page.getByRole('tab', { name: 'Progress' }).click();
  await page.locator('#log-run').click();
  await expect(page.locator('#strava-pick')).toHaveCount(0);
});
