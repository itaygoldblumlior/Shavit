// Help for new gym goers: an exercise's how-to (from the bundled exercise library),
// a first-session weight guide, and short gym basics.
import { loadExercises, matchExercise, searchExercises, photoUrl } from './exercise-db.js';

const esc = (s) =>
  String(s ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
const cap = (s) => String(s ?? '').replace(/^./, (c) => c.toUpperCase());

// Things that commonly go wrong, for the lifts beginners meet first (Shavit's own short notes).
const WATCH = {
  Barbell_Squat: [
    'Knees cave in: push them out over your toes.',
    'Heels lift: sit back and keep your whole foot down.',
    'Rounding at the bottom: only go as low as you can with a flat back.',
  ],
  Goblet_Squat: [
    'Keep the weight close to your chest and your elbows inside your knees.',
    'Heels stay down; go as deep as your back stays flat.',
  ],
  Leg_Press: [
    'Don’t let your lower back peel off the pad at the bottom.',
    'Don’t lock your knees hard at the top.',
  ],
  'Barbell_Bench_Press_-_Medium_Grip': [
    'Bouncing the bar off your chest: touch lightly and press.',
    'Elbows flared straight out: tuck them a little, about 45°.',
    'Use a spotter or safety bars when it gets heavy.',
  ],
  Dumbbell_Bench_Press: [
    'Lower slowly until you feel a stretch, not further.',
    'Keep your wrists straight over your elbows.',
  ],
  Incline_Dumbbell_Press: [
    'A low incline (about 30°) is plenty.',
    'Keep your shoulder blades pulled back on the bench.',
  ],
  Romanian_Deadlift: [
    'Rounding your back: push your hips back, keep the bar close to your legs.',
    'It’s a hinge, not a squat: knees only slightly bent.',
  ],
  'Stiff-Legged_Dumbbell_Deadlift': [
    'Push your hips back and keep the dumbbells close to your legs.',
    'Stop when your back starts to round.',
  ],
  Barbell_Deadlift: [
    'Bar drifting forward: keep it over your mid-foot, touching your legs.',
    'Back rounding: brace first, then push the floor away.',
  ],
  'Wide-Grip_Lat_Pulldown': [
    'Leaning way back to move the weight: stay mostly upright.',
    'Pull the bar to your upper chest, not behind your neck.',
  ],
  Seated_Cable_Rows: [
    'Rocking your body: keep your torso still and pull with your back.',
    'Squeeze your shoulder blades together at the end.',
  ],
  'One-Arm_Dumbbell_Row': [
    'Twisting to lift the weight: keep your hips and shoulders square.',
    'Pull your elbow toward your hip.',
  ],
  Seated_Dumbbell_Press: [
    'Arching your lower back: keep your ribs down and your back on the pad.',
    'Don’t clank the dumbbells together at the top.',
  ],
  Barbell_Hip_Thrust: [
    'Arching your lower back at the top: tuck your chin and ribs, squeeze your glutes.',
    'Feet too far away: shins should be about vertical at the top.',
  ],
  Side_Lateral_Raise: [
    'Swinging the weight: go lighter and lift slowly.',
    'Stop at shoulder height; lead with your elbows.',
  ],
  Dumbbell_Bicep_Curl: [
    'Swinging your body: keep your elbows by your sides.',
    'Lower slowly; don’t drop the weight.',
  ],
  Triceps_Pushdown: [
    'Elbows drifting forward: pin them to your sides.',
    'Only your forearms move.',
  ],
  Pushups: [
    'Hips sagging: squeeze your glutes and keep one straight line.',
    'Too hard for now? Hands on a bench makes it easier.',
  ],
  Split_Squats: [
    'Front knee caving in: keep it over your middle toes.',
    'Short steps make it harder on balance: take a long stance.',
  ],
  Split_Squat_with_Dumbbells: [
    'Front knee caving in: keep it over your middle toes.',
    'Go down slowly; the back knee almost touches the floor.',
  ],
};

/** What weight to start with, by equipment. Honest and general: it never knows your strength. */
export function startingWeight(entry) {
  const eq = entry?.equipment ?? '';
  const how =
    eq === 'barbell'
      ? 'Start with the empty bar. A standard Olympic bar weighs 20 kg; some gyms also have lighter bars, so check.'
      : eq === 'dumbbell'
        ? 'Start with light dumbbells, the kind you could lift 15 times.'
        : eq === 'machine' || eq === 'cable'
          ? 'Start near the top of the stack, with one of the lightest settings.'
          : eq === 'body only'
            ? 'Your bodyweight is the weight. Make it easier if you need to (hands on a bench, a shorter range).'
            : 'Start light: technique first, weight later.';
  return `<section class="howto-guide"><h3>First time? Pick a starting weight</h3><ol><li>${how}</li><li>Do a set of 10. If it felt easy, with 4 or more reps left, add a little weight for the next set.</li><li>Your working weight is one you can lift for the plan’s reps with good form and about 2 reps left.</li><li>Next time, Shavit shows your last weight beside each set. When every set reaches the top of the rep range, add a little.</li></ol></section>`;
}

function entryView(entry, asked) {
  const photos = Array.from(
    { length: entry.photos },
    (_, i) =>
      `<figure><img src="${photoUrl(entry, i)}" alt="${esc(entry.name)}, ${i ? 'finish' : 'start'} position" loading="lazy" width="280" height="187"><figcaption>${i ? 'Finish' : 'Start'}</figcaption></figure>`,
  ).join('');
  const muscles = [
    ...entry.primary.map((m) => `<b>${esc(cap(m))}</b>`),
    ...entry.secondary.map((m) => esc(cap(m))),
  ].join(', ');
  const watch = WATCH[entry.id];
  return `${entry.name.toLowerCase() !== String(asked).toLowerCase() ? `<p class="muted howto-match">Shown as “${esc(entry.name)}” in the exercise library.</p>` : ''}<div class="howto-photos">${photos}</div><p class="howto-tags">${[
    entry.level,
    entry.equipment,
    entry.mechanic,
  ]
    .filter(Boolean)
    .map((t) => `<span>${esc(cap(t))}</span>`)
    .join(
      '',
    )}</p>${muscles ? `<p class="howto-muscles"><span class="muted">Works</span> ${muscles}</p>` : ''}<h3>How to do it</h3><ol class="howto-steps">${entry.steps.map((s) => `<li>${esc(s)}</li>`).join('')}</ol>${watch ? `<section class="howto-watch"><h3>Watch out for</h3><ul>${watch.map((w) => `<li>${esc(w)}</li>`).join('')}</ul></section>` : ''}${entry.category === 'strength' || entry.category === 'powerlifting' ? startingWeight(entry) : ''}`;
}

/** Opens the how-to sheet for an exercise name from a plan or workout. */
export async function openHowTo(name) {
  document.getElementById('howto')?.remove();
  const dialog = document.createElement('dialog');
  dialog.id = 'howto';
  dialog.className = 'howto';
  dialog.setAttribute('aria-labelledby', 'howto-title');
  dialog.innerHTML = `<div class="howto-head"><h2 id="howto-title">${esc(name)}</h2><button class="icon" data-howto-close aria-label="Close">×</button></div><div class="howto-body" aria-live="polite"><p class="muted">Opening the exercise library…</p></div>`;
  document.body.append(dialog);
  dialog.addEventListener('close', () => dialog.remove());
  dialog.querySelector('[data-howto-close]').onclick = () => dialog.close();
  dialog.showModal();
  const body = dialog.querySelector('.howto-body');
  let library;
  try {
    library = await loadExercises();
  } catch (e) {
    body.innerHTML = `<p class="error">${esc(e.message)}</p>`;
    return;
  }
  const show = (entry) => {
    body.innerHTML =
      entryView(entry, name) +
      `<p class="muted howto-credit">From free-exercise-db, a public-domain exercise library.</p>`;
    body.scrollTop = 0;
  };
  const found = matchExercise(name, library);
  if (found) return show(found);
  body.innerHTML = `<p>Shavit doesn’t know “${esc(name)}” yet. Search the library for the closest one:</p><label for="howto-search">Search exercises</label><input id="howto-search" type="search" autocomplete="off" value=""><div class="howto-results" role="list"></div>`;
  const input = body.querySelector('#howto-search'),
    list = body.querySelector('.howto-results');
  const run = () => {
    const results = searchExercises(input.value, library);
    list.innerHTML = results.length
      ? results
          .map(
            (e) =>
              `<button type="button" role="listitem" class="list-row" data-howto-pick="${esc(e.id)}">${esc(e.name)}<small>${esc(cap(e.equipment ?? ''))}</small></button>`,
          )
          .join('')
      : input.value.trim()
        ? '<p class="muted">Nothing found. Try one word, like “row” or “press”.</p>'
        : '';
    list
      .querySelectorAll('[data-howto-pick]')
      .forEach((b) => (b.onclick = () => show(library.find((e) => e.id === b.dataset.howtoPick))));
  };
  input.oninput = run;
  input.value = String(name).split(/\s+/).slice(-1)[0] ?? '';
  run();
}

/** Short explainers for people new to the gym (More → Help & tour). */
export const GYM_BASICS = [
  [
    'Sets and reps',
    'A rep is one lift. A set is a group of reps done in a row, then a rest. “3 × 8–12” means 3 sets of 8 to 12 reps each.',
  ],
  [
    'Warm-up sets',
    'Before your first exercise, do one or two light sets of about 10 reps. They get your joints and muscles ready; Shavit marks them as warm-ups so they don’t count as work.',
  ],
  [
    'How heavy?',
    'Pick a weight you can lift for the plan’s reps with good form and about 2 reps left in the tank. When every set reaches the top of the range, add a little weight next time.',
  ],
  [
    'Rest between sets',
    'About 1–2 minutes for most exercises, 2–3 for big ones like squats and bench press. Shavit’s rest timer counts it for you.',
  ],
  [
    'Sore the next days?',
    'Mild soreness a day or two after a new exercise is normal and fades as you get used to it. Sharp pain, or pain in a joint, is not: stop that exercise and get it checked if it doesn’t go away.',
  ],
  [
    'Rest days',
    'Muscles grow while you rest. Rest days are part of the plan, and they never break your streak in Shavit.',
  ],
  [
    'Gym manners',
    'Put weights back where you found them, wipe the bench after you use it, don’t sit on a machine on your phone between sets when it’s busy, and ask “can I work in?” to share equipment.',
  ],
  [
    'Getting help',
    'Not sure about a machine? Ask a coach at your gym to show you once. It’s their job, and nobody minds.',
  ],
];
export const gymBasicsView = () =>
  `<section class="card gym-basics"><h2>Gym basics</h2><p class="muted">New to the gym? The short version of everything.</p>${GYM_BASICS.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</section>`;
