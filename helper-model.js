// Lifting, a run, or a cardio session on a gym machine (treadmill, StairMaster).
export const WORKOUT_TYPES = ['lift', 'run', 'cardio'];
export const CARDIO_MACHINES = ['Treadmill', 'StairMaster'];
export const weekdays = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];
export const uid = () => crypto.randomUUID();
export function dateKey(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}
export const localDate = (key) => new Date(key + 'T12:00:00');
export function shiftDate(key, days) {
  const d = localDate(key);
  d.setDate(d.getDate() + days);
  return dateKey(d);
}
export function emptyState() {
  return {
    version: 2,
    onboarded: false,
    start: dateKey(),
    schedule: Array.from({ length: 7 }, () => []),
    dayPlans: {},
    templates: [],
    sessions: {},
    tasks: [],
    reminder: false,
  };
}
export const THEMES = [
  { id: 'midnight', name: 'Midnight notebook', note: 'Navy, cream and soft blue' },
  { id: 'paper', name: 'Paper journal', note: 'Light paper, navy ink, orange' },
  { id: 'coach', name: 'Night coach', note: 'Black and lime, bold' },
];
export const themeOf = (state) =>
  THEMES.some((t) => t.id === state?.theme) ? state.theme : 'midnight';
export const sessionKey = (date, id) => date + '|' + id;
export function migrateState(value) {
  if (!value || value.version === 2) return value;
  if (value.version !== 1) throw new Error('Unsupported backup version.');
  const state = structuredClone(value);
  state.version = 2;
  state.dayPlans = {};
  const activity = (name) => ({
    id: 'legacy-' + name.toLowerCase().replace(/[^a-z0-9]/g, '-'),
    name,
    type: 'lift',
  });
  state.schedule = state.schedule.map((name) => (name === 'Rest' ? [] : [activity(name)]));
  state.sessions = {};
  for (const session of Object.values(value.sessions)) {
    const a = activity(session.plan);
    if (session.plan === 'Rest') {
      state.dayPlans[session.date] = [];
      continue;
    }
    state.sessions[sessionKey(session.date, a.id)] = { ...session, activityId: a.id, type: 'lift' };
    state.dayPlans[session.date] = [a];
  }
  return state;
}
export function activitiesOn(state, date) {
  return state.dayPlans?.[date] ?? state.schedule[localDate(date).getDay()];
}
export function dayComplete(state, date) {
  const activities = activitiesOn(state, date);
  return (
    activities.length > 0 &&
    activities.every((a) => state.sessions[sessionKey(date, a.id)]?.completed)
  );
}
export function parseWorkout(text, name, date) {
  const exercises = [];
  let current = null;
  // Text before the first exercise is kept and becomes that exercise's note.
  const leading = [];
  for (const line of text
    .split(/\n/)
    .map((s) => s.trim())
    .filter(Boolean)) {
    const matches = [...line.matchAll(/(\d+(?:\.\d+)?)\s*[x×]\s*(\d+(?:\.\d+)?)/gi)];
    if (!matches.length) {
      if (current) current.note = [current.note, line].filter(Boolean).join(' ');
      else leading.push(line);
      continue;
    }
    const title = line.slice(0, matches[0].index).trim();
    if (title) {
      current = {
        id: uid(),
        name: title,
        note: exercises.length ? '' : leading.join(' '),
        sets: [],
      };
      exercises.push(current);
    }
    if (!current) throw new Error('Put an exercise name before its sets.');
    for (const m of matches) {
      if (!validReps(Number(m[2])))
        throw new Error('Reps must use whole or half numbers, like 6 or 6.5.');
      current.sets.push({
        kind: current.sets.length ? 'working' : 'warmup',
        kg: Number(m[1]),
        reps: Number(m[2]),
        done: false,
      });
    }
    const tail = line.slice(matches.at(-1).index + matches.at(-1)[0].length).trim();
    if (tail) current.note = [current.note, tail].filter(Boolean).join(' ');
  }
  if (!exercises.length)
    throw new Error('Use one exercise per line, like: Bench press 40x8 60x6 60x6.');
  return { id: uid(), name: name.trim(), date, exercises };
}
export function previousExercise(state, name, before) {
  return Object.values(state.sessions)
    .filter((s) => s.date < before && s.completed)
    .sort((a, b) => b.date.localeCompare(a.date))
    .flatMap((s) => (s.exercises ?? []).map((e) => ({ ...e, date: s.date })))
    .find((e) => e.name.trim().toLowerCase() === name.trim().toLowerCase());
}
/** You trained that day: at least one of its workouts is finished (a skipped extra doesn't erase it). */
export function trainedOn(state, date) {
  return activitiesOn(state, date).some((a) => state.sessions[sessionKey(date, a.id)]?.completed);
}
// The fire: days in a row with a workout done. A day with two workouts (say Legs and a
// treadmill) still counts when you finish one of them; only a workout day with nothing done
// puts it out. Rest days never do.
export function streakStats(state, today = dateKey()) {
  let current = 0,
    best = 0,
    total = Object.values(state.sessions).filter((s) => s.completed).length,
    missed = 0;
  for (let key = state.start; key <= today; key = shiftDate(key, 1)) {
    const activities = activitiesOn(state, key);
    if (!activities.length) continue;
    if (trainedOn(state, key)) {
      current++;
      best = Math.max(best, current);
    } else if (key < today) {
      current = 0;
      missed++;
    }
  }
  return { current, best, total, missed };
}
export function tasksOn(state, key) {
  return state.tasks.filter(
    (t) =>
      !(t.excludedDates ?? []).includes(key) &&
      (t.date === key ||
        (!t.date &&
          t.days.includes(localDate(key).getDay()) &&
          key >= t.start &&
          (!t.until || key <= t.until))),
  );
}
// ---- Timeline (Today as an hour-by-hour day) ----
// A task is a to-do at a time; an event (meeting friends, a class) has a start and an end.
export const taskKind = (t) => t.kind ?? (t.calendarOrigin && !t.calendarAllDay ? 'event' : 'task');
export const eventDuration = (t) => t.duration ?? t.calendarDuration ?? 60;
// ---- Workouts tab ----
/** Weekdays (0 = Sunday) on which the weekly schedule has a lift with this plan's name. */
export function planDays(state, name) {
  return state.schedule
    .map((list, day) => (list.some((a) => a.type === 'lift' && a.name === name) ? day : -1))
    .filter((d) => d >= 0);
}
/** Date of the most recent completed session of this plan, or null. */
export function lastDone(state, name) {
  return (
    Object.values(state.sessions)
      .filter((s) => s.completed && s.plan === name)
      .map((s) => s.date)
      .sort()
      .at(-1) ?? null
  );
}
// "Add exercise": the sets from the most recent time an exercise was logged, as "60x6 100x6".
// Falls back to a plan that already has it; '' for an exercise never seen before.
export function lastSetsText(state, name) {
  const key = name.trim().toLowerCase();
  if (!key) return '';
  const text = (sets) =>
    sets
      .filter((s) => s.reps > 0)
      .map((s) => (s.kg ? `${s.kg}x${s.reps}` : `${s.reps}`))
      .join(' ');
  const last = previousExercise(state, name, '9999-12-31');
  const done = last ? text(last.sets.filter((s) => s.done !== false)) : '';
  if (done) return done;
  const planned = state.templates
    .flatMap((t) => t.exercises)
    .find((e) => e.name.trim().toLowerCase() === key);
  return planned ? text(planned.sets) : '';
}
// Plan set editor: the sets from the most recent finished session of an exercise, or null.
export function lastSets(state, name) {
  const last = previousExercise(state, name, '9999-12-31');
  const sets = (last?.sets ?? [])
    .filter((s) => s.done !== false && s.reps > 0)
    .map((s) => ({ kg: s.kg || 0, reps: s.reps }));
  return sets.length ? sets : null;
}
// Plan set editor: turn the kg and reps boxes into plan sets. Blank rows are skipped; a blank
// kg is bodyweight (0). Each set keeps its old warm-up/working kind; new ones are working sets.
export function planSetsFrom(kgs, reps, oldSets = []) {
  const sets = [];
  kgs.forEach((kgText, i) => {
    const k = String(kgText ?? '')
        .trim()
        .replace(',', '.'),
      r = String(reps[i] ?? '')
        .trim()
        .replace(',', '.');
    if (!k && !r) return;
    const kg = k ? Number(k) : 0,
      n = Number(r);
    if (!r || !validReps(n) || n === 0)
      throw new Error(`Set ${sets.length + 1}: reps must be a whole or half number, like 8.`);
    if (!Number.isFinite(kg) || kg < 0 || kg > 2000)
      throw new Error(`Set ${sets.length + 1}: kg must be a number, like 42.5.`);
    const kind = oldSets[sets.length]?.kind ?? (sets.length ? 'working' : 'warmup');
    sets.push({ kind, kg, reps: n, done: false });
  });
  if (!sets.length) throw new Error('Add at least one set.');
  return sets;
}
// Plan screen: the best set from the last time an exercise was done.
export function lastResult(state, name, before = '9999-12-31') {
  const last = previousExercise(state, name, before);
  if (!last) return null;
  const sets = last.sets.filter((s) => s.done !== false && s.reps > 0);
  if (!sets.length) return null;
  const best = sets.reduce((a, b) => (b.kg > a.kg || (b.kg === a.kg && b.reps > a.reps) ? b : a));
  return { date: last.date, kg: best.kg, reps: best.reps };
}
export function moveExercise(template, from, to) {
  if (from === to || from < 0 || to < 0) return;
  if (from >= template.exercises.length || to >= template.exercises.length) return;
  const [item] = template.exercises.splice(from, 1);
  template.exercises.splice(to, 0, item);
}
// "Start now": today's activity for this plan, added to today only when missing.
export function startPlanToday(state, template, today = dateKey()) {
  const existing = activitiesOn(state, today).find(
    (a) => a.type === 'lift' && a.name === template.name,
  );
  if (existing) return existing;
  const activity = { id: uid(), name: template.name, type: 'lift' };
  addWorkoutToDay(state, today, activity, false);
  return activity;
}
// The fire next to Shavit's face: burns once today's workouts are logged.
// On a day with no workouts it burns while the streak is alive.
export function fireState(state, today = dateKey()) {
  const streak = streakStats(state, today).current,
    workouts = activitiesOn(state, today).filter((a) => WORKOUT_TYPES.includes(a.type)),
    lit = workouts.length
      ? workouts.every((a) => state.sessions[sessionKey(today, a.id)]?.completed)
      : streak > 0;
  return { streak, lit };
}
// Workouts → Plans "This week" card: Sunday-start week, its workouts, done count and what's next.
export function weekSummary(state, today = dateKey()) {
  const first = shiftDate(today, -localDate(today).getDay());
  const days = Array.from({ length: 7 }, (_, i) => {
    const date = shiftDate(first, i),
      workouts = activitiesOn(state, date)
        .filter((a) => WORKOUT_TYPES.includes(a.type))
        .map((a) => ({
          id: a.id,
          name: a.name,
          done: !!state.sessions[sessionKey(date, a.id)]?.completed,
        }));
    return { date, workouts, isToday: date === today };
  });
  const all = days.flatMap((d) => d.workouts.map((w) => ({ ...w, date: d.date })));
  const next = all.find((w) => !w.done && w.date >= today) ?? null;
  return { days, total: all.length, done: all.filter((w) => w.done).length, next };
}
// Log a finished run (typed in, or read from a Strava screenshot later).
// It fills that day's planned run if one is still open; otherwise it becomes an extra run:
// a session only, so it counts toward history, km and goals, but not the schedule or the streak.
export function logRun(state, { date, km, seconds }, today = dateKey()) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date ?? '') || dateKey(localDate(date)) !== date)
    throw new Error('Choose a date.');
  if (date > today) throw new Error('Runs in the future can’t be logged yet.');
  if (!Number.isFinite(km) || km <= 0 || km > 1000) throw new Error('Enter a distance in km.');
  if (!Number.isInteger(seconds) || seconds <= 0 || seconds > 600000)
    throw new Error('Enter your running time.');
  const planned = activitiesOn(state, date).find(
    (a) => a.type === 'run' && !state.sessions[sessionKey(date, a.id)]?.completed,
  );
  const activity = planned ?? { id: 'extra-' + uid(), name: 'Run', type: 'run' };
  const key = sessionKey(date, activity.id);
  state.sessions[key] = {
    ...(state.sessions[key] ?? createSession(state, date, activity)),
    km: Math.round(km * 100) / 100,
    durationSeconds: seconds,
    minutes: seconds / 60,
    completed: true,
    ...(planned ? {} : { extra: true }),
  };
  return { key, extra: !planned };
}
export const recentRuns = (state) =>
  Object.values(state.sessions)
    .filter((s) => s.type === 'run' && s.completed)
    .sort((a, b) => b.date.localeCompare(a.date));
