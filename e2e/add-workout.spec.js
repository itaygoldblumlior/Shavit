// ＋ → Workout: a second lift or a run on a day, just this day by default.
import { test, expect } from '@playwright/test';
import { freezeTime, onboard, createPlan, goTo, toast } from './helpers.js';

test.beforeEach(async ({ page }) => {
  await freezeTime(page); // Sunday 29 Nov 2026
  await onboard(page); // "Upper" on Sundays
  await createPlan(page, 'Upper', 'Bench press 40x8 60x6');
  await createPlan(page, 'Legs', 'Squat 60x5 100x5');
  await goTo(page, 'today');
});

test('add a second lift today at a time; it is not repeated next week', async ({ page }) => {
  await page.getByRole('button', { name: 'Add a task or event' }).click();
  await page.locator('#add-kind-workout').click();
  await page.locator('#new-workout-plan').selectOption('Legs');
  await page.locator('#new-workout-time').fill('19:00');
  await page.locator('#editor-save').click();
  await expect(toast(page)).toContainText('Legs added to');
  await expect(page.getByRole('button', { name: 'Open Legs →' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Open Upper →' })).toBeVisible();
  // The block sits at 19:00.
  await expect(page.locator('.slot-workout', { hasText: 'Legs' })).toContainText('19:00');
  // Next Sunday: only the weekly Upper.
  await page.locator('#next-week').click();
  await page.locator('[data-day="2026-12-06"]').click();
  await expect(page.getByRole('button', { name: 'Open Upper →' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Open Legs →' })).toHaveCount(0);
});

test('add a run with "Repeat every Sunday", or a new plan by name', async ({ page }) => {
  await page.getByRole('button', { name: 'Add a task or event' }).click();
  await page.locator('#add-kind-workout').click();
  await page.locator('#new-workout-type').selectOption('run');
  await expect(page.locator('#new-workout-name-field')).toBeHidden();
  await expect(page.locator('#new-workout-time')).toHaveValue('07:00');
  await page.getByLabel(/Repeat every Sunday/).check();
  await page.locator('#editor-save').click();
  await page.locator('#next-week').click();
  await page.locator('[data-day="2026-12-06"]').click();
  await expect(page.getByRole('button', { name: /Open Run/ })).toBeVisible();

  await page.getByRole('button', { name: 'Add a task or event' }).click();
  await page.locator('#add-kind-workout').click();
  await page.locator('#new-workout-plan').selectOption('');
  await page.locator('#new-workout-name').fill('Arms');
  await page.locator('#editor-save').click();
  await expect(page.getByRole('button', { name: 'Open Arms →' })).toBeVisible();
});

test('add cardio: pick StairMaster, log the minutes, see it in history', async ({ page }) => {
  await page.getByRole('button', { name: 'Add a task or event' }).click();
  await page.locator('#add-kind-workout').click();
  await expect(page.locator('#cardio-field')).toBeHidden();
  await page.locator('#new-workout-type').selectOption('cardio');
  await expect(page.locator('#new-workout-name-field')).toBeHidden();
  await expect(page.locator('#new-workout-machine')).toHaveValue('Treadmill');
  await page.locator('#new-workout-machine').selectOption('StairMaster');
  await expect(page.locator('#new-workout-duration')).toHaveValue('30');
  await page.locator('#new-workout-time').fill('19:00');
  await page.locator('#editor-save').click();
  await expect(toast(page)).toContainText('StairMaster added to');
  await expect(page.locator('.slot-workout', { hasText: 'StairMaster' })).toContainText('Cardio');

  await page.getByRole('button', { name: 'Open StairMaster →' }).click();
  await expect(page.getByText('CARDIO ·')).toBeVisible();
  await page.locator('#cardio-minutes').fill('0');
  await page.locator('#finish-cardio').click();
  await expect(page.locator('#cardio-error')).toHaveText('Enter the minutes, from 1 to 600.');
  await page.locator('#cardio-minutes').fill('25');
  await page.locator('#finish-cardio').click();
  await expect(toast(page)).toContainText('Cardio saved');
  await expect(page.getByRole('button', { name: 'View StairMaster →' })).toBeVisible();

  await goTo(page, 'plans');
  await page.locator('[data-workout-tab="history"]').click();
  await page.locator('[data-history-filter="cardio"]').click();
  await expect(page.locator('.list-row', { hasText: 'StairMaster' })).toContainText(
    '25 min cardio',
  );
});

test('a day with two workouts shows one "0/2" mark in This week, not two', async ({ page }) => {
  await page.getByRole('button', { name: 'Add a task or event' }).click();
  await page.locator('#add-kind-workout').click();
  await page.locator('#new-workout-plan').selectOption('Legs');
  await page.locator('#editor-save').click();
  await goTo(page, 'plans');
  const sunday = page.locator('.week-card-day[data-week-day="2026-11-29"] b');
  await expect(sunday).toHaveText('0/2');
  await expect(page.locator('.week-card-day[data-week-day="2026-11-29"]')).toHaveAttribute(
    'aria-label',
    /Upper, planned; Legs, planned/,
  );
});
