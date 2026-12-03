// Social images: `npm run social:shots` makes post images from the website demo and the app,
// with made-up demo data only. Not part of CI. Output: social-out/ (git-ignored).
import { defineConfig } from '@playwright/test';
import base, { sitePort } from './playwright.config.js';

export default defineConfig({
  ...base,
  testDir: 'social',
  fullyParallel: false,
  retries: 0,
  reporter: 'list',
  // Videos need the animations, so no Reduce Motion here.
  use: { ...base.use, reducedMotion: 'no-preference' },
  projects: [{ name: 'social', use: { browserName: 'chromium' } }],
});