// The set to do after a rest: the first one not done yet, as "Bench press · set 2".
// The set to do after the one just ticked: the rest of that exercise, then the exercises below it,
// and only then anything skipped further up. Without `from`, it starts at the top.
export function nextSetLabel(session, from = null) {
  const order = [];
  session.exercises.forEach((e, i) => {
    let working = 0;
    e.sets.forEach((set, j) => {
      if (set.kind === 'working') working++;
      order.push({
        i,
        j,
        set,
        label: `${e.name} · ${set.kind === 'working' ? 'set ' + working : 'warm-up'}`,
      });
    });
  });
  let start = 0;
  if (from) {
    const at = order.findIndex((o) => o.i === Number(from.i) && o.j === Number(from.j));
    if (at >= 0) start = at + 1;
  }
  for (let k = 0; k < order.length; k++) {
    const o = order[(start + k) % order.length];
    if (!o.set.done) return o.label;
  }
  return null; // everything is done
}
// A small "time for a backup" card after 14 days (or 14 days of use with none yet),
// unless it was put off with × (for a week).
export function backupDue(state, today = dateKey()) {
  if (!state.templates.length && !Object.keys(state.sessions).length && !state.tasks.length)
    return null;
  if (state.backupSnoozeUntil && today < state.backupSnoozeUntil) return null;
  const since = state.lastBackup ? dateKey(new Date(state.lastBackup)) : state.start;
  const days = Math.round((localDate(today) - localDate(since)) / 864e5);
  return days >= 14 ? { days, never: !state.lastBackup } : null;
}
// Reordering exercises during a workout, and keeping that order in the plan if asked.
const exKey = (e) => e.name.trim().toLowerCase();
export function planOrderDiffers(plan, session) {
  const inSession = session.exercises
    .map(exKey)
    .filter((k) => plan.exercises.some((e) => exKey(e) === k));
  const inPlan = plan.exercises.map(exKey).filter((k) => inSession.includes(k));
  return inSession.join('|') !== inPlan.join('|');
}
export function applyOrderToPlan(plan, session) {
  const order = session.exercises.map(exKey);
  const rank = (e) => {
    const i = order.indexOf(exKey(e));
    return i < 0 ? Infinity : i;
  };
  // Exercises not in today's workout keep their place relative to the ones around them.
  const known = plan.exercises
    .filter((e) => rank(e) !== Infinity)
    .sort((a, b) => rank(a) - rank(b));
  let k = 0;
  plan.exercises = plan.exercises.map((e) => (rank(e) === Infinity ? e : known[k++]));
}
// One-arm exercises log left and right reps; "reps" is the weaker side, so graphs,
// "last time" and finishing keep working the same way.
export function setSideReps(set, side, value) {
  set[side === 'L' ? 'repsL' : 'repsR'] = value;
  if (set.repsL > 0 && set.repsR > 0) set.reps = Math.min(set.repsL, set.repsR);
  else set.reps = 0;
}
export const toMinutes = (time) =>
  /^([01]\d|2[0-3]):[0-5]\d$/.test(time ?? '')
    ? Number(time.slice(0, 2)) * 60 + Number(time.slice(3))
    : null;
