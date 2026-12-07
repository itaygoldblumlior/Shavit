// Beginner starter plans for 2, 3, 4 or 5 gym days a week. Each exercise carries a suggested
// swap (`alt`) that the Swap sheet offers first. Built on ACSM and NASM beginner guidance:
// full body for 2–3 days, upper/lower for 4, upper/lower/push/pull/legs for 5;
// 2–3 sets of roughly 8–12 reps, stopping with about 2 reps left.
import { uid } from './helper-model.js';

// [name, sets, low reps, high reps, swap]
const W = {
  'Full body A': [
    ['Goblet squat', 3, 8, 12, 'Leg press'],
    ['Dumbbell bench press', 3, 8, 12, 'Machine chest press'],
    ['Lat pulldown', 3, 8, 12, 'Assisted pull-up'],
    ['Dumbbell Romanian deadlift', 3, 8, 12, 'Back extension'],
    ['Seated dumbbell shoulder press', 2, 10, 12, 'Machine shoulder press'],
    ['Dead bug', 2, 10, 12, 'Cable crunch'],
  ],
  'Full body B': [
    ['Leg press', 3, 10, 12, 'Hack squat'],
    ['Seated cable row', 3, 8, 12, 'Chest-supported dumbbell row'],
    ['Incline dumbbell press', 3, 8, 12, 'Push-ups'],
    ['Hip thrust', 3, 8, 12, 'Glute bridge'],
    ['Lying leg curl', 2, 10, 15, 'Seated leg curl'],
    ['Dumbbell curl', 2, 10, 15, 'Cable curl'],
    ['Triceps pushdown', 2, 10, 15, 'Overhead dumbbell extension'],
  ],
  'Full body C': [
    ['Bulgarian split squat', 3, 8, 10, 'Walking lunges'],
    ['Machine chest press', 3, 10, 12, 'Push-ups'],
    ['One-arm dumbbell row', 3, 10, 12, 'Seated cable row'],
    ['Seated leg curl', 3, 10, 15, 'Lying leg curl'],
    ['Lateral raise', 2, 12, 15, 'Cable lateral raise'],
    ['Pallof press', 2, 10, 12, 'Dead bug'],
  ],
  'Upper A': [
    ['Barbell bench press', 3, 6, 10, 'Dumbbell bench press'],
    ['Lat pulldown', 3, 8, 12, 'Assisted pull-up'],
    ['Seated dumbbell shoulder press', 2, 8, 12, 'Machine shoulder press'],
    ['Seated cable row', 3, 10, 12, 'Chest-supported dumbbell row'],
    ['Triceps pushdown', 2, 10, 15, 'Overhead dumbbell extension'],
    ['Dumbbell curl', 2, 10, 15, 'Cable curl'],
  ],
  'Lower A': [
    ['Back squat', 3, 6, 10, 'Goblet squat'],
    ['Romanian deadlift', 3, 8, 10, 'Back extension'],
    ['Leg extension', 2, 10, 15, 'Split squat'],
    ['Lying leg curl', 2, 10, 15, 'Seated leg curl'],
    ['Standing calf raise', 2, 12, 15, 'Leg press calf raise'],
    ['Hanging knee raise', 2, 10, 12, 'Dead bug'],
  ],
  'Upper B': [
    ['Incline dumbbell press', 3, 8, 12, 'Incline machine press'],
    ['One-arm dumbbell row', 3, 8, 12, 'Machine row'],
    ['Assisted pull-up', 3, 6, 10, 'Lat pulldown'],
    ['Lateral raise', 3, 12, 15, 'Cable lateral raise'],
    ['Face pull', 2, 12, 15, 'Rear-delt fly'],
    ['Hammer curl', 2, 10, 12, 'Rope curl'],
  ],
  'Lower B': [
    ['Leg press', 3, 10, 12, 'Hack squat'],
    ['Hip thrust', 3, 8, 12, 'Glute bridge'],
    ['Walking lunges', 2, 10, 12, 'Split squat'],
    ['Seated leg curl', 2, 10, 15, 'Lying leg curl'],
    ['Seated calf raise', 2, 12, 15, 'Standing calf raise'],
    ['Cable crunch', 2, 12, 15, 'Dead bug'],
  ],
  Push: [
    ['Machine chest press', 3, 8, 12, 'Dumbbell bench press'],
    ['Seated dumbbell shoulder press', 3, 8, 12, 'Machine shoulder press'],
    ['Incline dumbbell press', 2, 10, 12, 'Push-ups'],
    ['Lateral raise', 3, 12, 15, 'Cable lateral raise'],
    ['Triceps pushdown', 3, 10, 15, 'Overhead dumbbell extension'],
  ],
  Pull: [
    ['Lat pulldown', 3, 8, 12, 'Assisted pull-up'],
    ['Chest-supported dumbbell row', 3, 8, 12, 'Seated cable row'],
    ['Face pull', 2, 12, 15, 'Rear-delt fly'],
    ['Dumbbell curl', 3, 10, 12, 'Cable curl'],
    ['Hammer curl', 2, 10, 12, 'Rope curl'],
  ],
  Legs: [
    ['Leg press', 3, 10, 12, 'Hack squat'],
    ['Hip thrust', 3, 8, 12, 'Glute bridge'],
    ['Leg extension', 2, 10, 15, 'Split squat'],
    ['Seated leg curl', 3, 10, 15, 'Lying leg curl'],
    ['Standing calf raise', 3, 12, 15, 'Seated calf raise'],
  ],
};

