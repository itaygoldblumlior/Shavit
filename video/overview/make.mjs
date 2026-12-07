// Shavit overview video (22 s, 9:16, 120 BPM). Drawn in a page, one encoded file per shot.
// See VIDEO-GUIDE.md. Usage: node video/overview/make.mjs stills 4.6 8.2 ...   → full-size JPEG stills to look at
//        node make.mjs render [out.mp4]      → the silent video
import { mkdirSync, renameSync, writeFileSync, rmSync, readFileSync } from 'node:fs';
import { spawn, execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
const ROOT = new URL('../../', import.meta.url).pathname;
const require = createRequire(ROOT + 'package.json');
const { chromium } = require('@playwright/test');
const { outfit } = await import(ROOT + 'site-fits.js');
const { flame } = await import(ROOT + 'flame.js');

// Captures (cap/), stills and renders are written next to this file and kept out of git.
const DIR = new URL('.', import.meta.url).pathname.replace(/\/$/, '');
const FPS = 30,
  DUR = 22;
const C = {
  bg: '#0c1526',
  panel: '#152239',
  line: '#263650',
  text: '#edf2fc',
  mute: '#91a2bd',
  ac: '#86b9ff',
  logo: '#8fc4ff',
  done: '#6cd7ba',
};
const caps = [
  'today',
  'today2',
  'today-after',
  'work-0',
  'work-1',
  'work-2',
  'work-3',
  'work-4',
  'howto',
  'pick-0',
  'pick-1',
  'pick-2',
  'pick-3',
  'pick-4',
  'pick-5',
  'run',
].concat(Array.from({ length: 17 }, (_, i) => `drag-${String(i).padStart(2, '0')}`));
const face = (id) =>
  `<svg id="${id}" viewBox="0 0 100 100"><path class="head" d="M79 49c2 23-12 34-32 32S18 69 19 48 32 18 51 19s29 12 28 30Z"/><path class="feat" d="m37 41 1 5m24-6 1 5M35 59q16 16 30-1"/></svg>`;
const DAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

const html = `<!doctype html><html><head><meta charset="utf-8"><style>
html,body{margin:0;width:540px;height:960px;overflow:hidden;background:${C.bg};color:${C.text};font-family:Inter,sans-serif}
#bg{position:absolute;inset:-80px;background:radial-gradient(120% 70% at 50% 42%,#14223a 0%,${C.bg} 62%,#08101d 100%)}
#cam{position:absolute;inset:0;transform-origin:50% 50%}
.abs{position:absolute}
#words{position:absolute;left:44px;right:44px;top:72px;font-family:Gelasio,serif;font-weight:600;font-size:58px;line-height:1.02;letter-spacing:-1px}
#words .w{display:inline-block;margin-right:14px;will-change:transform,opacity}
#words .ac{color:${C.ac}}
#kick{position:absolute;left:0;right:0;top:220px;text-align:center;font-weight:800;font-size:14px;letter-spacing:3.5px;color:${C.ac}}
#card{position:absolute;left:90px;top:262px;width:360px;height:640px;border-radius:34px;overflow:hidden;background:${C.bg};box-shadow:0 30px 70px #02060ccc,0 0 0 1px ${C.line}}
#card img{position:absolute;left:0;top:0;width:360px;display:none}
#sheet{position:absolute;left:0;top:0;width:360px;display:none}
#finger{position:absolute;width:46px;height:46px;margin:-23px 0 0 -23px;border-radius:50%;background:#edf2fc33;border:2px solid #edf2fcaa;box-shadow:0 6px 18px #0008;display:none}
#tap{position:absolute;width:40px;height:40px;margin:-20px 0 0 -20px;border-radius:50%;border:2px solid ${C.ac};display:none}
svg .head,svg .feat{fill:none;stroke:${C.logo};stroke-width:4;stroke-linecap:round;stroke-linejoin:round}
#logo{position:absolute;width:200px;height:200px}
#ring{position:absolute;border-radius:50%;border:3px solid ${C.logo};display:none}
#week{position:absolute;left:30px;width:480px;top:520px;height:0;display:none}
.bub{position:absolute;top:0;width:52px;height:52px;margin-left:-26px;border-radius:26px;border:2px solid ${C.line};background:${C.panel};display:flex;align-items:center;justify-content:center;overflow:hidden}
.bub .lab{position:absolute;top:-30px;left:0;right:0;text-align:center;font-size:15px;font-weight:700;color:${C.mute}}
.bub svg.tick{width:30px;height:30px}
.bub svg.tick path{fill:none;stroke:${C.done};stroke-width:3.4;stroke-linecap:round;stroke-linejoin:round}
.bub .fit-art{width:70%;height:84%}
.fit-art .fa-top{fill:#86b9ff}.fit-art .fa-bottom{fill:#41658c}.fit-art .fa-shoe{fill:#edf2fc}
.fit-art-1 .fa-top{fill:#6cd7ba}.fit-art-1 .fa-bottom{fill:#263650}.fit-art-2 .fa-top{fill:#edf2fc}.fit-art-2 .fa-bottom{fill:#86b9ff}
#fire{position:absolute;inset:0;display:none}
#flame{position:absolute;left:100px;top:226px;width:200px;height:250px;overflow:visible}
#num{position:absolute;left:292px;top:300px;font-family:Gelasio,serif;font-size:150px;font-weight:600;line-height:1;transform-origin:30% 60%}
#lab{position:absolute;left:0;right:0;top:486px;text-align:center;font-size:15px;font-weight:700;letter-spacing:3px;color:${C.mute}}
#spark{position:absolute;width:12px;height:12px;margin:-6px 0 0 -6px;border-radius:50%;background:#fff1b8;box-shadow:0 0 10px 4px #ffb34799,0 0 26px 10px #ff7a2a44;display:none}
#end{position:absolute;left:0;right:0;top:0;bottom:0;display:none}
#end .line{position:absolute;left:0;right:0;text-align:center;font-family:Gelasio,serif;font-weight:600;font-size:66px;letter-spacing:-1px}
#end .brand{position:absolute;left:0;right:0;top:640px;text-align:center;font-family:Gelasio,serif;font-size:52px}
#end .brand i{font-style:normal;color:${C.ac}}
#end .soon{position:absolute;left:0;right:0;top:716px;text-align:center;font-size:21px;font-weight:600;color:${C.mute};letter-spacing:.5px}
#end #logo2{position:absolute;left:190px;top:420px;width:160px;height:160px}
</style></head><body><div id="bg"></div><div id="cam">
<div id="words"></div><div id="kick"></div>
<div id="card">${caps.map((c) => `<img id="i-${c}" src="cap/${c}.jpg">`).join('')}<img id="sheet" src="cap/howto.jpg"><div id="finger"></div><div id="tap"></div></div>
${face('logo')}<div id="ring"></div>
<div id="fire"><svg id="flame" viewBox="-100 -230 200 250"><defs><radialGradient id="glow"><stop offset="0" stop-color="#ff9a3c" stop-opacity=".35"/><stop offset="1" stop-color="#ff9a3c" stop-opacity="0"/></radialGradient><linearGradient id="fo" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ffb347"/><stop offset=".55" stop-color="#ff7a2a"/><stop offset="1" stop-color="#ff4d2e"/></linearGradient><linearGradient id="fm" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ffe08a"/><stop offset="1" stop-color="#ffa63c"/></linearGradient></defs><circle id="fglow" cx="0" cy="-60" r="110" fill="url(#glow)"/><circle id="flash" cx="0" cy="-40" r="10" fill="none" stroke="#ffc46b" stroke-width="3"/><path id="f1" fill="url(#fo)"/><path id="f2" fill="url(#fm)"/><path id="f3" fill="#fff4c9"/><g id="embers"></g></svg><div id="num">1</div><div id="lab">DAY STREAK</div></div><div id="spark"></div>
<div id="week">${DAYS.map((d, i) => `<div class="bub" style="left:${48 + i * 64}px"><span class="lab">${d}</span><svg class="tick" viewBox="0 0 24 24"><path d="M5 12.5l4.6 4.5L19 7.5"/></svg>${outfit(i)}</div>`).join('')}</div>
<div id="end"><div class="line" id="l1">Your week,</div><div class="line" id="l2">your <span style="color:${C.ac}">way.</span></div>${face('logo2')}<div class="brand">shavit<i>.</i></div><div class="soon">Coming soon to iPhone · @shavitapp</div></div>
</div>
<script>
const $ = (id) => document.getElementById(id);
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const seg = (t, a, b) => cl((t - a) / (b - a));
const out = (x) => 1 - Math.pow(1 - x, 3);
const inout = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const back = (x) => { const c = 1.5; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
const lerp = (a, b, x) => a + (b - a) * x;
const show = (el, on) => (el.style.display = on ? 'block' : 'none');
const B = 0.5; // one beat at 120 BPM

// Headlines: [start, end, [[word, accent?, at]...]]
const LINES = [
  [2.0, 6.9, [['Your', 0, 2.0], ['week,', 1, 2.5], ['on one', 0, 3.0], ['screen.', 0, 3.5]]],
  [7.0, 9.9, [['Pick', 1, 7.0], ['a plan.', 0, 7.5]]],
  [10.0, 12.9, [['Log', 0, 10.0], ['every', 0, 10.5], ['set.', 1, 11.0]]],
  [13.0, 14.9, [['Lift it.', 0, 13.0], ['Run', 1, 13.5], ['it.', 0, 13.75]]],
  [15.0, 18.9, [['Keep', 0, 15.0], ['the', 0, 15.25], ['fire.', 1, 16.9]]],
];
const KICKS = [[5.0, 6.9, 'HOLD & DRAG TO MOVE'], [8.0, 9.9, 'FITS THE DAYS YOU’RE FREE'], [12.0, 12.9, 'HOW TO, FOR EVERY EXERCISE'], [15.0, 16.75, 'THIS WEEK']];
let lastLine = null;
function words(t) {
  const L = LINES.find(([a, b]) => t >= a && t < b + 0.1);
  const box = $('words');
  if (!L) { box.innerHTML = ''; lastLine = null; return; }
  if (lastLine !== L) { box.innerHTML = L[2].map(([w, ac]) => '<span class="w' + (ac ? ' ac' : '') + '">' + w + '</span>').join(''); lastLine = L; }
  const leave = seg(t, L[1], L[1] + 0.1);
  [...box.children].forEach((el, i) => {
    const x = out(seg(t, L[2][i][2], L[2][i][2] + 0.22));
    el.style.opacity = x * (1 - leave);
    el.style.transform = 'translateY(' + ((1 - x) * 34 - leave * 30) + 'px)';
  });
}
function kick(t) {
  const K = KICKS.find(([a, b]) => t >= a && t < b + 0.1);
  $('kick').textContent = K ? K[2] : '';
  if (K) { const x = out(seg(t, K[0], K[0] + 0.25)) * (1 - seg(t, K[1], K[1] + 0.1)); $('kick').style.opacity = x; $('kick').style.transform = 'translateY(' + (1 - x) * 10 + 'px)'; }
}
// The card shows one capture, framed on a point of the app (app px, 390 wide).
let shown = null;
function frame(name, fx, fy, z, slide = 0) {
  if (shown !== name) { document.querySelectorAll('#card img:not(#sheet)').forEach((i) => (i.style.display = 'none')); show($('i-' + name), 1); shown = name; }
  const s = (360 * z) / 390, img = $('i-' + name);
  img.style.width = 390 * s + 'px';
  img.style.transform = 'translate(' + (180 - fx * s) + 'px,' + (320 - fy * s + slide * 640) + 'px)';
  return s;
}
const at = (s, fx, fy, x, y) => [180 + (x - fx) * s, 320 + (y - fy) * s];
const TAPS = []; // [time, x, y] in card px, filled per shot
function tap(t, list) {
  const T = list.filter(([a]) => t >= a && t < a + 0.4).pop();
  show($('tap'), !!T);
  if (T) { const x = seg(t, T[0], T[0] + 0.4); $('tap').style.left = T[1] + 'px'; $('tap').style.top = T[2] + 'px'; $('tap').style.transform = 'scale(' + (0.6 + x * 0.9) + ')'; $('tap').style.opacity = 1 - x; }
}

window.renderAt = (t) => {
  // Camera: always drifting, with a push per shot and a punch at the hero moment.
  const drift = 'translate(' + Math.sin(t * 0.7) * 3 + 'px,' + Math.cos(t * 0.55) * 4 + 'px) rotate(' + Math.sin(t * 0.4) * 0.25 + 'deg)';
  let zoom = 1;
  const shotStart = [0, 2, 4, 7, 10, 13, 15, 19].filter((s) => s <= t).pop();
  zoom += 0.035 * seg(t, shotStart, shotStart + 3);
  const punch = seg(t, 16.9, 17.02), settle = seg(t, 17.02, 17.8);
  zoom += 0.09 * out(punch) * (1 - inout(settle));
  zoom -= 0.03 * inout(seg(t, 19, 22));
  $('cam').style.transform = drift + ' scale(' + zoom + ')';
  words(t); kick(t);

  // 1–2: the face draws itself, then its head becomes the ring around "8".
  const logo = $('logo');
  show(logo, t < 4.25);
  if (t < 4.25) {
    const head = logo.querySelector('.head'), feat = logo.querySelector('.feat');
    head.style.strokeDasharray = 260; head.style.strokeDashoffset = 260 * (1 - inout(seg(t, 0.1, 1.3)));
    feat.style.strokeDasharray = 120; feat.style.strokeDashoffset = 120 * (1 - inout(seg(t, 1.0, 1.8))) + 120 * inout(seg(t, 3.5, 3.8));
    // Rises under the words in shot 2, then flies to where the "8" will be.
    const up = inout(seg(t, 1.9, 2.4)), fly = inout(seg(t, 3.6, 4.0));
    const size = lerp(lerp(220, 150, up), 74, fly);
    const cx = lerp(270, 270, fly), cy = lerp(lerp(470, 560, up), 582, fly);
    logo.style.width = logo.style.height = size + 'px';
    logo.style.left = cx - size / 2 + 'px'; logo.style.top = cy - size / 2 + 'px';
    logo.style.opacity = 1 - seg(t, 4.1, 4.25);
  }

  // 3–6: the card (real app captures).
  const card = $('card');
  show(card, t >= 4.0 && t < 15.45);
  show($('finger'), false); show($('sheet'), false);
  if (t >= 4.0 && t < 15.45) {
    // Opens as a circle from the ring, then becomes the card.
    const open = inout(seg(t, 4.0, 4.5));
    card.style.clipPath = open < 1 ? 'circle(' + lerp(30, 760, open) + 'px at 180px 320px)' : 'inset(0 round 34px)';
    if (t < 7.0) {
      // Pull out from the "8", then frame the timeline; the drag plays in real captures.
      const pull = inout(seg(t, 4.0, 5.0));
      const fx = lerp(144, 172, pull), fy = lerp(181, 585, pull), z = lerp(2.4, 1.18, pull);
      let name = t < 4.6 ? 'today' : 'today2';
      if (t >= 5.0 && t < 6.6) name = 'drag-' + String(Math.round(cl(seg(t, 5.25, 6.3)) * 16)).padStart(2, '0');
      if (t >= 6.6) name = 'drag-16';
      const s = frame(name, fx, fy, z);
      if (t >= 5.0 && t < 6.7) {
        const d = inout(seg(t, 5.25, 6.3));
        const [x, y] = at(s, fx, fy, 235, 632 + 56 * d);
        show($('finger'), 1); $('finger').style.left = x + 'px'; $('finger').style.top = y + 'px';
        $('finger').style.transform = 'scale(' + (1 - 0.15 * seg(t, 5.0, 5.2)) + ')';
        $('finger').style.opacity = 1 - seg(t, 6.5, 6.7);
      }
      tap(t, []);
    } else if (t < 10.0) {
      // Plans: cards, then the free-day chips switching on the beat.
      const slide = 1 - out(seg(t, 7.0, 7.35));
      const name = t < 8.0 ? 'pick-0' : t < 8.5 ? 'pick-1' : t < 9.0 ? 'pick-2' : t < 9.5 ? 'pick-3' : t < 9.75 ? 'pick-4' : 'pick-5';
      const toChips = inout(seg(t, 7.8, 8.2));
      const fx = 195, fy = lerp(300, 470, toChips), z = lerp(1.0, 1.25, toChips);
      const s = frame(name, fx, fy, z, slide);
      const chip = (x, y, when) => [when, ...at(s, fx, fy, x, y)];
      tap(t, [chip(153, 395, 8.5), chip(74, 395, 9.0), chip(235, 395, 9.5), chip(100, 468, 9.75)]);
    } else if (t < 13.0) {
      // The workout: sets tick on the beat, then How to slides up.
      const slide = 1 - out(seg(t, 10.0, 10.35));
      const name = t < 10.5 ? 'work-0' : t < 11.0 ? 'work-1' : t < 11.5 ? 'work-2' : t < 12.0 ? 'work-3' : 'work-4';
      const fx = 195, fy = 330, z = 1.0;
      const s = frame(name, fx, fy, z, slide);
      tap(t, [10.5, 11.0, 11.5, 12.0].map((w, i) => [w, ...at(s, fx, fy, 338, 345 + i * 54.5)]).map(([w, x, y]) => [w - 0.05, x, y]));
      const up = out(seg(t, 12.0, 12.4));
      if (up > 0) {
        const sh = $('sheet'), ss = 360 / 390;
        show(sh, 1); sh.style.width = 360 + 'px'; sh.style.transform = 'translateY(' + (640 * (1 - up) - 24) + 'px)';
      }
    } else {
      const slide = 1 - out(seg(t, 13.0, 13.35));
      frame('run', 172, 250 + 30 * seg(t, 13.3, 15), 1.3, slide);
      tap(t, []);
      // Becomes a pill for the week strip.
      const m = inout(seg(t, 15.0, 15.45));
      if (m > 0) {
        const w = lerp(360, 480, m), h = lerp(640, 90, m), top = lerp(262, 475, m), left = 270 - w / 2;
        card.style.left = left + 'px'; card.style.top = top + 'px'; card.style.width = w + 'px'; card.style.height = h + 'px';
        card.style.borderRadius = lerp(34, 45, m) + 'px';
        card.style.opacity = 1 - seg(t, 15.0, 15.18);
      }
    }
    if (t < 15.0) { card.style.left = '90px'; card.style.top = '262px'; card.style.width = '360px'; card.style.height = '640px'; card.style.opacity = 1; }
  }

  // 7: hero (15–19 s). Ticks land faster and faster; the last ✓ throws a spark that lights the fire,
  // which flares, then keeps burning: flickering, swaying, sparks rising.
  const week = $('week');
  show(week, t >= 15.1 && t < 19.4);
  const ticks = [15.5, 15.75, 16.0, 16.17, 16.33, 16.42, 16.5];
  const IGN = 16.9;
  if (t >= 15.1 && t < 19.4) {
    const inX = out(seg(t, 15.1, 15.35)), leave = inout(seg(t, 19.0, 19.35));
    [...week.children].forEach((b, i) => {
      const tk = b.querySelector('.tick'), art = b.querySelector('.fit-art');
      art.style.display = 'none';
      const done = t >= ticks[i], p = out(seg(t, ticks[i], ticks[i] + 0.18));
      tk.style.display = done ? '' : 'none';
      tk.querySelector('path').style.strokeDasharray = 24; tk.querySelector('path').style.strokeDashoffset = 24 * (1 - p);
      b.style.borderColor = done ? '${C.done}' : '${C.line}';
      b.style.opacity = inX * (1 - leave);
      b.style.top = leave * 60 + 'px';
      // A warm glow runs along the row when the fire lights.
      const warm = Math.max(0, 1 - Math.abs(t - IGN - 0.05 - i * 0.04) / 0.25);
      b.style.boxShadow = warm > 0 ? '0 0 ' + 18 * warm + 'px #ff9a3c' + Math.round(warm * 120).toString(16).padStart(2, '0') : 'none';
      b.style.transform = 'scale(' + (done ? 1 + 0.18 * Math.sin(Math.PI * p) : 1) + ')';
    });
  }
  // The spark: from the last ✓ up to where the flame will stand, on an arc.
  const sp = $('spark');
  show(sp, t >= 16.5 && t < IGN);
  if (t >= 16.5 && t < IGN) {
    const e = inout(seg(t, 16.5, IGN));
    const x = lerp(30 + 48 + 6 * 64, 200, e), y = lerp(546, 446, e) - Math.sin(Math.PI * e) * 170;
    sp.style.left = x + 'px'; sp.style.top = y + 'px';
    sp.style.transform = 'scale(' + (0.6 + 0.8 * Math.sin(Math.PI * e)) + ')';
  }
  const fire = $('fire');
  show(fire, t >= 15.5 && t < 19.4);
  if (t >= 15.5 && t < 19.4) {
    const n = ticks.filter((x) => t >= x).length;
    $('num').textContent = n;
    const pop = Math.sin(Math.PI * seg(t, IGN, IGN + 0.35));
    $('num').style.transform = 'scale(' + (1 + 0.14 * pop) + ')';
    fire.style.opacity = out(seg(t, 15.5, 15.8)) * (1 - seg(t, 19.0, 19.15));
    fire.style.transform = 'translateY(' + inout(seg(t, 19.0, 19.15)) * 40 + 'px) scale(' + (1 - 0.15 * seg(t, 19.0, 19.15)) + ')';
    $('num').style.left = lerp(220, 292, inout(seg(t, IGN - 0.2, IGN + 0.3))) + 'px';
    // Flame size: nothing, then a flare past full size, then breathing.
    const g = t < IGN ? 0 : t < IGN + 0.22 ? back(seg(t, IGN, IGN + 0.22)) * 1.25 : lerp(1.25, 1, inout(seg(t, IGN + 0.22, IGN + 0.7)));
    const breathe = 1 + 0.035 * Math.sin(t * 9.1) + 0.02 * Math.sin(t * 15.7 + 1);
    const flameSvg = $('flame');
    flameSvg.style.visibility = g > 0 ? 'visible' : 'hidden';
    const H = 190 * g * breathe, W = 62 * g * (1 + 0.03 * Math.sin(t * 11.3));
    // A teardrop around a swaying centre line, its edges licking at different speeds.
    const shape = (h, w, k, ph) => {
      const L = [], R = [], N = 36;
      for (let j = 0; j <= N; j++) {
        const y = j / N;
        let r = y < 0.28 ? Math.sqrt(1 - Math.pow(1 - y / 0.28, 2)) : Math.pow(1 - (y - 0.28) / 0.72, 1.35);
        r *= w;
        const sway = (Math.sin(t * 3.1 + ph) * 0.5 + Math.sin(t * 5.3 + ph * 2) * 0.3) * 18 * k * y * y;
        const lick = Math.sin(y * 9 - t * 14 + ph) * 0.09 + Math.sin(y * 17 - t * 23 + ph) * 0.05;
        const lick2 = Math.sin(y * 8 - t * 12.5 + ph + 2) * 0.09 + Math.sin(y * 15 - t * 21 + ph + 1) * 0.05;
        L.push([sway - r * (1 + lick * y * 2.2), -y * h]);
        R.push([sway + r * (1 + lick2 * y * 2.2), -y * h]);
      }
      const pts = L.concat(R.reverse());
      return 'M' + pts.map((q) => q[0].toFixed(1) + ' ' + q[1].toFixed(1)).join('L') + 'Z';
    };
    $('f1').setAttribute('d', shape(H, W, 1, 0));
    $('f2').setAttribute('d', shape(H * 0.68, W * 0.66, 0.8, 1.3));
    $('f3').setAttribute('d', shape(H * 0.36, W * 0.36, 0.5, 2.1));
    $('fglow').setAttribute('r', 110 * g * (1 + 0.06 * Math.sin(t * 7)));
    $('fglow').style.opacity = 0.8 + 0.2 * Math.sin(t * 13);
    // The flash ring when it lights.
    const fl = seg(t, IGN, IGN + 0.4);
    $('flash').setAttribute('r', 10 + 120 * out(fl));
    $('flash').style.opacity = fl > 0 && fl < 1 ? 1 - fl : 0;
    // Embers: a burst when it lights, then a steady trickle rising and drifting.
    const em = [];
    const rnd = (k) => { const x = Math.sin(k * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
    for (let k = 0; k < 14; k++) {
      const a = (-Math.PI / 2) + (rnd(k) - 0.5) * 2.4, sp2 = 90 + rnd(k + 50) * 110, life = 0.55 + rnd(k + 9) * 0.3, age = t - IGN;
      if (age < 0 || age > life) continue;
      const q = age / life, x = Math.cos(a) * sp2 * age, y = -40 + Math.sin(a) * sp2 * age - 60 * age * age;
      em.push([x, y, 2.6 * (1 - q) + 0.6, 1 - q]);
    }
    if (t > IGN + 0.2)
      for (let k = 0; k < 40; k++) {
        const born = IGN + 0.2 + k * 0.07 + rnd(k + 200) * 0.05, life = 0.7 + rnd(k + 300) * 0.5, age = t - born;
        if (age < 0 || age > life) continue;
        const q = age / life;
        const x = (rnd(k + 400) - 0.5) * 50 + Math.sin(age * 6 + k) * 10, y = -H * 0.55 - age * (110 + rnd(k + 500) * 60);
        em.push([x, y, 2.2 * (1 - q) + 0.5, (1 - q) * 0.9]);
      }
    $('embers').innerHTML = em.map(([x, y, r, o]) => '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + r.toFixed(2) + '" fill="#ffd36a" opacity="' + o.toFixed(2) + '"/>').join('');
  }

  // 9: Your week, your way. Then the face again, and the name.
  const end = $('end');
  show(end, t >= 19.0);
  if (t >= 19.0) {
    const a = out(seg(t, 19.12, 19.35)), b = out(seg(t, 19.5, 19.75)), up = inout(seg(t, 20.5, 21.0));
    $('l1').style.top = lerp(370, 200, up) + (1 - a) * 30 + 'px'; $('l1').style.opacity = a;
    $('l2').style.top = lerp(446, 276, up) + (1 - b) * 30 + 'px'; $('l2').style.opacity = b;
    const lg = $('logo2'), head = lg.querySelector('.head'), feat = lg.querySelector('.feat');
    head.style.strokeDasharray = 260; head.style.strokeDashoffset = 260 * (1 - inout(seg(t, 20.5, 21.1)));
    feat.style.strokeDasharray = 120; feat.style.strokeDashoffset = 120 * (1 - inout(seg(t, 20.9, 21.3)));
    const br = out(seg(t, 21.0, 21.3)), so = out(seg(t, 21.5, 21.8));
    end.querySelector('.brand').style.opacity = br; end.querySelector('.brand').style.transform = 'translateY(' + (1 - br) * 16 + 'px)';
    end.querySelector('.soon').style.opacity = so;
  }
};
</script></body></html>`;
writeFileSync(`${DIR}/page.html`, html);

const mode = process.argv[2] || 'stills';
const browser = await chromium.launch({ executablePath: undefined });
const page = await browser.newPage({ viewport: { width: 540, height: 960 }, deviceScaleFactor: 2 });
await page.goto(`file://${DIR}/page.html`);
await page.evaluate(async () => {
  await document.fonts.ready;
  await Promise.all([...document.images].map((i) => i.decode().catch(() => {})));
});
const frameAt = async (t) => {
  await page.evaluate((t) => window.renderAt(t), t);
  return page.screenshot({ type: 'jpeg', quality: 92 });
};

if (mode === 'stills') {
  mkdirSync(`${DIR}/stills`, { recursive: true });
  for (const t of process.argv.slice(3).map(Number))
    writeFileSync(`${DIR}/stills/t${t.toFixed(2)}.jpg`, await frameAt(t));
} else {
  const outFile = process.argv[3] || `${DIR}/shavit-overview-silent.mp4`;
  const shots = [0, 2, 4, 7, 10, 13, 15, 17, 19, DUR];
  const parts = [];
  for (let k = 0; k < shots.length - 1; k++) {
    const tmp = `${DIR}/part-${k}.tmp.mp4`,
      fin = `${DIR}/part-${k}.mp4`;
    const ff = spawn(
      'ffmpeg',
      [
        '-y',
        '-v',
        'error',
        '-f',
        'image2pipe',
        '-framerate',
        String(FPS),
        '-i',
        '-',
        '-c:v',
        'libx264',
        '-preset',
        'veryfast',
        '-crf',
        '17',
        '-pix_fmt',
        'yuv420p',
        '-r',
        String(FPS),
        tmp,
      ],
      { stdio: ['pipe', 'inherit', 'inherit'] },
    );
    const done = new Promise((res, rej) =>
      ff.on('exit', (c) => (c === 0 ? res() : rej(new Error('ffmpeg ' + c)))),
    );
    for (let f = Math.round(shots[k] * FPS); f < Math.round(shots[k + 1] * FPS); f++) {
      const buf = await frameAt(f / FPS);
      if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
    }
    ff.stdin.end();
    await done;
    renameSync(tmp, fin);
    parts.push(fin);
  }
  writeFileSync(`${DIR}/parts.txt`, parts.map((p) => `file '${p}'`).join('\n'));
  execFileSync('ffmpeg', [
    '-y',
    '-v',
    'error',
    '-f',
    'concat',
    '-safe',
    '0',
    '-i',
    `${DIR}/parts.txt`,
    '-c',
    'copy',
    outFile,
  ]);
  console.log('wrote', outFile);
}
await browser.close();
