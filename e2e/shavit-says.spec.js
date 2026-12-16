import { test, expect } from '@playwright/test';
import { freezeTime, onboard } from './helpers.js';

test('tap Shavit’s face for a fun fact, a dad joke or a quote', async ({ page }) => {
  await freezeTime(page);
  await onboard(page);
  const hint = page.locator('#says-bubble.says-hint');
  await expect(hint).toHaveText('psst. tap me.');
  const face = page.getByRole('button', { name: /Tap Shavit for a fun fact/ });
  await face.click();
  const bubble = page.locator('#says-bubble');
  await expect(bubble).not.toHaveClass(/says-hint/);
  await expect(bubble.locator('small')).toHaveText(/Fun fact|Dad joke|Pep talk|Quote/);
  const first = await bubble.locator('p').textContent();
  await face.click();
  await expect(bubble.locator('p')).not.toHaveText(first);
  // The hint is gone for good once he has been tapped.
  await page.reload();
  await expect(page.getByRole('button', { name: /Tap Shavit for a fun fact/ })).toBeVisible();
  await expect(page.locator('#says-bubble')).toHaveCount(0);
});
