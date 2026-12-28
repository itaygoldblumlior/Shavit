// "Talk to Shavit": take things off your days. "remove all my runs for the next two weeks",
// "cancel dentist tomorrow", "skip gym this week". Nothing changes until you say Yes.
import { nameScore } from './tell-move.js';
import { parseTell } from './tell-shavit.js';
import {
  activitiesOn,
  tasksOn,
  sessionKey,
  shiftDate,
  localDate,
  activityTime,
  removeWorkoutFromDay,
} from './helper-model.js';

const VERB =
  /\b(remove|delete|cancel|clear|drop|skip|scrap|get rid of|take off|take out|erase|wipe)\b/i;
const NUM = {
  a: 1,
  an: 1,
  one: 1,
  two: 2,
  couple: 2,
  few: 3,
  'a couple of': 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
};
const DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
const DAY = '(sun|mon|tue|tues|wed|thu|thur|thurs|fri|sat)(?:day|nesday|sday|rsday|urday)?';
const count = (w) => (/^\d+$/.test(w) ? Number(w) : NUM[w.toLowerCase()]);

// The days the sentence means, as [first, last] (inclusive), and the sentence without them.
function rangeOf(text, today) {
  const t = text.toLowerCase();
  const sat = (d) => shiftDate(d, 6 - localDate(d).getDay());
  let m;
  if (
    (m = t.match(
      /\b(?:for |in |over |during )?(?:the )?(?:next|coming|upcoming)\s+(\d+|a couple of|couple|few|an?|one|two|three|four|five|six|seven|eight)\s+(days?|weeks?)\b/,
    ))
  ) {
    const n = count(m[1] ?? '1') ?? 1,
      days = /week/.test(m[2]) ? n * 7 : n;
    return { from: today, to: shiftDate(today, days - 1), rest: t.replace(m[0], ' ') };
  }
  if ((m = t.match(/\b(?:for |in )?next week\b/))) {
    const from = shiftDate(sat(today), 1);
    return { from, to: sat(from), rest: t.replace(m[0], ' ') };
  }
  if ((m = t.match(/\b(?:for |in )?this week(?:end)?\b/))) {
    const end = sat(today),
      weekend = m[0].endsWith('end');
    return {
      from: weekend ? (shiftDate(end, -1) > today ? shiftDate(end, -1) : today) : today,
      to: end,
      rest: t.replace(m[0], ' '),
    };
  }
  if ((m = t.match(/\b(?:for |on )?today\b/)))
    return { from: today, to: today, rest: t.replace(m[0], ' ') };
  if ((m = t.match(/\b(?:for |on )?tomorrow\b/))) {
    const d = shiftDate(today, 1);
    return { from: d, to: d, rest: t.replace(m[0], ' ') };
  }
  if ((m = t.match(new RegExp(`\\b(?:on |for |this |next )*${DAY}\\b`)))) {
    const wd = DAYS.findIndex((d) => d.startsWith(m[1].slice(0, 3)));
    let d = shiftDate(today, (wd - localDate(today).getDay() + 7) % 7);
    if (/\bnext\b/.test(m[0]) && d === today) d = shiftDate(d, 7);
    return { from: d, to: d, rest: t.replace(m[0], ' ') };
  }
  return null;
}

// What kind of thing: "runs" means every run, "workouts" every workout, otherwise by name.
function matcher(what) {
  const w = what.trim();
  if (/^(runs?|running|jogs?|jogging)$/.test(w)) return { kinds: ['run'], label: 'run' };
  if (/^(cardio|treadmill|stairmaster)( sessions?)?$/.test(w))
    return { kinds: ['cardio'], label: 'cardio session' };
  if (/^(workouts?|training|trainings|gym|gym sessions?|sessions?|lifts?|lifting)$/.test(w))
    return { kinds: ['lift', 'run', 'cardio'], label: 'workout' };
  return { name: w };
}

/**
 * Reads a remove request. Returns null when the sentence isn't one, otherwise
 * { what, from, to, items } where items are the upcoming things it would take off.
 */
