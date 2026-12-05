// The exercise library: free-exercise-db (public domain, github.com/yuhonas/free-exercise-db),
// trimmed to strength, cardio and stretching moves for beginners and intermediates.
// It ships with the app in public/exercises/ (data + small photos), so it works offline.
// The data is loaded only when someone opens an exercise's how-to.

// Shavit names (and common gym names) → library ids, for names the word match would miss.
export const ALIASES = {
  'bench press': 'Barbell_Bench_Press_-_Medium_Grip',
  'barbell bench press': 'Barbell_Bench_Press_-_Medium_Grip',
  'dumbbell bench press': 'Dumbbell_Bench_Press',
  'incline dumbbell press': 'Incline_Dumbbell_Press',
  'incline bench press': 'Barbell_Incline_Bench_Press_-_Medium_Grip',
  'incline bench': 'Barbell_Incline_Bench_Press_-_Medium_Grip',
  'pec deck': 'Butterfly',
  'chest fly': 'Dumbbell_Flyes',
  'cable fly': 'Flat_Bench_Cable_Flyes',
  'skull crusher': 'EZ-Bar_Skullcrusher',
  'skull crushers': 'EZ-Bar_Skullcrusher',
  'incline machine press': 'Leverage_Incline_Chest_Press',
  'machine chest press': 'Leverage_Chest_Press',
  'chest press': 'Leverage_Chest_Press',
  'push-ups': 'Pushups',
  'push ups': 'Pushups',
  'close-grip push-up': 'Close-Grip_Push-Up_off_of_a_Dumbbell',
  pushups: 'Pushups',
  'back squat': 'Barbell_Squat',
  squat: 'Barbell_Squat',
  'goblet squat': 'Goblet_Squat',
  'hack squat': 'Hack_Squat',
  'leg press': 'Leg_Press',
  'leg press calf raise': 'Calf_Press_On_The_Leg_Press_Machine',
  'bulgarian split squat': 'Split_Squat_with_Dumbbells',
  'split squat': 'Split_Squats',
  'walking lunges': 'Bodyweight_Walking_Lunge',
  lunges: 'Dumbbell_Lunges',
  'romanian deadlift': 'Romanian_Deadlift',
  rdl: 'Romanian_Deadlift',
  'dumbbell romanian deadlift': 'Stiff-Legged_Dumbbell_Deadlift',
  sldl: 'Stiff-Legged_Barbell_Deadlift',
  'stiff leg deadlift': 'Stiff-Legged_Barbell_Deadlift',
  'stiff-leg deadlift': 'Stiff-Legged_Barbell_Deadlift',
  deadlift: 'Barbell_Deadlift',
  'hip thrust': 'Barbell_Hip_Thrust',
  'glute bridge': 'Barbell_Glute_Bridge',
  'back extension': 'Hyperextensions_Back_Extensions',
  'lying leg curl': 'Lying_Leg_Curls',
  'seated leg curl': 'Seated_Leg_Curl',
  'leg curl': 'Lying_Leg_Curls',
  'leg extension': 'Leg_Extensions',
  'standing calf raise': 'Standing_Calf_Raises',
  'seated calf raise': 'Seated_Calf_Raise',
  'calf raise': 'Standing_Calf_Raises',
  'lat pulldown': 'Wide-Grip_Lat_Pulldown',
  'assisted pull-up': 'Band_Assisted_Pull-Up',
  'pull-up': 'Pullups',
  'pull-ups': 'Pullups',
  'seated cable row': 'Seated_Cable_Rows',
  'cable row': 'Seated_Cable_Rows',
  'one-arm dumbbell row': 'One-Arm_Dumbbell_Row',
  'dumbbell row': 'One-Arm_Dumbbell_Row',
  'chest-supported dumbbell row': 'Dumbbell_Incline_Row',
  'chest-supported row': 'Dumbbell_Incline_Row',
  'machine row': 'Leverage_High_Row',
  'high back rows': 'Leverage_High_Row',
  'barbell row': 'Bent_Over_Barbell_Row',
  'face pull': 'Face_Pull',
  'rear-delt fly': 'Reverse_Machine_Flyes',
  'seated dumbbell shoulder press': 'Seated_Dumbbell_Press',
  'shoulder press': 'Seated_Dumbbell_Press',
  'machine shoulder press': 'Leverage_Shoulder_Press',
  'overhead press': 'Standing_Military_Press',
  ohp: 'Standing_Military_Press',
  'lateral raise': 'Side_Lateral_Raise',
  'cable lateral raise': 'Cable_Seated_Lateral_Raise',
  'triceps pushdown': 'Triceps_Pushdown',
  'tricep pushdown': 'Triceps_Pushdown',
  'overhead dumbbell extension': 'Standing_Dumbbell_Triceps_Extension',
  'overhead extension': 'Standing_Dumbbell_Triceps_Extension',
  'dumbbell curl': 'Dumbbell_Bicep_Curl',
  'bicep curl': 'Dumbbell_Bicep_Curl',
  curl: 'Dumbbell_Bicep_Curl',
  'cable curl': 'Standing_Biceps_Cable_Curl',
  'hammer curl': 'Hammer_Curls',
  'rope curl': 'Cable_Hammer_Curls_-_Rope_Attachment',
  'dead bug': 'Dead_Bug',
  'cable crunch': 'Cable_Crunch',
  'pallof press': 'Pallof_Press',
  'hanging knee raise': 'Hanging_Leg_Raise',
  plank: 'Plank',
  treadmill: 'Jogging_Treadmill',
  stairmaster: 'Stairmaster',
};