// Weekdays are Sunday-first (0 = Sunday), like the rest of Shavit.
// Each plan is a list of sessions; the week is arranged around the days the person picks.
// kind: what a session asks of the body, used to keep hard days apart.
const L = (name, kind) => ({ name, type: 'lift', kind, minutes: 60 });
const R = (name, kind, minutes) => ({ name, type: 'run', kind, minutes });
export const STARTER_PLANS = [
  {
    id: '2',
    days: 2,
    lifts: 2,
    runs: 0,
    title: 'Full body',
    note: 'Two full-body workouts. A great start.',
    sessions: [L('Full body A', 'full'), L('Full body B', 'full')],
    defaultDays: [1, 4],
  },
  {
    id: '3',
    days: 3,
    lifts: 3,
    runs: 0,
    title: 'Full body',
    note: 'Three full-body workouts with a rest day between.',
    sessions: [L('Full body A', 'full'), L('Full body B', 'full'), L('Full body C', 'full')],
    defaultDays: [1, 3, 5],
  },
  {
    id: '4',
    days: 4,
    lifts: 4,
    runs: 0,
    title: 'Upper and lower',
    note: 'Upper and lower body twice a week.',
    sessions: [
      L('Upper A', 'upper'),
      L('Lower A', 'lower'),
      L('Upper B', 'upper'),
      L('Lower B', 'lower'),
    ],
    defaultDays: [1, 2, 4, 5],
  },
  {
    id: '5',
    days: 5,
    lifts: 5,
    runs: 0,
    title: 'Upper, lower, push, pull, legs',
    note: 'For keen beginners: every muscle twice a week.',
    sessions: [
      L('Upper A', 'upper'),
      L('Lower A', 'lower'),
      L('Push', 'upper'),
      L('Pull', 'upper'),
      L('Legs', 'lower'),
    ],
    defaultDays: [1, 2, 4, 5, 6],
  },
  {
    id: '2+2',
    days: 4,
    lifts: 2,
    runs: 2,
    title: 'Full body + easy runs',
    note: 'Two full-body workouts and two easy runs.',
    sessions: [
      L('Full body A', 'full'),
      L('Full body B', 'full'),
      R('Easy run', 'easy', 25),
      R('Long easy run', 'long', 35),
    ],
    defaultDays: [1, 2, 4, 6],
  },
  {
    id: '3+2',
    days: 5,
    lifts: 3,
    runs: 2,
    title: 'Full body + easy runs',
    note: 'Three full-body workouts and two easy runs.',
    sessions: [
      L('Full body A', 'full'),
      L('Full body B', 'full'),
      L('Full body C', 'full'),
      R('Easy run', 'easy', 30),
      R('Long easy run', 'long', 40),
    ],
    defaultDays: [1, 2, 3, 5, 6],
  },
  {
    id: '3+3',
    days: 6,
    lifts: 3,
    runs: 3,
    title: 'Lower, upper, full body + 3 runs',
    note: 'Three lifts, two easy runs and one interval session.',
    sessions: [
      L('Lower A', 'lower'),
      L('Upper A', 'upper'),
      L('Full body A', 'full'),
      R('Easy run', 'easy', 30),
      R('Intervals', 'intervals', 30),
      R('Long easy run', 'long', 45),
    ],
    defaultDays: [0, 1, 2, 3, 4, 6],
  },
  {
    id: '4+3',
    days: 6,
    lifts: 4,
    runs: 3,
    title: 'Upper and lower + 3 runs',
    note: 'For keen hybrids: four lifts and three runs.',
    sessions: [
      L('Lower A', 'lower'),
      L('Upper A', 'upper'),
      L('Lower B', 'lower'),
      L('Upper B', 'upper'),
      R('Easy run', 'easy', 30),
      R('Intervals', 'intervals', 30),
      R('Long easy run', 'long', 50),
    ],
    defaultDays: [0, 1, 2, 3, 4, 5],
  },
];

