// Makes the images for social posts from the website's example day (demo data only).
// Never point this at real records.
import { test } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { SIZES, LOOKS, openSite, finishDemoDay, stage } from './stage.js';

const OUT = 'social-out';
mkdirSync(OUT, { recursive: true });

for (const size of Object.keys(SIZES)) {
  for (const look of LOOKS) {
    test(`intro poster · ${size} · ${look}`, async ({ browser }) => {
      const { ctx, page } = await openSite(browser, size, look);
      await finishDemoDay(page);
      await stage(page, {
        kicker: 'MEET SHAVIT',
        title: 'Your day.<br>A little more <em>together.</em>',
        size,
      });
      await page.screenshot({ path: `${OUT}/intro-${size}-${look}.png` });
      await ctx.close();
    });
  }
}
