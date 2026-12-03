// A 9:16 or 4:5 stage built on the website page itself, so posters and videos use the site's own
// fonts, colours and the live demo card. Demo data only.
import { expect } from '@playwright/test';
import { sitePort } from '../playwright.config.js';

export const SITE = `http://127.0.0.1:${sitePort}/`;
// 360 CSS px × 3 = 1080 px wide.
export const SIZES = { tall: { width: 360, height: 640 }, feed: { width: 360, height: 450 } };
export const LOOKS = ['midnight', 'paper', 'coach'];

// Screenshots: a 360×640 viewport at deviceScaleFactor 3 gives sharp 1080×1920 images.
// Videos: the CDP screencast ignores deviceScaleFactor and would record only 360×640, so for video
// the viewport is the full 1080×1920 and the page is zoomed 3× (it still lays out like a phone).
// Positions read from a zoomed page (getBoundingClientRect, boundingBox) are in real pixels:
// divide by VIDEO_ZOOM before using them for elements inside the page.
export const VIDEO_ZOOM = 3;

export async function openSite(browser, size, look, { video = false } = {}) {
  const { width, height } = SIZES[size];
  const ctx = await browser.newContext(
    video
      ? {
          viewport: { width: width * VIDEO_ZOOM, height: height * VIDEO_ZOOM },
          deviceScaleFactor: 1,
        }
      : { viewport: SIZES[size], deviceScaleFactor: 3 },
  );
  const page = await ctx.newPage();
  await page.addInitScript((l) => localStorage.setItem('shavit-theme', l), look);
  await page.goto(SITE);
  if (video) await page.evaluate((z) => (document.body.style.zoom = String(z)), VIDEO_ZOOM);
  return { ctx, page };
}

// Finish the website demo's day: workout (fire lights), then the rest.
export async function finishDemoDay(page) {
  const demo = page.locator('.site-demo');
  for (const name of [/Upper body/, /Read 10 pages/, /Wind down/])
    await demo.getByRole('button', { name }).click();
  await expect(demo.locator('#demo-left')).toHaveText('All done');
}

// Headline on top, the live demo card in the middle, Shavit and the address at the bottom.
export async function stage(page, { kicker, title, size, guide = false, motion = false }) {
  await page.evaluate(
    ({ kicker, title, size, guide }) => {
      const card = document.querySelector('.site-demo');
      const face = document.querySelector('.welcome-brand .face').outerHTML;
      document.body.innerHTML = `<main class="social-poster social-${size}"><p class="welcome-kicker" id="social-kicker"><span></span> ${kicker}</p><h1 id="social-title">${title}</h1><div class="social-card"></div><footer>${face}<span><b>shavit.</b> Coming soon to iPhone<br>shavitcoolfriend.com</span></footer></main>`;
      document.querySelector('.social-card').append(card);
      if (!guide) card.querySelector('.demo-guide')?.remove();
    },
    { kicker, title, size, guide },
  );
  await page.addStyleTag({
    content: `
      html,body{margin:0;padding:0;height:100%;overflow:hidden}
      main.social-poster{position:fixed;inset:0;box-sizing:border-box;max-width:none;margin:0;padding:26px 22px 22px;display:flex;flex-direction:column;gap:10px;background:var(--bg);color:var(--text);overflow:hidden}
      .social-poster h1{font-family:Georgia,serif;font-weight:400;font-size:31px;line-height:1.05;letter-spacing:-1px;margin:0;min-height:66px}
      .social-poster h1 em{color:var(--blue)}
      .social-poster .welcome-kicker{margin:0;font-size:9px}
      .social-card{flex:1;display:flex;align-items:center;justify-content:center;min-height:0;overflow:hidden}
      .social-feed .social-card{align-items:flex-start;-webkit-mask-image:linear-gradient(#000 75%,transparent)}
      .social-card .welcome-example{transform:rotate(1deg);width:300px;box-sizing:border-box;padding:18px;margin:0}
      .social-feed h1{font-size:25px;min-height:0}
      .social-poster footer{display:flex;align-items:center;gap:10px;font-size:11px;line-height:1.5;color:var(--muted)}
      .social-poster footer .face{width:34px;height:34px;color:var(--text)}
      .social-poster footer b{color:var(--text)}
      ${motion ? '' : '*{animation:none!important;transition:none!important}'}`,
  });
  // Shrink the card until it fits between the headline and the footer. The short feed image
  // keeps it readable instead and lets its bottom fade out.
  await page.evaluate(() => {
    const box = document.querySelector('.social-card');
    const card = box.querySelector('.welcome-example');
    const min = document.querySelector('.social-feed') ? 0.8 : 0;
    const fit = Math.max(min, Math.min(1, (box.clientHeight - 8) / card.offsetHeight));
    card.style.zoom = String(fit);
  });
}
