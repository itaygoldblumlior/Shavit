// "Make it fit me": a beginner program built from a few answers (goal, experience, days,
// minutes, equipment, what to go easy on). Pure functions; the exercises are ones the
// bundled exercise library knows, so every one has a How to.
import { uid } from './helper-model.js';
import { starterPlan } from './starter-plans.js';

// Equipment the person has: gym = everything; dumbbells = dumbbells, a bench and bodyweight;
// machines = machines, cables and bodyweight; body = bodyweight only.
export const EQUIPMENT = {
  gym: 'Full gym',
  dumbbells: 'Dumbbells',
  machines: 'Machines',
  body: 'Bodyweight',
};
export const GOALS = { muscle: 'Muscle', strength: 'Strength', fitness: 'Fitness' };
export const EXPERIENCE = { new: 'Brand new', some: 'Under 6 months', more: '6+ months' };
export const AVOID = { knees: 'Knees', back: 'Lower back', shoulders: 'Shoulders' };
// Longer descriptions for the equipment choice.
export const EQUIPMENT_HINT =
  'Dumbbells = dumbbells and a bench. Machines = mostly machines and cables.';
export const MINUTES = [30, 45, 60, 75];

const G = 'gym',
  D = 'dumbbells',
  M = 'machines',
  B = 'body';
// Each movement: candidates in order of preference. eq = equipment that has it; avoid = skip it
// when going easy on that; iso = a small "isolation" exercise; notNew = not for someone brand new.
const C = (name, eq, opts = {}) => ({ name, eq, ...opts });
const MOVES = {
  squat: [
    C('Back squat', [G], { avoid: ['knees', 'back'], notNew: true }),
    C('Goblet squat', [G, D], { avoid: ['knees'] }),
    C('Leg press', [G, M], { kneeNote: true }),
    C('Bodyweight squat', [B], { avoid: ['knees'] }),
    C('Glute bridge', [G, D, M, B]),
  ],
  squat2: [
    C('Leg press', [G, M], { kneeNote: true }),
    C('Goblet squat', [G, D], { avoid: ['knees'] }),
    C('Bodyweight squat', [B], { avoid: ['knees'] }),
    C('Glute bridge', [G, D, M, B]),
  ],
  hinge: [
    C('Romanian deadlift', [G], { avoid: ['back'], notNew: true }),
    C('Dumbbell Romanian deadlift', [G, D], { avoid: ['back'] }),
    C('Hip thrust', [G, M]),
    C('Glute bridge', [D, B]),
  ],
  glutes: [C('Hip thrust', [G, M]), C('Glute bridge', [D, B])],
  lunge: [
    C('Bulgarian split squat', [G, D], { avoid: ['knees'] }),
    C('Walking lunges', [B], { avoid: ['knees'] }),
    C('Seated leg curl', [G, M]),
    C('Glute bridge', [D, B]),
  ],
  hpush: [
    C('Barbell bench press', [G], { avoid: ['shoulders'], notNew: true }),
    C('Dumbbell bench press', [G, D]),
    C('Machine chest press', [M]),
    C('Push-ups', [B]),
  ],
  hpush2: [
    C('Incline dumbbell press', [G, D]),
    C('Incline machine press', [M]),
    C('Push-ups', [B]),
  ],
  vpull: [
    C('Lat pulldown', [G, M]),
    C('Straight-arm dumbbell pullover', [D], { avoid: ['shoulders'] }),
    C('Inverted row', [B]),
  ],
  hpull: [C('Seated cable row', [G, M]), C('One-arm dumbbell row', [D]), C('Inverted row', [B])],
  hpull2: [
    C('Chest-supported dumbbell row', [G, D]),
    C('Machine row', [M]),
    C('Inverted row', [B]),
  ],
  vpush: [
    C('Seated dumbbell shoulder press', [G, D], { avoid: ['shoulders'] }),
    C('Machine shoulder press', [M], { avoid: ['shoulders'] }),
    C('Lateral raise', [G, D], { iso: true }),
    C('Cable lateral raise', [M], { iso: true }),
  ],
  hamstring: [
    C('Lying leg curl', [G, M], { iso: true }),
    C('Single leg glute bridge', [D, B], { iso: true }),
  ],
  quads: [C('Leg extension', [G, M], { iso: true, avoid: ['knees'] })],
  calves: [C('Standing calf raise', [G, M, D, B], { iso: true })],
  delts: [C('Lateral raise', [G, D], { iso: true }), C('Cable lateral raise', [M], { iso: true })],
  rear: [
    C('Face pull', [G, M], { iso: true }),
    C('Reverse flyes', [D], { iso: true }),
    C('Superman', [B], { iso: true, avoid: ['back'] }),
  ],
  biceps: [C('Dumbbell curl', [G, D], { iso: true }), C('Cable curl', [M], { iso: true })],
  triceps: [
    C('Triceps pushdown', [G, M], { iso: true }),
    C('Overhead dumbbell extension', [D], { iso: true, avoid: ['shoulders'] }),
    C('Close-grip push-up', [B], { iso: true }),
  ],
  core: [
    C('Dead bug', [G, D, M, B], { iso: true }),
    C('Cable crunch', [G, M], { iso: true, avoid: ['back'] }),
  ],
  core2: [C('Pallof press', [G, M], { iso: true }), C('Dead bug', [D, B], { iso: true })],
};

