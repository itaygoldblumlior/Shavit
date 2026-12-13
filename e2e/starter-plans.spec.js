// Start with a plan: beginner plans for 2–5 gym days, in first-time setup and the Workouts tab.
import { test, expect } from '@playwright/test';
import { freezeTime, onboard, goTo, toast, MONDAY } from './helpers.js';

test.beforeEach(async ({ page }) => freezeTime(page));

test('first-time setup: pick 3 days, get the week and the plans, swap to the suggestion', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Build my day/ }).click();
  await page.getByRole('button', { name: /3 days a week/ }).click();
  await expect(page.getByLabel('Monday activity name')).toHaveValue('Full body A');
  await expect(page.getByLabel('Wednesday activity name')).toHaveValue('Full body B');
  await expect(page.getByLabel('Friday activity name')).toHaveValue('Full body C');
  await expect(page.getByLabel('Sunday activity name')).toHaveCount(0);

  // "I'll build my own" puts the week back the way it was.
  await page.getByRole('button', { name: 'I’ll build my own' }).click();
  await expect(page.getByLabel('Monday activity name')).toHaveCount(0);
  await page.getByRole('button', { name: /3 days a week/ }).click();

  await page.getByRole('button', { name: 'Let’s go' }).click();
  await page.locator('#shavit-tutorial').getByRole('button', { name: 'Skip tour' }).click();

  await goTo(page, 'plans');
  await expect(page.getByRole('button', { name: 'Open Full body A plan' })).toContainText(
    '6 exercises',
  );
  await expect(page.getByRole('button', { name: 'Open Full body C plan' })).toBeVisible();

  await goTo(page, 'today');
  await page.locator(`[data-day="${MONDAY}"]`).click();
  await page.getByRole('button', { name: 'Open Full body A →' }).click();
  await expect(page.getByRole('heading', { name: 'Goblet squat' })).toBeVisible();
  await page.locator('[data-exercise-swap="0"]').click();
  await page
    .getByRole('button', { name: /Leg press/ })
    .first()
    .click();
  await expect(page.locator('#swap-name')).toHaveValue('Leg press');
  await page.locator('#editor-save').click();
  await expect(page.getByRole('heading', { name: 'Leg press' }).first()).toBeVisible();

  // Swapping again suggests the original back.
  await page.locator('[data-exercise-swap="0"]').click();
  await expect(page.locator('.swap-suggested')).toContainText('Goblet squat');
});

test('Workouts tab: start with a beginner plan', async ({ page }) => {
  await onboard(page);
  await goTo(page, 'plans');
  await page.getByRole('button', { name: '＋ New plan' }).click();
  await page.getByRole('button', { name: /Start with a beginner plan/ }).click();
  await expect(page.getByRole('button', { name: 'I’ll build my own' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Use this plan' }).click();
  await expect(page.locator('#editor-error')).toHaveText('Pick a plan first.');

  await page.getByRole('button', { name: /4 days a week/ }).click();
  await expect(page.getByLabel('Tuesday activity name')).toHaveValue('Lower A');
  await page.getByRole('button', { name: 'Use this plan' }).click();
  await expect(page.locator('#editor')).toBeHidden();
  await expect(toast(page)).toContainText('Added 4 plans');
  for (const name of ['Upper A', 'Lower A', 'Upper B', 'Lower B'])
    await expect(page.getByRole('button', { name: `Open ${name} plan` })).toBeVisible();
});

test('Make it fit me: answers shape the exercises', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Build my day/ }).click();
  await page.getByRole('button', { name: /3 days a week/ }).click();
  await page.getByText('Make it fit me').click();
  await page.getByLabel('Workout length').selectOption('45');
  await page.getByLabel('Equipment').selectOption('dumbbells');
  await page.getByLabel('Knees').check();
  await page.getByRole('button', { name: 'Let’s go' }).click();
  await page.locator('#shavit-tutorial').getByRole('button', { name: 'Skip tour' }).click();

  await goTo(page, 'plans');
  const a = page.getByRole('button', { name: 'Open Full body A plan' });
  await expect(a).toContainText('5 exercises');
  await a.click();
  const list = page.locator('.ex-item');
  await expect(list).toHaveCount(5);
  const names = await list.locator('strong').allTextContents();
  // Dumbbells only, easy on knees: no goblet squat, split squats, machines or cables.
  for (const n of names) expect(n).not.toMatch(/Goblet|split squat|Machine|Cable|Lat pulldown/i);
  expect(names[0]).toBe('Glute bridge');
});

test('gym + running: the week fits the days you pick, at the time you train', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Build my day/ }).click();
  await page.getByRole('button', { name: /2 lifts \+ 2 runs a week/ }).click();
  await expect(page.getByLabel('Monday activity name')).toHaveValue('Full body A');
  await expect(page.getByLabel('Thursday activity name')).toHaveValue('Full body B');
  const days = page.getByRole('group', { name: 'Days you can train' });
  await expect(days.getByRole('button', { name: 'Tuesday' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(page.locator('[data-day-activities="2"] .run-label')).toHaveText('Easy run');
  await expect(page.locator('[data-day-activities="6"] .run-label')).toHaveText('Long easy run');

  // Mornings.
  await page.getByRole('button', { name: 'Morning' }).click();
  await expect(page.getByLabel('Monday Full body A start time')).toHaveValue('07:00');

  // Only three free days: an easy run doubles up with a lift, run in the morning.
  await days.getByRole('button', { name: 'Tuesday' }).click();
  await expect(page.locator('#starter-note')).toContainText(
    'one day has an easy run in the morning',
  );
  const double = page
    .locator('[data-day-activities]')
    .filter({ has: page.locator('.run-label') })
    .filter({
      has: page.locator('[data-name][value^="Full body"]'),
    });
  await expect(double).toHaveCount(1);

  // Too few days: say how many are needed, and don't save.
  await days.getByRole('button', { name: 'Monday' }).click();
  await days.getByRole('button', { name: 'Thursday' }).click();
  await expect(page.locator('#starter-note')).toHaveText(/needs at least 3 days/);
  await page.getByRole('button', { name: 'Let’s go' }).click();
  await expect(page.locator('#editor-error')).toHaveText('Pick more days for this plan first.');

  await days.getByRole('button', { name: 'Monday' }).click();
  await days.getByRole('button', { name: 'Thursday' }).click();
  await page.getByRole('button', { name: 'Let’s go' }).click();
  await page.locator('#shavit-tutorial').getByRole('button', { name: 'Skip tour' }).click();
  await goTo(page, 'plans');
  await expect(page.getByRole('button', { name: 'Open Full body B plan' })).toBeVisible();
});
