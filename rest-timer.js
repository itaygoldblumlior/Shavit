// Rest timer between sets. A bar above the tab bar, outside the re-rendered screen,
// so it keeps counting while the workout updates. It counts from a fixed end time,
// so it is right again when the app comes back from the background.
import { successFeel, selectFeel } from './native.js';

const CHOICES = [60, 90, 120, 180];
let endsAt = 0,
  tick = null,
  label = '',
  onDefault = () => {};

const fmt = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
function bar() {
  let el = document.getElementById('rest-bar');
  if (!el) {
    el = document.createElement('section');
    el.id = 'rest-bar';
    el.className = 'rest-bar';
    el.setAttribute('aria-label', 'Rest timer');
    el.hidden = true;
    document.body.append(el);
  }
  return el;
}
function draw() {
  const el = bar(),
    left = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
  if (left === 0) return finish();
  el.innerHTML = `<div class="rest-info"><small>REST</small><button class="rest-time" id="rest-time" aria-label="${fmt(left)} left. Change the rest length">${fmt(left)}</button>${label ? `<span class="rest-next">Next: ${label}</span>` : ''}</div><button class="rest-btn" id="rest-plus" aria-label="Add 15 seconds">+15s</button><button class="rest-btn" id="rest-skip">Skip</button><div class="rest-choices" id="rest-choices" hidden role="group" aria-label="Rest length">${CHOICES.map((s) => `<button class="rest-btn" data-rest="${s}">${fmt(s)}</button>`).join('')}</div>`;
  el.querySelector('#rest-plus').onclick = () => {
    endsAt += 15000;
    draw();
  };
  el.querySelector('#rest-skip').onclick = stopRest;
  el.querySelector('#rest-time').onclick = () => {
    clearInterval(tick); // keep the choices open while picking
    el.querySelector('#rest-choices').hidden = false;
  };
  el.querySelectorAll('[data-rest]').forEach(
    (b) =>
      (b.onclick = () => {
        const s = Number(b.dataset.rest);
        selectFeel();
        onDefault(s);
        startRest(s, label);
      }),
  );
}
function finish() {
  clearInterval(tick);
  tick = null;
  successFeel();
  const el = bar();
  el.innerHTML = `<div class="rest-info"><small>REST DONE</small><strong>${label ? 'Next: ' + label : 'Go again.'}</strong></div><button class="rest-btn" id="rest-skip">OK</button>`;
  el.querySelector('#rest-skip').onclick = stopRest;
  setTimeout(() => {
    if (!tick) stopRest();
  }, 4000);
}
export function startRest(seconds, nextLabel = '', setDefault) {
  if (setDefault) onDefault = setDefault;
  label = nextLabel;
  endsAt = Date.now() + seconds * 1000;
  clearInterval(tick);
  tick = setInterval(draw, 250);
  bar().hidden = false;
  draw();
}
export function stopRest() {
  clearInterval(tick);
  tick = null;
  endsAt = 0;
  const el = document.getElementById('rest-bar');
  if (el) {
    el.hidden = true;
    el.innerHTML = '';
  }
}
export const restRunning = () => !!tick;
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && tick) draw();
});
