// The website: a hero page about Shavit with a look switcher and a small guided demo.
import { test, expect } from '@playwright/test';
import { sitePort } from '../playwright.config.js';

const SITE = `http://127.0.0.1:${sitePort}/`;

test('the website is a hero page with a coming-soon note, not the app', async ({ page }) => {
  await page.goto(SITE);
  await expect(page.locator('h1')).toContainText('Your day.');
  await expect(page.getByText('Coming soon to iPhone')).toBeVisible();
  await expect(page.locator('#launch')).toHaveCount(0);
  // Not the app: no planner, no tab bar, no "Build my day".
  await expect(page.locator('nav [data-view]')).toHaveCount(0);
  await expect(page.getByRole('button', { name: /Build my day|Open my day/ })).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Privacy' })).toBeVisible();
});

test('the look switcher recolours the page and is remembered', async ({ page }) => {
  await page.goto(SITE);
  const html = page.locator('html');
  await expect(html).toHaveAttribute('data-theme', 'midnight');
  const bg = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  const before = await bg();
  await page.getByRole('button', { name: /Night/ }).click();
  await expect(html).toHaveAttribute('data-theme', 'coach');
  await expect(page.getByRole('button', { name: /Night/ })).toHaveAttribute('aria-pressed', 'true');
  expect(await bg()).not.toBe(before);
  await page.reload();
  await expect(html).toHaveAttribute('data-theme', 'coach');
  await page.goto(SITE + 'how-it-works.html');
  await expect(html).toHaveAttribute('data-theme', 'coach');
});

test('the guided demo: log the workout, light the fire, finish the day, try a look', async ({
  page,
}) => {
  await page.goto(SITE);
  const demo = page.locator('.site-demo');
  const guide = demo.locator('#demo-guide');
  const fire = demo.locator('#demo-fire');
  await expect(guide).toContainText('Step 1 of 3');
  await expect(fire).not.toHaveClass(/lit/);
  await expect(demo.locator('#demo-streak')).toHaveText('3');
  await expect(demo.locator('#demo-count')).toContainText('1');

  await demo.getByRole('button', { name: /Upper body/ }).click();
  await expect(fire).toHaveClass(/lit/);
  await expect(demo.locator('#demo-streak')).toHaveText('4');
  await expect(guide).toContainText('Step 2 of 3');

  // Unticking the workout puts the fire out again.
  await demo.getByRole('button', { name: /Upper body/ }).click();
  await expect(fire).not.toHaveClass(/lit/);
  await expect(guide).toContainText('Step 1 of 3');
  await demo.getByRole('button', { name: /Upper body/ }).click();

  await demo.getByRole('button', { name: /Read 10 pages/ }).click();
  await demo.getByRole('button', { name: /Wind down/ }).click();
  await expect(demo.locator('#demo-left')).toHaveText('All done');
  await expect(demo.locator('#demo-today')).toHaveText('✓');
  await expect(guide).toContainText('Step 3 of 3');

  await guide.getByRole('button', { name: 'Paper' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'paper');
  await expect(guide).toContainText('Coming soon to iPhone');

  await guide.getByRole('button', { name: 'Start over' }).click();
  await expect(guide).toContainText('Step 1 of 3');
  await expect(fire).not.toHaveClass(/lit/);
});

test('the demo saves nothing: a reload starts the example day over', async ({ page }) => {
  await page.goto(SITE);
  const demo = page.locator('.site-demo');
  await demo.getByRole('button', { name: /Upper body/ }).click();
  await expect(demo.locator('#demo-fire')).toHaveClass(/lit/);
  const keys = await page.evaluate(() => Object.keys(localStorage));
  expect(keys.filter((k) => k !== 'shavit-theme')).toEqual([]);
  await page.reload();
  await expect(demo.locator('#demo-fire')).not.toHaveClass(/lit/);
  await expect(demo.locator('#demo-guide')).toContainText('Step 1 of 3');
});