// Each workout lists movements in priority order; shorter sessions keep the first ones.
const WORKOUTS = {
  'Full body A': ['squat', 'hpush', 'vpull', 'hinge', 'vpush', 'core', 'biceps'],
  'Full body B': ['hinge', 'hpull', 'hpush2', 'squat2', 'hamstring', 'triceps', 'delts'],
  'Full body C': ['lunge', 'hpush', 'hpull2', 'glutes', 'delts', 'core2', 'calves'],
  'Upper A': ['hpush', 'vpull', 'vpush', 'hpull', 'triceps', 'biceps', 'rear'],
  'Lower A': ['squat', 'hinge', 'quads', 'hamstring', 'calves', 'core', 'lunge'],
  'Upper B': ['hpush2', 'hpull2', 'vpull', 'delts', 'rear', 'biceps', 'triceps'],
  'Lower B': ['squat2', 'glutes', 'lunge', 'hamstring', 'calves', 'core2', 'quads'],
  Push: ['hpush', 'vpush', 'hpush2', 'delts', 'triceps', 'core'],
  Pull: ['vpull', 'hpull2', 'rear', 'biceps', 'hpull', 'core2'],
  Legs: ['squat2', 'glutes', 'quads', 'hamstring', 'calves', 'lunge'],
};
export const exercisesFor = (minutes) => ({ 30: 4, 45: 5, 60: 6, 75: 7 })[minutes] ?? 6;

function pick(move, answers, used) {
  const ok = (c) =>
    c.eq.includes(answers.equipment) &&
    !(c.avoid ?? []).some((a) => answers.avoid.includes(a)) &&
    !(c.notNew && answers.experience === 'new');
  const options = MOVES[move].filter(ok);
  const choice = options.find((c) => !used.has(c.name)) ?? null;
  if (!choice) return null;
  // The swap: the next option that fits, else any other candidate that fits the equipment.
  const alt =
    options.find((c) => c !== choice) ??
    MOVES[move].find((c) => c !== choice && c.eq.includes(answers.equipment));
  return { ...choice, alt: alt?.name };
}

function dose(c, answers, first) {
  const { goal, experience, minutes } = answers;
  let [sets, low, high] = c.iso
    ? goal === 'strength'
      ? [2, 8, 12]
      : goal === 'fitness'
        ? [2, 12, 15]
        : [3, 10, 15]
    : goal === 'strength'
      ? experience === 'new'
        ? [3, 6, 10]
        : [4, 5, 8]
      : goal === 'fitness'
        ? [3, 10, 12]
        : [3, 8, 12];
  if (experience === 'new' && sets > 2 && !first) sets--;
  if (minutes <= 30 && sets > 2) sets--;
  if (minutes >= 75 && !c.iso) sets++;
  return { sets, low, high };
}

/** The workouts of a program: { name: exercises[] } in Shavit's plan format. */
export function buildProgram(answers) {
  const a = { avoid: [], ...answers };
  const plan = starterPlan(a.days);
  if (!plan) return {};
  const out = {};
  for (const name of new Set(Object.values(plan.week))) {
    const used = new Set(),
      exercises = [];
    for (const move of WORKOUTS[name]) {
      if (exercises.length >= exercisesFor(a.minutes)) break;
      const c = pick(move, a, used);
      if (!c) continue;
      used.add(c.name);
      const { sets, low, high } = dose(c, a, exercises.length === 0);
      const care =
        a.avoid.includes('knees') && c.kneeNote
          ? ' Going easy on knees: use a range that feels fine.'
          : '';
      exercises.push({
        id: uid(),
        name: c.name,
        note: `${sets} × ${low}–${high} reps. Stop with about 2 reps left. All sets hit ${high}? Add a little weight.${care}`,
        ...(c.alt ? { alt: c.alt } : {}),
        sets: [
          ...(exercises.length === 0 ? [{ kind: 'warmup', kg: 0, reps: 10, done: false }] : []),
          ...Array.from({ length: sets }, () => ({
            kind: 'working',
            kg: 0,
            reps: low,
            done: false,
          })),
        ],
      });
    }
    out[name] = exercises;
  }
  return out;
}

/** Saves a built program's workouts as plans, replacing plans with the same names. */
export function saveProgram(state, program, names) {
  const saved = [];
  for (const [name, exercises] of Object.entries(program)) {
    if (names && !names.includes(name)) continue;
    const existing = state.templates.find((t) => t.name === name);
    if (existing) existing.exercises = exercises;
    else state.templates.push({ id: uid(), name, exercises });
    saved.push(name);
  }
  return saved;
}
