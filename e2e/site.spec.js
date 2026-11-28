// The website: a hero page about Shavit with a look switcher, and nothing to use.
import { test, expect } from '@playwright/test';
import { sitePort } from '../playwright.config.js';

const SITE = `http://127.0.0.1:${sitePort}/`;

test('the website is a hero page with a coming-soon note, not the app', async ({ page }) => {
  await page.goto(SITE);
  await expect(page.locator('h1')).toContainText('Your day.');
  await expect(page.getByText('Coming soon to iPhone')).toBeVisible();
  await expect(page.locator('#launch')).toHaveCount(0);
  // Nothing usable: no planner, no tab bar, no "Build my day".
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
