// Small celebrations, the same moves as Shavit's videos: the fire lighting up, a day done.
// They draw on top of the app (outside #app, so a re-render never cuts them off), never block a
// tap (pointer-events: none), and are skipped entirely when the iPhone's Reduce Motion is on.
import { flame } from './flame.js';

const reduced = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
let busyUntil = 0;

function layer(className, ms) {
  const el = document.createElement('div');
  el.className = `celebrate ${className}`;
  el.setAttribute('aria-hidden', 'true');
  document.body.append(el);
  setTimeout(() => el.classList.add('out'), ms - 350);
  setTimeout(() => el.remove(), ms);
  return el;
}

function confetti(into, count = 36) {
  for (let i = 0; i < count; i++) {
    const c = document.createElement('i');
    const a = (i / count) * Math.PI * 2;
    c.style.setProperty('--x', `${Math.round(Math.cos(a) * (110 + (i % 5) * 28))}px`);
    c.style.setProperty('--y', `${Math.round(Math.sin(a) * (150 + (i % 4) * 36))}px`);
    c.style.setProperty('--r', `${i * 40}deg`);
    if (i % 3 === 0) c.className = 'alt';
    into.append(c);
  }
}

// Logging a workout lit today's fire: a big glowing fire, a ring, confetti, the streak counting up.
export function celebrateFire(streak, countUp = true) {
  if (reduced()) return;
  const ms = 1900;
  busyUntil = Date.now() + ms;
  const el = layer('celebrate-fire', ms);
  el.innerHTML = `<div class="celebrate-dim"></div><div class="celebrate-center"><span class="celebrate-ring"></span><span class="celebrate-flame">${flame}</span><b class="celebrate-streak">${countUp ? Math.max(streak - 1, 0) : streak}</b><small>day streak</small><div class="celebrate-confetti"></div></div>`;
  confetti(el.querySelector('.celebrate-confetti'));
  if (countUp)
    setTimeout(() => {
      const n = el.querySelector('.celebrate-streak');
      n.textContent = String(streak);
      n.classList.add('bump');
    }, 650);
}

// Every workout of the day is done: a confetti burst from the top. Waits for the fire if it is showing.
export function celebrateDay() {
  if (reduced()) return;
  const wait = Math.max(0, busyUntil - Date.now());
  setTimeout(() => {
    const el = layer('celebrate-day', 1600);
    el.innerHTML =
      '<p class="celebrate-daytext">Day <em>done.</em></p><div class="celebrate-confetti"></div>';
    confetti(el.querySelector('.celebrate-confetti'), 44);
  }, wait);
}

// A checkbox that was just ticked gets a short pop. Re-rendered screens replace the element, so
// remember which one it was and pop the new one too.
let lastTick = null;
export function watchTicks(root = document) {
  root.addEventListener(
    'change',
    (e) => {
      const box = e.target;
      if (!(box instanceof HTMLInputElement) || box.type !== 'checkbox' || !box.checked) return;
      const attr = ['data-task', 'data-done'].find((a) => box.hasAttribute(a));
      lastTick = attr ? { attr, value: box.getAttribute(attr), at: Date.now() } : null;
      pop(box);
    },
    true,
  );
}
export function popTicked() {
  if (!lastTick || Date.now() - lastTick.at > 1500) return;
  const box = [...document.querySelectorAll(`[${lastTick.attr}]`)].find(
    (b) => b.getAttribute(lastTick.attr) === lastTick.value,
  );
  if (box) pop(box);
  lastTick = null;
}
function pop(box) {
  if (reduced()) return;
  box.classList.remove('pop');
  void box.offsetWidth; // restart the animation
  box.classList.add('pop');
}

// Switching looks: cross-fade the colours.
export function fadeTheme(change) {
  if (reduced()) return change();
  if (document.startViewTransition) return document.startViewTransition(change);
  document.documentElement.classList.add('theme-fade');
  const done = change();
  setTimeout(() => document.documentElement.classList.remove('theme-fade'), 450);
  return done;
}
