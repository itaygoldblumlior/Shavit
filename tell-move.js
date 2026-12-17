// "Tell Shavit…" step 2: move a task, an event or a workout by typing one sentence.
// "move dentist to tuesday at 10", "push call mom to tomorrow", "move next week's leg day to monday at 15:00".
// Nothing changes until the person taps Move on the card.
import { parseTell } from './tell-shavit.js';
import {
  activitiesOn,
  dateKey,
  localDate,
  shiftDate,
  tasksOn,
  sessionKey,
  moveWorkout,
  moveWorkoutEveryWeek,
  retimeWorkoutEveryWeek,
  activityTime,
  uid,
} from './helper-model.js';

const FILLER = new Set(
  'the my a an of his her our to workout workouts day days training train session sesh gym class lesson thing appointment'.split(
    ' ',
  ),
);
const words = (text) =>
  String(text || '')
    .toLowerCase()
    .replace(/[’']s\b/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => (w.length > 3 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w));

// How well an item's name fits what was typed: share of the typed words found in the name.
export function nameScore(query, name) {
  const q = words(query),
    n = new Set(words(name)),
    key = q.filter((w) => !FILLER.has(w));
  const wanted = key.length ? key : q;
  if (!wanted.length) return 0;
  return wanted.filter((w) => n.has(w)).length / wanted.length;
}

const MOVE_RE =
  /^\s*(?:(?:hey|hi|ok|okay)\s+)?(?:shavit\s*,?\s*)?(?:(?:can you|could you|please|pls)\s+)*(move|push|reschedule|shift|change|bring)\b\s*(?:back\s+|forward\s+)?(.*)$/i;

// Reads a move sentence. Returns null when the sentence isn't a move.
export function parseMove(input, today) {
  const m = String(input || '')
    .replace(/[’]/g, "'")
    .match(MOVE_RE);
  if (!m) return null;
  const rest = m[2].replace(/\s+(for me|please|pls|thanks)\s*$/i, '').trim();
  // The last " to " (or " for ") splits what to move from where it goes.
  const split = rest.match(/^(.*)\s(?:to|for|until|till)\s(.+)$/i);
  if (!split) return { query: rest, missing: 'where' };
  const what = parseTell(split[1], today),
    where = parseTell(`x ${split[2]}`, today);
  return {
    query: what.name.toLowerCase(),
    from: what.dated ? { date: what.date, week: Boolean(what.week) } : null,
    to: {
      date: where.dated ? where.date : '',
      weekday: where.weekday ?? null,
      time: where.time || '',
    },
    missing: !where.dated && !where.time ? 'where' : what.name ? '' : 'what',
  };
}

const weekStart = (key) => shiftDate(key, -localDate(key).getDay());

// Every upcoming occurrence (tasks, events, workouts) whose name fits, best fit first.
export function findMatches(state, move, today = dateKey(), days = 60) {
  let dates;
  if (move.from?.week) {
    const start = weekStart(move.from.date);
    dates = Array.from({ length: 7 }, (_, i) => shiftDate(start, i)).filter((d) => d >= today);
  } else if (move.from) dates = [move.from.date];
  else dates = Array.from({ length: days }, (_, i) => shiftDate(today, i));
  const found = [];
  for (const date of dates) {
    for (const t of tasksOn(state, date)) {
      if (t.calendarOrigin || (t.done ?? []).includes(date)) continue;
      const score = nameScore(move.query, t.name);
      if (score >= 0.5)
        found.push({
          kind: t.kind === 'event' ? 'event' : 'task',
          id: t.id,
          name: t.name,
          date,
          time: t.time || '',
          repeats: !t.date,
          score,
        });
    }
    for (const a of activitiesOn(state, date)) {
      if (state.sessions?.[sessionKey(date, a.id)]?.completed) continue;
      const score = nameScore(move.query, a.name);
      if (score >= 0.5)
        found.push({
          kind: 'workout',
          id: a.id,
          name: a.name,
          date,
          time: activityTime(state, a)?.time ?? '',
          repeats: (state.schedule?.[localDate(date).getDay()] ?? []).some((x) => x.id === a.id),
          score,
        });
    }
  }
  // Best fit first, then soonest. One line per item: its next occurrence.
  found.sort((a, b) => b.score - a.score || a.date.localeCompare(b.date));
  const seen = new Set();
  return found.filter((f) => (seen.has(f.kind + f.id) ? false : seen.add(f.kind + f.id)));
}

// Where the item lands. A bare weekday ("to monday") means that day in the item's own week,
// or the week after if that day has already passed.
export function destination(item, to, today = dateKey()) {
  let date = to.date || item.date;
  if (to.date && to.weekday !== null && to.weekday !== undefined) {
    date = shiftDate(weekStart(item.date), to.weekday);
    if (date < today) date = shiftDate(date, 7);
  }
  return { date, time: to.time || item.time };
}

// Applies a move to state. `everyWeek` moves a repeating item for every week from then on.
export function applyMove(state, item, dest, everyWeek = false, today = dateKey()) {
  if (dest.date < today) throw new Error('That’s in the past. Pick today or later.');
  if (dest.date === item.date && dest.time === item.time) throw new Error('It’s already then.');
  if (item.kind === 'workout') {
    if (everyWeek && item.repeats) {
      let id = item.id;
      if (
        dest.date !== item.date &&
        localDate(dest.date).getDay() !== localDate(item.date).getDay()
      )
        id = moveWorkoutEveryWeek(state, item.date, item.id, dest.date, today).id;
      if (dest.time && dest.time !== item.time)
        retimeWorkoutEveryWeek(state, dest.date, id, dest.time, today);
      return;
    }
    let id = item.id;
    if (dest.date !== item.date)
      id = moveWorkout(state, item.date, dest.date, item.id, 'alongside', null, today).id;
    if (dest.time && dest.time !== item.time) {
      if (!state.dayPlans[dest.date])
        state.dayPlans[dest.date] = structuredClone(activitiesOn(state, dest.date));
      const a = state.dayPlans[dest.date].find((x) => x.id === id);
      a.time = dest.time;
      a.duration = activityTime(state, a)?.duration ?? a.duration ?? 60;
    }
    return;
  }
  const t = state.tasks.find((x) => x.id === item.id);
  if (!t) throw new Error('I can’t find it anymore.');
  if (!item.repeats) {
    Object.assign(t, { date: dest.date, time: dest.time, reminderAddedAt: Date.now() });
    return;
  }
  if (everyWeek) {
    const fromDay = localDate(item.date).getDay(),
      toDay = localDate(dest.date).getDay();
    // Past weeks keep the old day and time: they end here, and a copy carries on from the new date.
    const copy = {
      ...structuredClone(t),
      id: uid(),
      days: [...new Set(t.days.map((d) => (d === fromDay ? toDay : d)))].sort(),
      time: dest.time,
      start: dest.date < item.date ? dest.date : item.date,
      done: [],
      reminderAddedAt: Date.now(),
    };
    t.until = shiftDate(copy.start, -1);
    state.tasks = [...state.tasks, copy];
    return;
  }
  // Just this once: skip that date, and add a one-time copy on the new one.
  t.excludedDates = [...new Set([...(t.excludedDates ?? []), item.date])];
  // eslint-disable-next-line no-unused-vars
  const { until, ...rest } = structuredClone(t);
  state.tasks = [
    ...state.tasks,
    {
      ...rest,
      id: uid(),
      days: [],
      date: dest.date,
      time: dest.time,
      start: dest.date,
      done: [],
      excludedDates: [],
      reminderAddedAt: Date.now(),
    },
  ];
}