export const fromMinutes = (m) =>
  String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
export function activityTime(state, activity) {
  const legacy = state.workoutTimes?.[activity.calendarUid];
  // A Calendar-synced time for this one day (iPhone) wins over the weekly time.
  const time = legacy?.time ?? activity.time ?? null;
  const duration = legacy?.duration ?? activity.duration ?? 60;
  return toMinutes(time) === null ? null : { time, duration: Math.min(Math.max(duration, 5), 600) };
}
/**
 * Everything on a day, placed in time. Workouts are blocks with a length;
 * tasks are 30-minute slots. Items that overlap get side-by-side lanes.
 * Items without a time are returned separately so the user can place them.
 */
export function timelineFor(state, date) {
  const timed = [],
    untimed = [],
    allDay = []; // all-day calendar events: shown above the timeline, they need no time
  for (const a of activitiesOn(state, date)) {
    const t = activityTime(state, a);
    const item = { kind: 'activity', id: a.id, name: a.name, type: a.type };
    if (!t) untimed.push(item);
    else {
      const start = toMinutes(t.time);
      timed.push({ ...item, start, end: Math.min(start + t.duration, 24 * 60), time: t.time });
    }
  }
  for (const task of tasksOn(state, date)) {
    const kind = taskKind(task);
    const item = { kind, id: task.id, name: task.name, done: task.done.includes(date) };
    const start = toMinutes(task.time);
    const length = kind === 'event' ? Math.max(eventDuration(task), 15) : 30;
    if (start === null && task.calendarAllDay) allDay.push(item);
    else if (start === null) untimed.push(item);
    else
      timed.push({
        ...item,
        start,
        end: Math.min(start + length, 24 * 60),
        time: task.time,
        // An event past midnight ends the next day; this day shows it up to midnight.
        until: fromMinutes((start + length) % (24 * 60)),
        nextDay: kind === 'event' && start + length > 24 * 60,
      });
  }
  // The rest of yesterday's events that ran past midnight.
  const yesterday = shiftDate(date, -1);
  for (const task of tasksOn(state, yesterday)) {
    const start = toMinutes(task.time);
    if (taskKind(task) !== 'event' || start === null) continue;
    const end = start + Math.max(eventDuration(task), 15) - 24 * 60;
    if (end <= 0) continue;
    timed.push({
      kind: 'event',
      id: task.id,
      name: task.name,
      done: task.done.includes(yesterday),
      start: 0,
      end: Math.min(end, 24 * 60),
      time: '00:00',
      until: fromMinutes(end),
      fromYesterday: true,
    });
  }
  timed.sort((a, b) => a.start - b.start || b.end - a.end);
  // Lanes: each item takes the first lane that is free at its start time.
  let group = [],
    groupEnd = -1;
  const lanesEnd = [];
  const closeGroup = () =>
    group.forEach((i) => (i.lanes = Math.max(...group.map((g) => g.lane)) + 1));
  for (const item of timed) {
    if (item.start >= groupEnd) {
      closeGroup();
      group = [];
      lanesEnd.length = 0;
    }
    let lane = lanesEnd.findIndex((end) => end <= item.start);
    if (lane === -1) lane = lanesEnd.length;
    lanesEnd[lane] = item.end;
    item.lane = lane;
    group.push(item);
    groupEnd = Math.max(groupEnd, item.end);
  }
  closeGroup();
  return { timed, untimed, allDay };
}
export function validateBackup(value) {
  if (
    !value ||
    ![1, 2].includes(value.version) ||
    !Array.isArray(value.schedule) ||
    value.schedule.length !== 7 ||
    !Array.isArray(value.templates) ||
    !Array.isArray(value.tasks) ||
    typeof value.sessions !== 'object' ||
    !value.sessions
  )
    throw new Error('This is not a Shavit helper backup.');
  const validActivities = (items) =>
    Array.isArray(items) &&
    items.length <= 10 &&
    new Set(items.map((a) => a.id)).size === items.length &&
    items.every(
      (a) =>
        typeof a.id === 'string' &&
        a.id.length <= 150 &&
        typeof a.name === 'string' &&
        a.name.trim() &&
        a.name.length <= 80 &&
        WORKOUT_TYPES.includes(a.type) &&
        (a.time === undefined || toMinutes(a.time) !== null) &&
        (a.duration === undefined ||
          (Number.isInteger(a.duration) && a.duration >= 5 && a.duration <= 600)),
    );
  const validKey = (k) => /^\d{4}-\d{2}-\d{2}$/.test(k) && dateKey(localDate(k)) === k;
  if (
    !validKey(value.start) ||
    (value.version === 1
      ? value.schedule.some((x) => typeof x !== 'string' || x.length > 80)
      : value.schedule.some((day) => !validActivities(day)))
  )
    throw new Error('Invalid schedule.');
  const checkExercises = (items) =>
    Array.isArray(items) &&
    items.length <= 100 &&
    items.every(
      (e) =>
        typeof e.name === 'string' &&
        e.name.length <= 150 &&
        (e.alt === undefined || (typeof e.alt === 'string' && e.alt.length <= 150)) &&
        Array.isArray(e.sets) &&
        e.sets.length <= 50 &&
        e.sets.every(
          (s) =>
            ['warmup', 'working'].includes(s.kind) &&
            Number.isFinite(s.kg) &&
            s.kg >= 0 &&
            s.kg <= 2000 &&
            validReps(s.reps) &&
            (s.repsL === undefined || validReps(s.repsL)) &&
            (s.repsR === undefined || validReps(s.repsR)),
        ),
    );
  if (
    value.templates.some((t) => typeof t.name !== 'string' || !checkExercises(t.exercises)) ||
    Object.entries(value.sessions).some(
      ([key, s]) =>
        !validKey(s.date) ||
        (value.version === 1
          ? s.date !== key
          : !WORKOUT_TYPES.includes(s.type) ||
            typeof s.activityId !== 'string' ||
            key !== sessionKey(s.date, s.activityId)) ||
        typeof s.plan !== 'string' ||
        !checkExercises(s.exercises) ||
        (s.type === 'cardio' &&
          (!Number.isFinite(s.minutes ?? 0) || s.minutes < 0 || s.minutes > 10000)) ||
        (s.type === 'run' &&
          (!Number.isFinite(s.km ?? 0) ||
            s.km < 0 ||
            s.km > 1000 ||
            !Number.isFinite(s.minutes ?? 0) ||
            s.minutes < 0 ||
            s.minutes > 10000 ||
            (s.durationSeconds !== undefined &&
              (!Number.isInteger(s.durationSeconds) ||
                s.durationSeconds < 0 ||
                s.durationSeconds > 600000)))),
    )
  )
    throw new Error('Invalid workout data.');
  if (
    value.tasks.some(
      (t) =>
        typeof t.id !== 'string' ||
        typeof t.name !== 'string' ||
        !Array.isArray(t.days) ||
        t.days.some((d) => !Number.isInteger(d) || d < 0 || d > 6) ||
        !validKey(t.start) ||
        !Array.isArray(t.done) ||
        t.done.some((d) => !validKey(d)) ||
        (t.date && !validKey(t.date)),
    )
  )
    throw new Error('Invalid tasks.');
  if (
    value.version === 2 &&
    (!value.dayPlans ||
      Object.entries(value.dayPlans).some(
        ([key, items]) => !validKey(key) || !validActivities(items),
      ))
  )
    throw new Error('Invalid daily schedule.');
  if (
    value.stepGoal !== undefined &&
    (!Number.isInteger(value.stepGoal) || value.stepGoal < 1 || value.stepGoal > 100000)
  )
    throw new Error('Invalid step goal.');
  if (
    value.tasks.some(
      (t) =>
        (t.excludedDates !== undefined &&
          (!Array.isArray(t.excludedDates) || t.excludedDates.some((d) => !validKey(d)))) ||
        (t.until !== undefined && !validKey(t.until)) ||
        (t.lead !== undefined && ![0, 10, 30, 45, 60].includes(t.lead)) ||
        (t.calendarDuration !== undefined &&
          (!Number.isFinite(t.calendarDuration) || t.calendarDuration <= 0)),
    )
  )
    throw new Error('Invalid calendar task.');
  if (value.activityReminders !== undefined && typeof value.activityReminders !== 'boolean')
    throw new Error('Invalid reminder setting.');
  if (
    value.tasks.some(
      (t) =>
        (t.notify !== undefined && typeof t.notify !== 'boolean') ||
        (t.reminderAddedAt !== undefined &&
          (!Number.isFinite(t.reminderAddedAt) || t.reminderAddedAt < 0)) ||
        (t.time && !/^([01]\d|2[0-3]):[0-5]\d$/.test(t.time)),
    )
  )
    throw new Error('Invalid task reminder.');
  if (
    value.runGoals !== undefined &&
    (!Array.isArray(value.runGoals) ||
      value.runGoals.length > 100 ||
      value.runGoals.some((g) => !validRunGoal(g)))
  )
    throw new Error('Invalid running goals.');
  // Fit check: state.fits is the day index; a backup may also carry the photos (fitPhotos).
  const DAY = /^\d{4}-\d{2}-\d{2}$/;
  const plainObject = (o) => o && typeof o === 'object' && !Array.isArray(o);
  if (
    value.fits !== undefined &&
    (!plainObject(value.fits) || Object.keys(value.fits).some((k) => !DAY.test(k)))
  )
    throw new Error('Invalid fit check data.');
  if (
    value.fitPhotos !== undefined &&
    (!plainObject(value.fitPhotos) ||
      Object.entries(value.fitPhotos).some(
        ([k, v]) =>
          !DAY.test(k) ||
          typeof v !== 'string' ||
          v.length > 15e6 ||
          !/^data:image\/(jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(v),
      ))
  )
    throw new Error('Invalid fit photos.');
  // Rate your day: { 'YYYY-MM-DD': { r: 1-5, note? } }
  if (
    value.ratings !== undefined &&
    (!plainObject(value.ratings) ||
      Object.entries(value.ratings).some(
        ([k, v]) =>
          !DAY.test(k) ||
          !plainObject(v) ||
          ![1, 2, 3, 4, 5].includes(v.r) ||
          (v.note !== undefined && (typeof v.note !== 'string' || v.note.length > 140)),
      ))
  )
    throw new Error('Invalid day ratings.');
  return migrateState(structuredClone(value));
}

export function scheduleProgress(state, date) {
  const activities = activitiesOn(state, date),
    tasks = tasksOn(state, date);
  const total = activities.length + tasks.length;
  const completed =
    activities.filter((a) => state.sessions[sessionKey(date, a.id)]?.completed).length +
    tasks.filter((t) => t.done.includes(date)).length;
  return {
    total,
    completed,
    left: total - completed,
    percent: total ? Math.round((completed / total) * 100) : 0,
  };
}
export function parseRunTime(value) {
  const text = String(value).trim();
  if (!/^\d{1,4}(?::[0-5]\d)?$/.test(text))
    throw new Error('Enter minutes:seconds, like 14:30, or whole minutes, like 15.');
  const [minutes, seconds = '0'] = text.split(':');
  const total = Number(minutes) * 60 + Number(seconds);
  if (total <= 0 || total > 600000) throw new Error('Enter a running time greater than zero.');
  return total;
}
export const runSeconds = (run) =>
  Number.isFinite(run.durationSeconds) ? run.durationSeconds : Math.round((run.minutes ?? 0) * 60);
export function formatRunTime(seconds) {
  const whole = Math.round(Math.max(0, seconds));
  return Math.floor(whole / 60) + ':' + String(whole % 60).padStart(2, '0');
}
export const runPace = (run) =>
  // Rounded down, like Strava (24:08 over 5 km → 4:49, not 4:50).
  run.km > 0 && runSeconds(run) > 0
    ? formatRunTime(Math.floor(runSeconds(run) / run.km)) + ' /km'
    : '—';
export function previousRuns(state, run) {
  return Object.values(state.sessions)
    .filter(
      (s) =>
        s.type === 'run' &&
        s.completed &&
        s.date < run.date &&
        s.km > 0 &&
        runSeconds(s) > 0 &&
        Math.round(s.km * 100) === Math.round(run.km * 100),
    )
    .sort((a, b) => b.date.localeCompare(a.date));
}
export function addWorkoutToDay(state, date, activity, repeat = true) {
  if (!activity.name.trim()) throw new Error('Give your workout a name.');
  if (activitiesOn(state, date).length >= 10) throw new Error('Up to 10 activities per day.');
  const current = structuredClone(activitiesOn(state, date));
  if (repeat) {
    // Keep previous days intact when adding a recurring activity.
    for (let key = state.start; key < date; key = shiftDate(key, 1))
      if (!state.dayPlans[key])
        state.dayPlans[key] = structuredClone(state.schedule[localDate(key).getDay()]);
    const weekday = localDate(date).getDay();
    if (state.schedule[weekday].length >= 10)
      throw new Error('Up to 10 weekly activities per day.');
    state.schedule[weekday].push(structuredClone(activity));
    for (const key of Object.keys(state.dayPlans))
      if (
        key > date &&
        localDate(key).getDay() === weekday &&
        !state.dayPlans[key].some((a) => a.id === activity.id)
      )
        state.dayPlans[key].push(structuredClone(activity));
  }
  state.dayPlans[date] = [...current, structuredClone(activity)];
  if (activity.type === 'lift' && !state.templates.some((t) => t.name === activity.name))
    state.templates.push({ id: uid(), name: activity.name, exercises: [] });
}
export function prepareExercises(state, template, date) {
  return structuredClone(template?.exercises ?? []).map((exercise) => {
    const last = previousExercise(state, exercise.name, date),
      positions = { warmup: 0, working: 0 };
    exercise.sets = exercise.sets.map((set) => {
      const index = positions[set.kind]++,
        previous = last?.sets.filter((s) => s.kind === set.kind)[index];
      return {
        ...set,
        kg: previous?.kg ?? set.kg,
        reps: previous?.reps ?? set.reps,
        ...(exercise.oneArm
          ? { repsL: previous?.repsL ?? set.repsL, repsR: previous?.repsR ?? set.repsR }
          : {}),
        done: false,
      };
    });
    return exercise;
  });
}
export function createSession(state, date, activity) {
  let template = state.templates.find((t) => t.name === activity.name);
  if (activity.type === 'lift' && !template) {
    template = { id: uid(), name: activity.name, exercises: [] };
    state.templates.push(template);
  }
  return {
    date,
    activityId: activity.id,
    type: activity.type,
    plan: activity.name,
    completed: false,
    syncPlan: activity.type === 'lift' && !template?.exercises.length,
    exercises: activity.type === 'lift' ? prepareExercises(state, template, date) : [],
    km: 0,
    minutes: 0,
    note: '',
  };
}
export function changeWeeklySchedule(state, next, today = dateKey()) {
  const old = state.schedule;
  for (let key = state.start; key < today; key = shiftDate(key, 1))
    if (!state.dayPlans[key]) state.dayPlans[key] = structuredClone(old[localDate(key).getDay()]);
  for (const key of Object.keys(state.dayPlans))
    if (key >= today) {
      const weekday = localDate(key).getDay(),
        oldIds = new Set(old[weekday].map((a) => a.id));
      const extra = state.dayPlans[key].filter((a) => !oldIds.has(a.id));
      const merged = [
        ...structuredClone(next[weekday]),
        ...extra.filter((a) => !next[weekday].some((n) => n.id === a.id)),
      ];
      if (merged.length > 10)
        throw new Error('A day has more than 10 activities. Keep room for its one-off workouts.');
      state.dayPlans[key] = merged;
    }
  state.schedule = structuredClone(next);
}

// Match warm-ups and working sets independently, so adding a warm-up never shifts working-set history.
export function previousSet(exercise, index, previous) {
  const set = exercise.sets[index];
  if (!set || !previous) return null;
  const position = exercise.sets.slice(0, index).filter((s) => s.kind === set.kind).length;
  return previous.sets.filter((s) => s.kind === set.kind)[position] ?? null;
}
export function weeklyRecap(state, anchor, today = dateKey()) {
  const start = shiftDate(anchor, -localDate(anchor).getDay()),
    end = shiftDate(start, 6);
  const until = end < today ? end : today;
  const sessions = Object.values(state.sessions).filter(
    (s) => s.completed && s.date >= start && s.date <= until,
  );
  const lifts = sessions.filter((s) => s.type === 'lift').length,
    runs = sessions.filter((s) => s.type === 'run');
  let tasksDone = 0,
    tasksTotal = 0,
    trainingDone = 0,
    trainingTotal = 0;
  const days = Array.from({ length: 7 }, (_, i) => {
    const date = shiftDate(start, i),
      future = date > today,
      beforeStart = date < state.start,
      activities = activitiesOn(state, date);
    const tasks = tasksOn(state, date);
    if (!future && !beforeStart) {
      tasksTotal += tasks.length;
      tasksDone += tasks.filter((t) => t.done.includes(date)).length;
      trainingTotal += activities.length;
      trainingDone += activities.filter(
        (a) => state.sessions[sessionKey(date, a.id)]?.completed,
      ).length;
    }
    return {
      date,
      future,
      beforeStart,
      rest: activities.length === 0,
      complete: !future && !beforeStart && dayComplete(state, date),
    };
  });
  const wins = lifts + runs.length + sessions.filter((s) => s.type === 'cardio').length + tasksDone;
  const message =
    wins === 0
      ? 'A fresh page. One small thing is a good place to start.'
      : trainingTotal > 0 && trainingDone === trainingTotal
        ? 'You showed up for every planned session. Keep some room for rest, too.'
        : `${wins} little ${wins === 1 ? 'win' : 'wins'} worth remembering. You’re making time for yourself.`;
  return {
    start,
    end,
    partial: end >= today,
    lifts,
    runs: runs.length,
    km: Math.round(runs.reduce((n, s) => n + (s.km || 0), 0) * 100) / 100,
    tasksDone,
    tasksTotal,
    trainingDone,
    trainingTotal,
    days,
    message,
  };
}

export function swapExercise(state, session, index, name, permanent = false) {
  const current = session.exercises[index],
    title = String(name).trim();
  if (!current || session.completed)
    throw new Error('Reopen the workout before swapping an exercise.');
  if (!title || title.length > 150) throw new Error('Enter an exercise name.');
  if (title.toLowerCase() === current.name.trim().toLowerCase())
    throw new Error('Choose a different exercise.');
  const original = current.routineOriginal ?? current;
  const known = state.templates
    .flatMap((t) => t.exercises)
    .find((e) => e.name.trim().toLowerCase() === title.toLowerCase());
  const last = previousExercise(state, title, session.date);
  const base = known ?? {
    name: title,
    note: '',
    sets: current.sets.map((s) => ({ kind: s.kind, kg: 0, reps: 0, done: false })),
  };
  const replacement = prepareExercises(
    state,
    { exercises: [{ ...structuredClone(base), id: current.id, name: title }] },
    session.date,
  )[0];
  // A history-only exercise supplies its own set structure, never the replaced exercise's load.
  if (!known && last) {
    replacement.note = last.note ?? '';
    replacement.sets = last.sets.map((s) => ({ ...s, done: false }));
  }
  delete replacement.routineOriginal;
  // Swapping to the suggested exercise suggests the original back.
  if (current.alt?.trim().toLowerCase() === title.toLowerCase()) replacement.alt = current.name;
  const routine = state.templates.find((t) => t.name === session.plan);
  if (permanent) {
    if (routine) {
      const target = routine.exercises.findIndex(
        (e) => e.id === original.id || e.name === original.name,
      );
      if (target >= 0) routine.exercises[target] = structuredClone(replacement);
      else
        throw new Error(
          'The original exercise is no longer in this routine. Swap for this day instead.',
        );
    }
  } else replacement.routineOriginal = structuredClone(original);
  session.exercises[index] = replacement;
  return replacement;
}

export function runComparison(state, run) {
  const previous = previousRuns(state, run),
    last = previous[0] ?? null;
  const best = previous.reduce(
    (best, r) => (!best || runSeconds(r) < runSeconds(best) ? r : best),
    null,
  );
  return {
    previous,
    last,
    best,
    deltaLast: last && runSeconds(run) > 0 ? runSeconds(last) - runSeconds(run) : null,
    deltaBest: best && runSeconds(run) > 0 ? runSeconds(best) - runSeconds(run) : null,
  };
}
export function validRunGoal(goal) {
  return (
    goal &&
    typeof goal.id === 'string' &&
    Number.isFinite(goal.km) &&
    goal.km > 0 &&
    goal.km <= 1000 &&
    (goal.seconds === null ||
      (Number.isInteger(goal.seconds) && goal.seconds > 0 && goal.seconds <= 600000))
  );
}
export function runGoalResult(state, goal, before = dateKey()) {
  const matches = Object.values(state.sessions).filter(
    (r) =>
      r.type === 'run' &&
      r.completed &&
      r.date <= before &&
      r.km > 0 &&
      runSeconds(r) > 0 &&
      (goal.seconds === null || Math.round(r.km * 100) === Math.round(goal.km * 100)),
  );
  const achieved =
    matches
      .filter((r) => (goal.seconds === null ? r.km >= goal.km : runSeconds(r) <= goal.seconds))
      .sort((a, b) => b.date.localeCompare(a.date))[0] ?? null;
  const best = matches.reduce(
    (b, r) => (!b || (goal.seconds === null ? r.km > b.km : runSeconds(r) < runSeconds(b)) ? r : b),
    null,
  );
  return {
    achieved,
    best,
    remaining: best && goal.seconds !== null ? Math.max(0, runSeconds(best) - goal.seconds) : null,
  };
}

export const validReps = (n) =>
  Number.isFinite(n) && n >= 0 && n <= 1000 && Number.isInteger(n * 2);
export function finishLiftingWorkout(state, session) {
  if (
    session.completed ||
    session.type !== 'lift' ||
    !session.exercises.length ||
    session.exercises.some(
      (e) =>
        !e.sets.length ||
        e.sets.some(
          (s) => !s.done || !validReps(s.reps) || s.reps <= 0 || !Number.isFinite(s.kg) || s.kg < 0,
        ),
    )
  )
    throw new Error('Add valid weights and reps and check every set before finishing.');
  const plan = state.templates.find((t) => t.name === session.plan);
  if (plan) {
    for (const exercise of session.exercises) {
      if (exercise.routineOriginal) continue;
      const target = plan.exercises.find(
        (e) =>
          e.id === exercise.id ||
          e.name.trim().toLowerCase() === exercise.name.trim().toLowerCase(),
      );
      if (!target) continue;
      if (exercise.oneArm) target.oneArm = true;
      else delete target.oneArm;
      const positions = { warmup: 0, working: 0 };
      for (const set of target.sets) {
        const position = positions[set.kind]++,
          result = exercise.sets.filter((s) => s.kind === set.kind)[position];
        if (result) {
          set.kg = result.kg;
          set.reps = result.reps;
          if (exercise.oneArm) {
            set.repsL = result.repsL;
            set.repsR = result.repsR;
          }
        }
        set.done = false;
      }
    }
  }
  session.completed = true;
}
export function moveWorkout(
  state,
  from,
  to,
  activityId,
  mode = 'alongside',
  swapId = null,
  today = dateKey(),
) {
  if (from === to) throw new Error('Choose a different day.');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(to) || dateKey(localDate(to)) !== to || to < today)
    throw new Error('Choose today or a future date.');
  const source = structuredClone(activitiesOn(state, from)),
    destination = structuredClone(activitiesOn(state, to));
  const activity = source.find((a) => a.id === activityId);
  if (!activity) throw new Error('Workout not found.');
  const session = state.sessions[sessionKey(from, activityId)];
  if (session?.completed) throw new Error('Completed workouts stay in your history.');
  const other = mode === 'swap' ? destination.find((a) => a.id === swapId) : null;
  if (mode === 'swap' && !other) throw new Error('Choose the workout to swap with.');
  const otherSession = other && state.sessions[sessionKey(to, other.id)];
  if (otherSession?.completed) throw new Error('You cannot swap a completed workout.');
  const left = source.filter((a) => a.id !== activityId),
    right = other ? destination.filter((a) => a.id !== other.id) : destination;
  if (right.length >= 10) throw new Error('The destination already has 10 activities.');
  const moving = {
    ...activity,
    id:
      right.some((a) => a.id === activity.id) ||
      (state.sessions[sessionKey(to, activity.id)] && other?.id !== activity.id)
        ? uid()
        : activity.id,
  };
  const returning = other
    ? {
        ...other,
        id:
          left.some((a) => a.id === other.id) ||
          (state.sessions[sessionKey(from, other.id)] && activityId !== other.id)
            ? uid()
            : other.id,
      }
    : null;
  // All checks finish before mutating either day or any saved results.
  state.dayPlans[from] = returning ? [...left, returning] : left;
  state.dayPlans[to] = [...right, moving];
  if (session) delete state.sessions[sessionKey(from, activityId)];
  if (otherSession) delete state.sessions[sessionKey(to, other.id)];
  if (session)
    state.sessions[sessionKey(to, moving.id)] = { ...session, date: to, activityId: moving.id };
  if (otherSession)
    state.sessions[sessionKey(from, returning.id)] = {
      ...otherSession,
      date: from,
      activityId: returning.id,
    };
  return moving;
}
export function taskInvitation(task, date) {
  const label = localDate(date).toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  return `Want to do this together?\n${task.name}\n${label}${task.time ? ' at ' + task.time : ''}\nPlanned with Shavit ☺`;
}
// Removes a workout from one day. Completed workouts stay in your history, so they can't be removed.
export function removeWorkoutFromDay(state, date, activityId) {
  const activities = activitiesOn(state, date);
  if (!activities.some((a) => a.id === activityId)) throw new Error('Workout not found.');
  const key = sessionKey(date, activityId);
  if (state.sessions[key]?.completed) throw new Error('Finished workouts stay in your history.');
  state.dayPlans[date] = structuredClone(activities.filter((a) => a.id !== activityId));
  delete state.sessions[key];
}
// Removes a weekly workout from this weekday: on `date`, and every week from `date` or today,
// whichever is later. Days before keep it, so past history never changes.
export function removeWorkoutEveryWeek(state, date, activityId, from = dateKey()) {
  const weekday = localDate(date).getDay();
  if (!state.schedule[weekday].some((a) => a.id === activityId))
    throw new Error('This workout is only on this day.');
  const start = date > from ? date : from;
  // Days with their own plan that still carry it lose it too (unless it's already done there).
  removeWorkoutFromDay(state, date, activityId);
  const next = structuredClone(state.schedule);
  next[weekday] = next[weekday].filter((a) => a.id !== activityId);
  changeWeeklySchedule(state, next, start);
  for (const [key, list] of Object.entries(state.dayPlans))
    if (key >= start && list.some((a) => a.id === activityId)) {
      if (state.sessions[sessionKey(key, activityId)]?.completed) continue;
      state.dayPlans[key] = list.filter((a) => a.id !== activityId);
      delete state.sessions[sessionKey(key, activityId)];
    }
}