export const starterPlan = (id) => STARTER_PLANS.find((p) => p.id === String(id));
export const liftNames = (plan) => [
  ...new Set(plan.sessions.filter((s) => s.type === 'lift').map((s) => s.name)),
];

// What each run asks for, shown on the run's screen.
export const RUN_GUIDES = {
  'Easy run': {
    how: 'An easy, steady run. Keep it slow enough that you could talk in full sentences the whole way.',
    swap: 'No time outside? An easy run on the treadmill, or the StairMaster at an easy pace.',
  },
  'Long easy run': {
    how: 'Your longest run of the week, at the same easy, chatty pace. Walk breaks are fine.',
    swap: 'Can’t run long? A brisk incline walk on the treadmill for the same time.',
  },
  Intervals: {
    how: '10 min easy, then 6 × (1 min fast + 2 min walk or jog), then 5 min easy. Fast means hard but controlled, not a sprint.',
    swap: 'Same pattern on the treadmill or the StairMaster.',
  },
};
export const runGuide = (name) => RUN_GUIDES[String(name).trim()] ?? null;

// The fewest days a plan fits in: an easy run can share a day with a lift.
export const minDays = (plan) =>
  plan.sessions.length - plan.sessions.filter((s) => s.kind === 'easy').length;
export const TIMES = { morning: '07:00', midday: '12:30', evening: '18:00' };
const HARD = new Set(['lower', 'full', 'intervals']);
// A day can hold two sessions only as an easy run (morning) with a lift (evening).
const doubleCost = (a, b) => {
  const [run, lift] = a.type === 'run' ? [a, b] : [b, a];
  if (run.type !== 'run' || lift.type !== 'lift' || run.kind !== 'easy') return null;
  // Expensive on purpose: only used when there aren't enough free days.
  return 30 + { upper: 0, full: 4, lower: 8 }[lift.kind];
};

/**
 * Places a plan's sessions on the days the person can train, keeping hard days apart,
 * the same kind of lift off back-to-back days, and doubling up only when there are too few days.
 * Returns { week, doubled } (week: 7 lists of sessions) or null when it can't fit.
 */
