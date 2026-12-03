// The demo video: a 9:16 screen recording of the website demo with captions, made from the
// browser's own frames at 1080×1920, then encoded to H.264 MP4. Demo data only.
import { test } from '@playwright/test';
import { mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { openSite, stage, VIDEO_ZOOM } from './stage.js';

const OUT = 'social-out';
const FRAMES = `${OUT}/frames`;

// Width and height of a JPEG, read from its SOF marker.
function imageSize(buf) {
  for (let i = 2; i < buf.length;) {
    const marker = buf[i + 1];
    const len = buf.readUInt16BE(i + 2);
    if (marker >= 0xc0 && marker <= 0xc3)
      return { height: buf.readUInt16BE(i + 5), width: buf.readUInt16BE(i + 7) };
    i += 2 + len;
  }
  return { width: 0, height: 0 };
}

test('demo video · tall', async ({ browser }) => {
  test.setTimeout(120_000);
  const { ctx, page } = await openSite(browser, 'tall', 'midnight', { video: true });
  await stage(page, {
    kicker: 'MEET SHAVIT',
    title: 'Your day,<br>a little more <em>together.</em>',
    size: 'tall',
    guide: true,
    motion: true,
  });
  await page.addStyleTag({
    content: `
      .tap{position:fixed;width:34px;height:34px;margin:-17px 0 0 -17px;border-radius:50%;background:var(--blue);opacity:.55;pointer-events:none;z-index:9;transform:scale(.4);animation:tap .5s ease-out forwards}
      @keyframes tap{to{transform:scale(1.6);opacity:0}}
      #social-title{transition:opacity .25s}
      .social-end{position:fixed;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;background:var(--bg);color:var(--text);text-align:center;opacity:0;transition:opacity .4s;z-index:10}
      .social-end .face{width:84px;height:84px}
      .social-end h2{font-family:Georgia,serif;font-weight:400;font-size:34px;letter-spacing:-1px;margin:0}
      .social-end p{margin:0;color:var(--muted);font-size:14px;line-height:1.6}`,
  });

  const cdp = await ctx.newCDPSession(page);
  const frames = [];
  cdp.on('Page.screencastFrame', async (f) => {
    frames.push({ data: f.data, t: f.metadata.timestamp });
    await cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {});
  });
  await cdp.send('Page.startScreencast', {
    format: 'jpeg',
    quality: 95,
    maxWidth: 1080,
    maxHeight: 1920,
  });

  const wait = (ms) => page.waitForTimeout(ms);
  const caption = async (kicker, title) => {
    await page.evaluate(() => (document.getElementById('social-title').style.opacity = '0'));
    await wait(250);
    await page.evaluate(
      ([k, t]) => {
        document.getElementById('social-kicker').innerHTML = `<span></span> ${k}`;
        const h = document.getElementById('social-title');
        h.innerHTML = t;
        h.style.opacity = '1';
      },
      [kicker, title],
    );
  };
  const tap = async (name) => {
    const item = page.locator('.site-demo').getByRole('button', { name });
    const b = await item.locator('.example-check').boundingBox();
    await page.evaluate(
      ({ x, y }) => {
        const d = Object.assign(document.createElement('div'), { className: 'tap' });
        d.style.left = x + 'px';
        d.style.top = y + 'px';
        document.body.append(d);
        setTimeout(() => d.remove(), 600);
      },
      { x: (b.x + b.width / 2) / VIDEO_ZOOM, y: (b.y + b.height / 2) / VIDEO_ZOOM },
    );
    await wait(150);
    await item.click();
  };
  const look = (id) => page.evaluate((l) => (document.documentElement.dataset.theme = l), id);

  await wait(1600);
  await caption('STEP 1', 'Log your<br><em>workout.</em>');
  await wait(700);
  await tap(/Upper body/);
  await wait(900);
  await caption('STEP 2', 'Keep the streak<br><em>burning.</em>');
  await wait(1500);
  await caption('STEP 3', 'Tick off<br>the rest of <em>your day.</em>');
  await wait(600);
  await tap(/Read 10 pages/);
  await wait(600);
  await tap(/Wind down/);
  await wait(1100);
  await caption('MAKE IT YOURS', 'Pick your<br><em>look.</em>');
  await wait(900);
  await look('paper');
  await wait(1100);
  await look('coach');
  await wait(1100);
  await look('midnight');
  await wait(800);
  await page.evaluate(() => {
    const face = document.querySelector('footer .face').outerHTML;
    const end = Object.assign(document.createElement('div'), { className: 'social-end' });
    end.innerHTML = `${face}<h2>shavit.</h2><p>Your cool friend, every day.<br><b>Coming soon to iPhone</b><br>shavitcoolfriend.com</p>`;
    document.body.append(end);
    requestAnimationFrame(() => (end.style.opacity = '1'));
  });
  await wait(2600);
  await cdp.send('Page.stopScreencast');
  await ctx.close();

  // Guard: the screencast must deliver full 1080×1920 frames, not a blown-up 360×640.
  const { width, height } = imageSize(Buffer.from(frames[0].data, 'base64'));
  if (width !== 1080 || height !== 1920)
    throw new Error(`Recorded at ${width}×${height}, expected 1080×1920`);

  // Frames only arrive when the screen changes: each one lasts until the next.
  rmSync(FRAMES, { recursive: true, force: true });
  mkdirSync(FRAMES, { recursive: true });
  const end = frames.at(-1).t + 1.2;
  let list = '';
  frames.forEach((f, i) => {
    const name = `f${String(i).padStart(5, '0')}.jpg`;
    writeFileSync(`${FRAMES}/${name}`, Buffer.from(f.data, 'base64'));
    const next = frames[i + 1]?.t ?? end;
    list += `file '${name}'\nduration ${Math.max(0.001, next - f.t).toFixed(4)}\n`;
  });
  list += `file 'f${String(frames.length - 1).padStart(5, '0')}.jpg'\n`;
  writeFileSync(`${FRAMES}/list.txt`, list);
  execFileSync('ffmpeg', [
    '-y',
    '-loglevel',
    'error',
    '-f',
    'concat',
    '-safe',
    '0',
    '-i',
    `${FRAMES}/list.txt`,
    '-vf',
    'scale=1080:1920:force_original_aspect_ratio=decrease,pad=1080:1920:(ow-iw)/2:(oh-ih)/2,fps=30,format=yuv420p',
    '-c:v',
    'libx264',
    '-preset',
    'veryfast',
    '-crf',
    '18',
    '-movflags',
    '+faststart',
    `${OUT}/demo-tall.mp4`,
  ]);
  rmSync(FRAMES, { recursive: true, force: true });
});
