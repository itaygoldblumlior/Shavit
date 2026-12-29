// The website: a hero page about Shavit with a look switcher and a small guided demo.
import { test, expect } from '@playwright/test';
import { sitePort } from '../playwright.config.js';

const SITE = `http://127.0.0.1:${sitePort}/`;

test('the website is a hero page with a coming-soon note, not the app', async ({ page }) => {
  await page.goto(SITE);
  await expect(page.locator('h1')).toContainText('You put it in.');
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

test('the guided demo: log the workout, light the fire, finish the day, try a look, add a fit', async ({
  page,
}) => {
  await page.goto(SITE);
  const demo = page.locator('.site-demo');
  const guide = demo.locator('#demo-guide');
  const fire = demo.locator('#demo-fire');
  await expect(guide).toContainText('Step 1 of 4');
  await expect(fire).not.toHaveClass(/lit/);
  await expect(demo.locator('#demo-streak')).toHaveText('3');
  await expect(demo.locator('#demo-count')).toContainText('1');

  await demo.getByRole('button', { name: /Upper body/ }).click();
  await expect(fire).toHaveClass(/lit/);
  await expect(demo.locator('#demo-streak')).toHaveText('4');
  await expect(guide).toContainText('Step 2 of 4');

  // Unticking the workout puts the fire out again.
  await demo.getByRole('button', { name: /Upper body/ }).click();
  await expect(fire).not.toHaveClass(/lit/);
  await expect(guide).toContainText('Step 1 of 4');
  await demo.getByRole('button', { name: /Upper body/ }).click();

  await demo.getByRole('button', { name: /Read 10 pages/ }).click();
  await demo.getByRole('button', { name: /Wind down/ }).click();
  await expect(demo.locator('#demo-left')).toHaveText('All done');
  await expect(demo.locator('#demo-today')).toHaveText('✓');
  await expect(guide).toContainText('Step 3 of 4');

  await guide.getByRole('button', { name: 'Paper' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'paper');
  await expect(guide).toContainText('Step 4 of 4');
  await guide.getByRole('button', { name: 'Add today’s fit' }).click();
  await expect(guide.locator('.demo-fit .fit-art')).toHaveCount(2);
  await expect(guide).toContainText('Coming soon to iPhone');

  await guide.getByRole('button', { name: 'Start over' }).click();
  await expect(guide).toContainText('Step 1 of 4');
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
  await expect(demo.locator('#demo-guide')).toContainText('Step 1 of 4');
});

test('Fit check is on the home page and the how-it-works page', async ({ page }) => {
  await page.goto(SITE);
  const home = page.locator('#fit-check');
  await expect(home.getByRole('heading', { name: 'Your week, in fits.' })).toBeVisible();
  await expect(home).toContainText('Your photos stay on your phone.');
  await expect(home.getByRole('img', { name: /Example week in fits: 6 of 7 days/ })).toBeVisible();
  await expect(home.locator('.fp-tile .fit-art')).toHaveCount(6);
  // Drawings only: the website never shows real photos.
  await expect(home.locator('img')).toHaveCount(0);

  await page.goto(SITE + 'how-it-works.html');
  await page.getByRole('link', { name: 'Fit check' }).click();
  const how = page.locator('#fit-check');
  await expect(how.getByRole('heading', { name: 'Your week, in fits.' })).toBeInViewport();
  await expect(how.locator('.fp-tile .fit-art')).toHaveCount(5);
});

test('the website shows talking to Shavit and changing a plan’s weights', async ({ page }) => {
  await page.goto(SITE);
  await expect(page.getByRole('heading', { name: /Just tell him/ })).toBeVisible();
  await expect(page.locator('#talk')).toContainText('remove my runs next week');
  await expect(page.locator('#talk')).toContainText('Nothing you say leaves it');
  await expect(page.getByRole('heading', { name: /Heavier this week/ })).toBeVisible();
  await expect(page.locator('#fit-check')).toContainText('Optional: turn it on in You');
});

test('the website links to Shavit’s Instagram and TikTok', async ({ page }) => {
  await page.goto(SITE);
  const follow = page.locator('#follow');
  await expect(follow.getByRole('link', { name: /Instagram, @shavitcoolfriend/ })).toHaveAttribute(
    'href',
    'https://www.instagram.com/shavitcoolfriend/',
  );
  await expect(follow.getByRole('link', { name: /TikTok, @shavitapp/ })).toHaveAttribute(
    'href',
    'https://www.tiktok.com/@shavitapp',
  );
  await expect(page.locator('.welcome-footer').getByRole('link', { name: 'TikTok' })).toBeVisible();
});
