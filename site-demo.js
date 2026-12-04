// The website's small guided demo: tick off an example day, light the streak fire, try a look,
// add today's fit.
// Everything lives in memory: nothing is saved, and a reload starts over.
import { flame } from './flame.js';
import { THEMES } from './helper-model.js';
import { outfit } from './site-fits.js';

const ITEMS = [
  { id: 'work', name: 'School or work', note: 'The everyday stuff', time: '08:30' },
  { id: 'workout', name: 'Upper body', note: 'Today’s workout', time: '17:30' },
  { id: 'read', name: 'Read 10 pages', note: 'A little time for you', time: '20:00' },
  { id: 'wind', name: 'Wind down', note: 'Rest belongs here, too', time: '21:30' },
];
const START = { work: true, workout: false, read: false, wind: false };
const STREAK = 3;

export function mountSiteDemo(card, face, applyTheme) {
  let done = { ...START };
  let lookTried = false;
  let fitAdded = false;

  card.classList.add('site-demo');
  card.setAttribute('aria-label', 'Try Shavit: a guided example day');
  card.innerHTML = `<div class="example-heading"><div><p class="example-eyebrow">TRY IT · NOTHING IS SAVED</p><h2>A day with Shavit</h2></div><span class="fire demo-fire" id="demo-fire" role="img">${flame}<span id="demo-streak">${STREAK}</span></span></div><div class="example-week" aria-hidden="true">${['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => `<span class="${i === 1 ? 'example-current' : ''}">${d}<b${i === 1 ? ' id="demo-today"' : ''}>${i === 0 ? '✓' : i === 1 ? '●' : '○'}</b></span>`).join('')}</div><div class="example-progress"><span>Your schedule</span><div><strong id="demo-count"></strong><span id="demo-left"></span></div><div class="example-track"><i id="demo-bar"></i></div></div><div class="example-agenda">${ITEMS.map((it) => `<button type="button" class="example-item" data-demo-item="${it.id}" aria-pressed="false"><span class="example-check" aria-hidden="true"></span><div><b>${it.name}</b><small>${it.note}</small></div><span class="example-time">${it.time}</span></button>`).join('')}</div><div class="example-note demo-guide">${face}<div id="demo-guide" aria-live="polite"></div></div>`;

  const $ = (sel) => card.querySelector(sel);
  const step = () => {
    const all = ITEMS.every((it) => done[it.id]);
    if (!done.workout) return 1;
    if (!all) return 2;
    if (!lookTried) return 3;
    return fitAdded ? 5 : 4;
  };

  // Sunday is filled in; Monday (today) is the one to add; the rest of the week is still ahead.
  const fitStrip = () =>
    `<span class="demo-fits">${['S', 'M', 'T', 'W', 'T', 'F', 'S']
      .map((d, i) =>
        i === 0 || (i === 1 && fitAdded)
          ? `<span class="demo-fit${i === 1 ? ' pop' : ''}" title="${d}">${outfit(i)}</span>`
          : i === 1
            ? `<button type="button" class="demo-fit empty" data-demo-fit aria-label="Add today’s fit">+</button>`
            : `<span class="demo-fit later" aria-hidden="true">${d}</span>`,
      )
      .join('')}</span>`;

  function update(changed) {
    const count = ITEMS.filter((it) => done[it.id]).length;
    const s = step();
    card.querySelectorAll('[data-demo-item]').forEach((b) => {
      const on = done[b.dataset.demoItem];
      b.setAttribute('aria-pressed', String(on));
      const check = b.querySelector('.example-check');
      check.classList.toggle('checked', on);
      check.textContent = on ? '✓' : '';
      check.classList.toggle('pop', on && b.dataset.demoItem === changed);
      b.classList.toggle(
        'demo-hint',
        (s === 1 && b.dataset.demoItem === 'workout') || (s === 2 && !on),
      );
    });
    $('#demo-count').innerHTML = `${count} <small>done / ${ITEMS.length}</small>`;
    $('#demo-left').textContent =
      count === ITEMS.length ? 'All done' : `${ITEMS.length - count} left`;
    $('#demo-bar').style.width = `${(count / ITEMS.length) * 100}%`;
    $('#demo-today').textContent = count === ITEMS.length ? '✓' : '●';
    const lit = done.workout;
    const fire = $('#demo-fire');
    fire.classList.toggle('lit', lit);
    $('#demo-streak').textContent = String(lit ? STREAK + 1 : STREAK);
    fire.setAttribute(
      'aria-label',
      lit ? `${STREAK + 1}-day streak, today is logged` : `${STREAK}-day streak, not lit yet`,
    );

    const guide = $('#demo-guide');
    if (s === 1)
      guide.innerHTML = `<span class="demo-step">Step 1 of 4</span>Tap <b>Upper body</b> to log today’s workout.`;
    else if (s === 2)
      guide.innerHTML = `<span class="demo-step">Step 2 of 4</span>Your streak is burning. <b>Tick off the rest of your day.</b>`;
    else if (s === 3)
      guide.innerHTML = `<span class="demo-step">Step 3 of 4</span>Day done! Now <b>pick a look:</b><span class="demo-looks">${THEMES.map((t) => `<button type="button" data-demo-look="${t.id}">${t.name.split(' ')[0]}</button>`).join('')}</span>`;
    else if (s === 4)
      guide.innerHTML = `<span class="demo-step">Step 4 of 4</span>Nice look. One more: <b>add today’s fit.</b>${fitStrip()}`;
    else
      guide.innerHTML = `${fitStrip()}Your week in fits is growing. That’s Shavit. <b>Coming soon to iPhone.</b><button type="button" class="demo-restart" id="demo-restart">Start over</button>`;
  }

  card.addEventListener('click', (e) => {
    const item = e.target.closest('[data-demo-item]');
    if (item) {
      const id = item.dataset.demoItem;
      done[id] = !done[id];
      update(id);
      return;
    }
    const look = e.target.closest('[data-demo-look]');
    if (look) {
      applyTheme(look.dataset.demoLook);
      lookTried = true;
      update();
      $('[data-demo-fit]')?.focus();
      return;
    }
    if (e.target.closest('[data-demo-fit]')) {
      fitAdded = true;
      update();
      $('#demo-restart')?.focus();
      return;
    }
    if (e.target.closest('#demo-restart')) {
      done = { ...START };
      lookTried = false;
      fitAdded = false;
      update();
      card.querySelector('[data-demo-item="workout"]').focus();
    }
  });
  // Trying a look with the switcher at the top also counts, once the day is done.
  document.querySelectorAll('[data-site-theme]').forEach((b) =>
    b.addEventListener('click', () => {
      if (step() === 3) {
        lookTried = true;
        update();
      }
    }),
  );
  update();
}
