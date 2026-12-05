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
export const STARTER_PLANS = [
  {
    days: 2,
    title: 'Full body',
    note: 'Two full-body workouts. A great start.',
    week: { 1: 'Full body A', 4: 'Full body B' },
  },
  {
    days: 3,
    title: 'Full body',
    note: 'Three full-body workouts with a rest day between.',
    week: { 1: 'Full body A', 3: 'Full body B', 5: 'Full body C' },
  },
  {
    days: 4,
    title: 'Upper and lower',
    note: 'Upper and lower body twice a week.',
    week: { 1: 'Upper A', 2: 'Lower A', 4: 'Upper B', 5: 'Lower B' },
  },
  {
    days: 5,
    title: 'Upper, lower, push, pull, legs',
    note: 'For keen beginners: every muscle twice a week.',
    week: { 1: 'Upper A', 2: 'Lower A', 4: 'Push', 5: 'Pull', 6: 'Legs' },
  },
];

export const starterPlan = (days) => STARTER_PLANS.find((p) => p.days === Number(days));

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
export function starterSchedule(days, time = '17:30') {
  const plan = starterPlan(days);
  return Array.from({ length: 7 }, (_, i) =>
    plan?.week[i] ? [{ id: uid(), name: plan.week[i], type: 'lift', time, duration: 60 }] : [],
  );
}

// Adds the plan's workouts to the saved plans. A saved plan with the same name and its own
// exercises is kept as it is. Returns the names that were added.
export function addStarterTemplates(state, days, names) {
  const plan = starterPlan(days);
  if (!plan) return [];
  const added = [];
  for (const name of new Set(Object.values(plan.week))) {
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