export function parseRemove(state, text, today) {
  const clean = String(text || '').replace(/[’]/g, "'");
  const v = clean.match(VERB);
  if (!v) return null;
  let after = clean.slice(v.index + v[0].length);
  const range = rangeOf(after, today);
  const all = /\b(all|every|each|any)\b/i.test(after);
  let what = (range ? range.rest : after.toLowerCase())
    .replace(
      /\b(all|every|each|any|of|my|the|for|from|in|on|please|pls|for me|thanks|that|those|these|i have|planned|scheduled|coming up|upcoming)\b/g,
      ' ',
    )
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!what) return null;
  const m = matcher(what),
    from = range?.from ?? today,
    // No days named: just the next one, or the next four weeks for "all my runs".
    to = range?.to ?? shiftDate(today, all ? 27 : 59),
    items = [];
  for (let d = from; d <= to; d = shiftDate(d, 1)) {
    for (const a of activitiesOn(state, d)) {
      if (state.sessions?.[sessionKey(d, a.id)]?.completed) continue;
      const fits = m.kinds ? m.kinds.includes(a.type) : nameScore(m.name, a.name) >= 0.5;
      if (fits)
        items.push({
          kind: 'workout',
          id: a.id,
          name: a.name,
          date: d,
          time: activityTime(state, a)?.time ?? '',
        });
    }
    if (!m.kinds)
      for (const t of tasksOn(state, d)) {
        if (t.calendarOrigin || (t.done ?? []).includes(d)) continue;
        if (nameScore(m.name, t.name) >= 0.5)
          items.push({
            kind: t.kind === 'event' ? 'event' : 'task',
            id: t.id,
            name: t.name,
            date: d,
            time: t.time || '',
            repeats: !t.date,
          });
      }
  }
  items.sort(
    (a, b) => a.date.localeCompare(b.date) || (a.time || '99').localeCompare(b.time || '99'),
  );
  return {
    what: m.label ?? what,
    from,
    to,
    items: range || all ? items.slice(0, 40) : items.slice(0, 1),
  };
}

/** Takes the items off their days. Weekly plans stay; only these days change. */
export function applyRemove(state, items) {
  for (const it of items) {
    if (it.kind === 'workout') {
      try {
        removeWorkoutFromDay(state, it.date, it.id);
      } catch {
        /* already gone or finished: leave it */
      }
      continue;
    }
    const t = state.tasks.find((x) => x.id === it.id);
    if (!t) continue;
    if (t.date) state.tasks = state.tasks.filter((x) => x.id !== it.id);
    else t.excludedDates = [...new Set([...(t.excludedDates ?? []), it.date])];
  }
}

const WORKOUT_WORDS = /\b(workout|gym|training|session|lift|lifting|run|running)\b/i;
const words = (t) =>
  String(t || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);

/**
 * "make sure my workout tomorrow is at 2 PM", "put legs at 14:00", "legs tuesday at 14:00" when
 * Legs is already there: a new time for something you already have, not a new thing.
 * Returns { item, dest } for applyMove, or null.
 */
export function findRetime(state, text, today, day = today, { loose = true } = {}) {
  const p = parseTell(text, today, day);
  if (!p.time) return null;
  const said = new Set(words(text));
  // "my workout" only counts as the workout that day when it's clearly about yours.
  const general =
    loose &&
    WORKOUT_WORDS.test(text) &&
    /\b(my|make sure|change|switch|reschedule|push|move)\b/i.test(text);
  const fits = (name, isWorkout) => {
    const w = words(name);
    return (w.length && w.every((x) => said.has(x))) || (isWorkout && general);
  };
  const dates = p.dated ? [p.date] : Array.from({ length: 7 }, (_, i) => shiftDate(day, i));
  for (const d of dates) {
    if (d < today) continue;
    const found = [];
    for (const a of activitiesOn(state, d)) {
      if (state.sessions?.[sessionKey(d, a.id)]?.completed) continue;
      if (fits(a.name, true))
        found.push({
          kind: 'workout',
          id: a.id,
          name: a.name,
          date: d,
          time: activityTime(state, a)?.time ?? '',
          repeats: (state.schedule?.[localDate(d).getDay()] ?? []).some((x) => x.id === a.id),
        });
    }
    for (const t of tasksOn(state, d)) {
      if (t.calendarOrigin || (t.done ?? []).includes(d)) continue;
      if (fits(t.name, false))
        found.push({
          kind: t.kind === 'event' ? 'event' : 'task',
          id: t.id,
          name: t.name,
          date: d,
          time: t.time || '',
          repeats: !t.date,
        });
    }
    // Only when it's clear which one: a name said outright wins over "my workout".
    const named = found.filter((f) => words(f.name).every((x) => said.has(x)));
    const pick = named.length === 1 ? named[0] : found.length === 1 ? found[0] : null;
    if (pick) return pick.time === p.time ? null : { item: pick, dest: { date: d, time: p.time } };
    if (found.length) return null;
  }
  return null;
}