const SHORT = {
  db: 'dumbbell',
  bb: 'barbell',
  kb: 'kettlebell',
  tricep: 'triceps',
  bicep: 'biceps',
};
const STOP = new Set(['the', 'a', 'with', 'on', 'of', 'and', '-', 'grip', 'medium']);
export const tokens = (name) =>
  String(name)
    .toLowerCase()
    .replace(/[()_,/]/g, ' ')
    .split(/[\s]+/)
    .map((w) => w.replace(/[^a-z0-9-]/g, ''))
    .map((w) => SHORT[w] ?? w)
    .map((w) => (w.length > 3 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w))
    .filter((w) => w && !STOP.has(w));

/** The library entry for a Shavit exercise name, or null when nothing fits well enough. */
export function matchExercise(name, library) {
  const key = String(name).trim().toLowerCase();
  if (!key) return null;
  const byId = (id) => library.find((e) => e.id === id) ?? null;
  if (ALIASES[key]) return byId(ALIASES[key]);
  const exact = library.find((e) => e.name.toLowerCase() === key);
  if (exact) return exact;
  // Word match: every word the person typed must appear; fewer extra words wins.
  const want = tokens(name);
  if (!want.length) return null;
  let best = null,
    bestScore = 0;
  for (const e of library) {
    const have = tokens(e.name);
    if (!want.every((w) => have.includes(w))) continue;
    const score = want.length / have.length + (e.level === 'beginner' ? 0.01 : 0);
    if (score > bestScore) [best, bestScore] = [e, score];
  }
  return bestScore >= 0.5 ? best : null;
}

/** Library search for the exercise picker: every word must appear somewhere in the name. */
export function searchExercises(query, library, limit = 20) {
  const want = tokens(query);
  if (!want.length) return [];
  return library
    .filter((e) => {
      const have = tokens(e.name);
      return want.every((w) => have.some((h) => h.startsWith(w)));
    })
    .slice(0, limit);
}

let loading = null;
/** Loads the library once (about 650 kB of JSON, from the app itself, never the internet). */
export function loadExercises(base = '') {
  loading ??= fetch(`${base}/exercises/exercises.json`).then((r) => {
    if (!r.ok) throw new Error('Could not open the exercise library.');
    return r.json();
  });
  loading.catch(() => (loading = null));
  return loading;
}
export const photoUrl = (entry, i, base = '') => `${base}/exercises/img/${entry.id}-${i}.webp`;