// Changes a weekly workout's time on its weekday, from `date` on (or today, if later).
// `date` itself always gets the new time.
export function retimeWorkoutEveryWeek(state, date, activityId, time, from = dateKey()) {
  if (toMinutes(time) === null) throw new Error('Choose a time.');
  const weekday = localDate(date).getDay();
  if (!state.schedule[weekday].some((a) => a.id === activityId))
    throw new Error('This workout is only on this day.');
  const start = date > from ? date : from;
  const next = structuredClone(state.schedule);
  next[weekday].find((a) => a.id === activityId).time = time;
  changeWeeklySchedule(state, next, start);
  if (date < start) {
    state.dayPlans[date] = structuredClone(activitiesOn(state, date));
    const a = state.dayPlans[date].find((a) => a.id === activityId);
    if (a) a.time = time;
  }
}

// Moves a weekly workout to another weekday, every week from the earlier of the two dates on
// (never before today). An unfinished session on `date` comes along to `to`.
export function moveWorkoutEveryWeek(state, date, activityId, to, from = dateKey()) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(to) || dateKey(localDate(to)) !== to || to < from)
    throw new Error('Choose today or a future date.');
  const fromDay = localDate(date).getDay(),
    toDay = localDate(to).getDay();
  if (fromDay === toDay) throw new Error('Choose a different day.');
  const activity = state.schedule[fromDay].find((a) => a.id === activityId);
  if (!activity) throw new Error('This workout is only on this day.');
  const session = state.sessions[sessionKey(date, activityId)];
  if (session?.completed) throw new Error('Completed workouts stay in your history.');
  if (state.schedule[toDay].length >= 10) throw new Error('That day already has 10 activities.');
  const earlier = date < to ? date : to,
    start = earlier > from ? earlier : from;
  // Finished copies on the old weekday stay where they are.
  const kept = Object.entries(state.dayPlans).filter(
    ([key, list]) =>
      key >= start &&
      list.some((a) => a.id === activityId) &&
      state.sessions[sessionKey(key, activityId)]?.completed,
  );
  const next = structuredClone(state.schedule);
  next[fromDay] = next[fromDay].filter((a) => a.id !== activityId);
  const moving = structuredClone(activity);
  if (next[toDay].some((a) => a.id === moving.id)) moving.id = uid();
  next[toDay].push(moving);
  changeWeeklySchedule(state, next, start);
  for (const [key, list] of kept) state.dayPlans[key] = list;
  if (session) {
    delete state.sessions[sessionKey(date, activityId)];
    state.sessions[sessionKey(to, moving.id)] = { ...session, date: to, activityId: moving.id };
  }
  return moving;
}

