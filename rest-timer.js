// Rest timer between sets. A bar above the tab bar, outside the re-rendered screen, so it
// keeps counting while the workout updates. It counts from a fixed end time, so it is right
// again when the app comes back from the background. On the iPhone a notification is
// scheduled for the end, so it arrives even when the phone is locked.
import { LocalNotifications } from '@capacitor/local-notifications';
import { successFeel, selectFeel, tapFeel } from './native.js';
import { isNative } from './helper-store.js';

const CHOICES = [60, 90, 120, 180],
  NOTE_ID = 9100;
let endsAt = 0,
  pausedLeft = null, // ms left while paused
  tick = null,
  label = '',
  defaultSeconds = 120,
  noted = false,
  onDefault = () => {},
  onOpen = null; // back to the workout the rest belongs to

const fmt = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const secondsLeft = () => Math.max(0, Math.ceil((pausedLeft ?? endsAt - Date.now()) / 1000));

async function scheduleNote() {
  if (!isNative) return;
  try {
    await cancelNote();
    const p = await LocalNotifications.checkPermissions();
    const ok =
      p.display === 'granted' ||
      (p.display === 'prompt' &&
        (await LocalNotifications.requestPermissions()).display === 'granted');
    if (!ok || pausedLeft !== null || !endsAt) return;
    await LocalNotifications.schedule({
      notifications: [
        {
          id: NOTE_ID,
          title: 'Rest done ☺',
          body: label ? `Next: ${label}` : 'Time for your next set.',
          schedule: { at: new Date(endsAt) },
          sound: 'default',
        },
      ],
    });
    noted = true;
  } catch {
    /* no notification: the in-app timer still works */
  }
}
async function cancelNote() {
  if (!isNative || !noted) return;
  noted = false;
  try {
    await LocalNotifications.cancel({ notifications: [{ id: NOTE_ID }] });
  } catch {}
}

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
// Built once per state change; each tick only updates the numbers, so taps are never lost.
function build() {
  const el = bar(),
    paused = pausedLeft !== null;
  el.innerHTML = `<button type="button" class="rest-info" id="rest-open" aria-label="Back to the workout. ${paused ? 'Paused' : 'Rest'}"><small id="rest-state">${paused ? 'PAUSED' : 'REST'}</small><span class="rest-time" id="rest-time" role="timer">${fmt(secondsLeft())}</span>${label ? `<span class="rest-next">Next: ${label}</span>` : ''}</button><button class="rest-btn rest-pause" id="rest-pause" aria-label="${paused ? 'Resume rest' : 'Pause rest'}">${paused ? '▶' : '❚❚'}</button><button class="rest-btn" id="rest-plus" aria-label="Add 15 seconds">+15s</button><button class="rest-btn" id="rest-skip">Skip</button><button class="rest-default" id="rest-default" aria-expanded="false">Default ${fmt(defaultSeconds)} ▾</button><div class="rest-choices" id="rest-choices" hidden role="group" aria-label="Default rest length">${CHOICES.map((s) => `<button class="rest-btn" data-rest="${s}" aria-pressed="${s === defaultSeconds}">${fmt(s)}</button>`).join('')}</div>`;
  el.querySelector('#rest-open').onclick = () => onOpen?.();
  el.querySelector('#rest-pause').onclick = () => (pausedLeft === null ? pause() : resume());
  el.querySelector('#rest-plus').onclick = () => {
    if (pausedLeft !== null) pausedLeft += 15000;
    else {
      endsAt += 15000;
      scheduleNote();
    }
    update();
  };
  el.querySelector('#rest-skip').onclick = stopRest;
  el.querySelector('#rest-default').onclick = (e) => {
    const list = el.querySelector('#rest-choices');
    list.hidden = !list.hidden;
    e.currentTarget.setAttribute('aria-expanded', String(!list.hidden));
  };
  el.querySelectorAll('[data-rest]').forEach(
    (b) =>
      (b.onclick = () => {
        selectFeel();
        defaultSeconds = Number(b.dataset.rest);
        onDefault(defaultSeconds);
        startRest(defaultSeconds, label);
      }),
  );
}
function update() {
  const left = secondsLeft();
  const time = document.getElementById('rest-time');
  if (time) time.textContent = fmt(left);
  if (pausedLeft !== null) return;
  // Looking at the app at the end: the bar and the buzz are enough, no banner on top.
  if (left <= 1 && noted && document.visibilityState === 'visible') cancelNote();
  if (left === 0) finish();
}
function pause() {
  tapFeel();
  pausedLeft = Math.max(0, endsAt - Date.now());
  clearInterval(tick);
  tick = null;
  cancelNote();
  build();
}
function resume() {
  tapFeel();
  endsAt = Date.now() + pausedLeft;
  pausedLeft = null;
  run();
  build();
  scheduleNote();
}
function run() {
  clearInterval(tick);
  tick = setInterval(update, 250);
}
function finish() {
  clearInterval(tick);
  tick = null;
  endsAt = 0;
  successFeel();
  const el = bar();
  el.innerHTML = `<div class="rest-info"><small>REST DONE</small><strong>${label ? 'Next: ' + label : 'Go again.'}</strong></div><button class="rest-btn" id="rest-skip">OK</button>`;
  el.querySelector('#rest-skip').onclick = stopRest;
  setTimeout(() => {
    if (!tick && pausedLeft === null && !endsAt) stopRest();
  }, 4000);
}
export function startRest(seconds, nextLabel = '', setDefault, open) {
  if (setDefault) onDefault = setDefault;
  if (open) onOpen = open;
  defaultSeconds = seconds;
  label = nextLabel;
  pausedLeft = null;
  endsAt = Date.now() + seconds * 1000;
  run();
  bar().hidden = false;
  build();
  scheduleNote();
}
export function stopRest() {
  clearInterval(tick);
  tick = null;
  endsAt = 0;
  pausedLeft = null;
  cancelNote();
  const el = document.getElementById('rest-bar');
  if (el) {
    el.hidden = true;
    el.innerHTML = '';
  }
}
export const restActive = () => !!tick || pausedLeft !== null;
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && tick) update();
});
