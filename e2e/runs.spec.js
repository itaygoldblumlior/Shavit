// Run results: distance + time on a planned run, extra runs, goals.
import { test, expect } from '@playwright/test';
import { freezeTime, goTo, toast } from './helpers.js';

// First visit with a run planned on Sundays.
async function onboardRunner(page) {
  await page.goto('/');
  await page.getByRole('button', { name: /Build my day/ }).click();
  await page.locator('[data-add-activity="0"]').click();
  await page.getByLabel('Sunday activity type').selectOption('run'); // runs are simply called "Run"
  await page.getByRole('button', { name: 'Let’s go' }).click();
  await page.locator('#shavit-tutorial').getByRole('button', { name: 'Skip tour' }).click();
}

test.beforeEach(async ({ page }) => {
  await freezeTime(page); // Sunday 29 Nov 2026, 10:00
  await onboardRunner(page);
});

test('a planned run needs distance and time, then shows its pace', async ({ page }) => {
  await goTo(page, 'today');
  await page.getByRole('button', { name: /Open Run/ }).click();
  const save = page.locator('#finish-run');
  await expect(save).toBeDisabled();
  await page.locator('#run-km').fill('3');
  await page.locator('#run-minutes').fill('13');
  await page.locator('#run-seconds').fill('08');
  await expect(page.locator('#run-summary')).toContainText('4:22 /km');
  await expect(save).toBeEnabled();
  await save.click();
  await expect(toast(page)).toContainText('Run saved');
  // It counts for the plan: the week card says done.
  await goTo(page, 'plans');
  await expect(page.locator('.week-card')).toContainText('1 OF 1 DONE');
});

test('log an extra run, see it with its pace, reach a goal, remove it with undo', async ({
  page,
}) => {
  await goTo(page, 'plans');
  await page.getByRole('tab', { name: 'Progress' }).click();
  await expect(page.locator('main')).toContainText('No runs logged yet.');
  await page.locator('#log-run').click();
  await page.locator('#log-date').fill('2026-11-28');
  await page.locator('#log-km').fill('5');
  await page.locator('#log-time').fill('24:08');
  await page.locator('#editor-save').click();
  await expect(toast(page)).toContainText('Extra run saved.');
  const row = page.locator('.list-row', { hasText: '5 km · 24:08' });
  await expect(row).toContainText('4:49 /km');
  await expect(row).toContainText('extra');
  // An extra run doesn't touch the plan.
  await page.getByRole('tab', { name: 'Plans' }).click();
  await expect(page.locator('.week-card')).toContainText('0 OF 1 DONE');
  await page.getByRole('tab', { name: 'Progress' }).click();

  await page.locator('#add-run-goal').click();
  await page.locator('#goal-km').fill('5');
  await page.locator('#goal-time').fill('25:00');
  await page.locator('#editor-save').click();
  await expect(page.locator('.running-goals')).toContainText('Reached');

  await row.click();
  await expect(page.locator('main')).toContainText('EXTRA RUN');
  await expect(page.locator('#run-km')).toBeDisabled();
  await page.locator('#reopen-workout').click();
  await page.locator('#run-seconds').fill('30');
  await page.locator('#finish-run').click();
  await goTo(page, 'plans');
  await page.getByRole('tab', { name: 'Progress' }).click();
  await page.locator('.list-row', { hasText: '5 km · 24:30' }).click();
  await page.locator('#remove-extra-run').click();
  await expect(page.locator('main')).toContainText('No runs logged yet.');
  await toast(page).getByRole('button', { name: 'Undo' }).click();
  await expect(page.locator('.list-row', { hasText: '5 km · 24:30' })).toBeVisible();
});

test('future runs can’t be logged', async ({ page }) => {
  await goTo(page, 'plans');
  await page.getByRole('tab', { name: 'Progress' }).click();
  await page.locator('#log-run').click();
  await page.locator('#log-date').fill('2026-12-01');
  await page.locator('#log-km').fill('5');
  await page.locator('#log-time').fill('24:08');
  await page.locator('#editor-save').click();
  await expect(page.locator('#editor')).toBeVisible();
  await expect(page.locator('main')).toContainText('No runs logged yet.');
});