// ── Month tab: the month at a glance (fits, workouts) and one day's short list ──
/**
 * The cells of a month, Sunday first: leading blanks (null), then one cell per day.
 * workout: 'done' when every plan that day is finished, 'planned' for today or later,
 * otherwise null (a missed or rest day shows nothing).
 */
export function monthGrid(state, month, today = dateKey()) {
  const first = month.slice(0, 7) + '-01',
    start = localDate(first),
    cells = Array(start.getDay()).fill(null);
  let fits = 0,
    workouts = 0;
  for (let d = first; d.slice(0, 7) === first.slice(0, 7); d = shiftDate(d, 1)) {
    const plans = activitiesOn(state, d),
      done = trainedOn(state, d),
      fit = !!state.fits?.[d] && d <= today;
    const workout = done ? 'done' : plans.length && d >= today ? 'planned' : null;
    if (fit) fits++;
    if (done) workouts++;
    cells.push({
      date: d,
      day: localDate(d).getDate(),
      weekend: [0, 6].includes(localDate(d).getDay()),
      today: d === today,
      future: d > today,
      fit,
      workout,
    });
  }
  return { cells, fits, workouts };
}
/** One day's plans, tasks and events, in time order, for the Month tab's day sheet. */
export function dayList(state, date) {
  const { timed, untimed, allDay } = timelineFor(state, date);
  const item = (t) => ({
    name: t.name,
    time: t.time ?? null,
    until: t.kind === 'event' ? (t.until ?? null) : null,
    kind: t.kind,
    done: t.kind === 'activity' ? !!state.sessions[sessionKey(date, t.id)]?.completed : !!t.done,
  });
  return [...allDay, ...timed.filter((t) => !t.fromYesterday), ...untimed].map(item);
}

/** The note from the last finished cardio on the same machine before `date` (for "Last time"). */
export function lastCardioNote(state, plan, date) {
  const key = String(plan ?? '')
    .trim()
    .toLowerCase();
  const prev = Object.values(state.sessions)
    .filter(
      (s) =>
        s.type === 'cardio' &&
        s.completed &&
        s.note &&
        s.date < date &&
        String(s.plan ?? '')
          .trim()
          .toLowerCase() === key,
    )
    .sort((a, b) => b.date.localeCompare(a.date))[0];
  return prev ? { date: prev.date, note: prev.note } : null;
}
