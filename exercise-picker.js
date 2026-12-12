// The exercise picker: a pop-down under a name box. Your own exercises first, then matches from
// the exercise library (photo + the muscle it works). Tap one to fill the box; typing your own
// name still works. Used by Add exercise, Swap exercise and the Workouts search.
import { loadExercises, searchExercises, tokens, photoUrl } from './exercise-db.js';

const esc = (s) =>
  String(s ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
const cap = (s) => String(s ?? '').replace(/^./, (c) => c.toUpperCase());

/** Does a saved name match what was typed? Every typed word must start a word in the name. */
export const savedMatches = (query, name) => {
  const want = tokens(query);
  if (!want.length) return false;
  const have = tokens(name);
  return want.every((w) => have.some((h) => h.startsWith(w)));
};

/**
 * What the pop-down lists for a query: your saved exercises first (up to 4), then library
 * exercises (up to `limit` in all), skipping library names you already have.
 */
export function pickerResults(query, saved, library, limit = 8) {
  if (!String(query).trim()) return [];
  const mine = saved.filter((n) => savedMatches(query, n)).slice(0, 4);
  const taken = new Set(mine.map((n) => n.trim().toLowerCase()));
  // Simplest names first (fewer words), beginner-friendly ahead on ties
  const lib = (library ? searchExercises(query, library, 200) : [])
    .map((e, i) => [e, tokens(e.name).length + (e.level === 'beginner' ? 0 : 0.5) + i / 1e4])
    .sort((a, b) => a[1] - b[1])
    .map(([e]) => e);
  return [
    ...mine.map((name) => ({ name, saved: true })),
    ...lib
      .filter((e) => !taken.has(e.name.trim().toLowerCase()))
      .slice(0, Math.max(0, limit - mine.length))
      .map((e) => ({ name: e.name, entry: e })),
  ];
}

const row = (r, i) =>
  `<button type="button" role="option" class="picker-row" id="picker-opt-${i}" data-pick="${i}">${
    r.entry && r.entry.photos
      ? `<img src="${photoUrl(r.entry, 0)}" alt="" loading="lazy">`
      : `<span class="picker-dot" aria-hidden="true">${esc(r.name.slice(0, 1).toUpperCase())}</span>`
  }<span class="grow"><b>${esc(r.name)}</b><small>${
    r.saved ? 'Yours' : esc(cap(r.entry?.primary?.[0] ?? r.entry?.equipment ?? ''))
  }</small></span></button>`;

/**
 * Turns a text input into a picker. `saved()` returns your own exercise names; `onPick(name,
 * entry)` runs after a tap (entry is the library entry, or undefined for your own names).
 * `fill: false` keeps the box as a search box (the Workouts search uses that).
 */
export function attachPicker(input, { saved, onPick = () => {}, fill = true } = {}) {
  if (!input || input.dataset.picker) return;
  input.dataset.picker = '1';
  input.setAttribute('autocomplete', 'off');
  input.removeAttribute('list');
  input.setAttribute('role', 'combobox');
  input.setAttribute('aria-autocomplete', 'list');
  input.setAttribute('aria-expanded', 'false');
  const list = document.createElement('div');
  list.className = 'picker-list';
  list.setAttribute('role', 'listbox');
  list.id = (input.id || 'picker') + '-options';
  list.hidden = true;
  input.setAttribute('aria-controls', list.id);
  (input.closest('label') ?? input).after(list);
  let library = null,
    results = [];
  loadExercises()
    .then((l) => {
      library = l;
      if (document.activeElement === input) draw();
    })
    .catch(() => {}); // the library is optional: your own names still show
  const close = () => {
    list.hidden = true;
    input.setAttribute('aria-expanded', 'false');
  };
  const draw = () => {
    results = pickerResults(input.value, saved(), library);
    list.innerHTML = results.map(row).join('');
    list.hidden = !results.length;
    input.setAttribute('aria-expanded', String(!list.hidden));
  };
  const pick = (i) => {
    const r = results[i];
    if (!r) return;
    if (fill) input.value = r.name;
    close();
    onPick(r.name, r.entry);
  };
  input.addEventListener('input', draw);
  input.addEventListener('focus', () => input.value.trim() && draw());
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !list.hidden) {
      e.preventDefault();
      e.stopPropagation();
      close();
    }
  });
  // pointerdown keeps the box focused so the tap lands before blur closes the list
  list.addEventListener('pointerdown', (e) => e.preventDefault());
  list.addEventListener('click', (e) => {
    const b = e.target.closest('[data-pick]');
    if (b) pick(Number(b.dataset.pick));
  });
  input.addEventListener('blur', () => setTimeout(close, 150));
}