export function arrangeWeek(plan, days) {
  const free = [...new Set(days)].sort((a, b) => a - b);
  const sessions = [...plan.sessions].sort(
    (a, b) => Number(HARD.has(b.kind)) - Number(HARD.has(a.kind)),
  );
  if (!free.length || sessions.length > free.length * 2) return null;
  const gap = (a, b) => {
    const d = Math.abs(a - b);
    return Math.min(d, 7 - d);
  };
  let best = null,
    bestCost = Infinity;
  const at = new Array(sessions.length);
  const load = new Map(free.map((d) => [d, []]));
  const cost = () => {
    let c = 0;
    for (const [, list] of load) if (list.length === 2) c += doubleCost(list[0], list[1]);
    for (let i = 0; i < sessions.length; i++)
      for (let j = i + 1; j < sessions.length; j++) {
        const a = sessions[i],
          b = sessions[j],
          g = gap(at[i], at[j]);
        if (g === 0) continue;
        if (g === 2 && a.type === 'lift' && b.type === 'lift' && a.kind === b.kind) c += 0.5;
        if (g === 1) {
          if (HARD.has(a.kind) && HARD.has(b.kind)) c += 10;
          if (a.type === 'lift' && b.type === 'lift' && a.kind === b.kind) c += 6;
          if (
            (a.kind === 'long' && b.kind === 'lower') ||
            (b.kind === 'long' && a.kind === 'lower')
          )
            c += 4;
          if (
            (a.kind === 'long' && b.kind === 'intervals') ||
            (b.kind === 'long' && a.kind === 'intervals')
          )
            c += 4;
        }
      }
    // Long runs of training days in a row.
    const used = new Set(at);
    let run = 0,
      longest = 0;
    for (let k = 0; k < 14; k++) {
      run = used.has(k % 7) ? run + 1 : 0;
      longest = Math.max(longest, Math.min(run, 7));
    }
    if (longest > 3) c += (longest - 3) * 2;
    // Ties: keep the plan's own order of sessions through the week.
    for (let i = 0; i < sessions.length; i++)
      for (let j = 0; j < sessions.length; j++)
        if (
          plan.sessions.indexOf(sessions[i]) < plan.sessions.indexOf(sessions[j]) &&
          at[i] > at[j]
        )
          c += 0.05;
    // Given the choice, the plan's usual days.
    for (const d of at) if (!plan.defaultDays.includes(d)) c += 0.3;
    if (used.size === 7) c += 40; // keep a rest day, even if that means doubling up
    // Spread out: every two training days in a row costs a little.
    for (const d of used) if (used.has((d + 1) % 7)) c += 1;
    // Keep A before B before C within the week.
    for (let i = 0; i < sessions.length; i++)
      for (let j = 0; j < sessions.length; j++)
        if (
          sessions[i].name < sessions[j].name &&
          sessions[i].name.slice(0, -1) === sessions[j].name.slice(0, -1) &&
          at[i] > at[j]
        )
          c += 0.5;
    return c;
  };
  const place = (i, partial) => {
    if (partial >= bestCost) return;
    if (i === sessions.length) {
      const c = cost();
      if (c < bestCost) [best, bestCost] = [[...at], c];
      return;
    }
    for (const d of free) {
      const list = load.get(d);
      if (list.length === 2) continue;
      let add = 0;
      if (list.length === 1) {
        const dc = doubleCost(list[0], sessions[i]);
        if (dc == null) continue;
        add = dc;
      }
      list.push(sessions[i]);
      at[i] = d;
      place(i + 1, partial + add);
      list.pop();
    }
  };
  place(0, 0);
  if (!best) return null;
  const week = Array.from({ length: 7 }, () => []);
  sessions.forEach((s, i) => week[best[i]].push(s));
  // On a double day the run goes first (morning).
  for (const list of week)
    list.sort((a, b) => (a.type === 'run' ? -1 : 0) - (b.type === 'run' ? -1 : 0));
  return { week, doubled: week.filter((l) => l.length === 2).length };
}
// The plan's workouts as Shavit exercises: one light warm-up set on the first exercise,
// then working sets starting at the low end of the rep range.
export function starterExercises(workout) {
  return (W[workout] ?? []).map(([name, sets, low, high, alt], i) => ({
    id: uid(),
    name,
    note: `${sets} × ${low}–${high} reps. Stop with about 2 reps left. All sets hit ${high}? Add a little weight.`,
    alt,
    sets: [
      ...(i === 0 ? [{ kind: 'warmup', kg: 0, reps: 10, done: false }] : []),
      ...Array.from({ length: sets }, () => ({ kind: 'working', kg: 0, reps: low, done: false })),
    ],
  }));
}

// The weekly schedule for a plan, in the shape the schedule editor reads.
// `days` are the weekdays the person can train; `when` is morning, midday or evening.
export function starterSchedule(id, days, when = 'evening') {
  const plan = starterPlan(id);
  const arranged = plan && arrangeWeek(plan, days ?? plan.defaultDays);
  if (!arranged) return null;
  return arranged.week.map((list) =>
    list.map((s) => ({
      id: uid(),
      name: s.name,
      type: s.type,
      time:
        list.length === 2
          ? s.type === 'run'
            ? TIMES.morning
            : when === 'morning'
              ? TIMES.evening
              : TIMES[when]
          : TIMES[when],
      duration: s.minutes,
    })),
  );
}

// Adds the plan's workouts to the saved plans. A saved plan with the same name and its own
// exercises is kept as it is. Returns the names that were added.
export function addStarterTemplates(state, days, names) {
  const plan = starterPlan(days);
  if (!plan) return [];
  const added = [];
  for (const name of liftNames(plan)) {
    if (names && !names.includes(name)) continue;
    const existing = state.templates.find((t) => t.name === name);
    if (existing?.exercises.length) continue;
    const exercises = starterExercises(name);
    if (existing) existing.exercises = exercises;
    else state.templates.push({ id: uid(), name, exercises });
    added.push(name);
  }
  return added;
}
