import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  buildProgram,
  saveProgram,
  EQUIPMENT,
  GOALS,
  EXPERIENCE,
  MINUTES,
  exercisesFor,
} from '../program-builder.js';
import { matchExercise } from '../exercise-db.js';
import { emptyState, validateBackup } from '../helper-model.js';

const library = JSON.parse(
  readFileSync(new URL('../public/exercises/exercises.json', import.meta.url)),
);
const AVOIDS = [[], ['knees'], ['back'], ['shoulders'], ['knees', 'back', 'shoulders']];

test('every combination builds full workouts whose exercises all have a How to', () => {
  for (const days of [2, 3, 4, 5])
    for (const equipment of Object.keys(EQUIPMENT))
      for (const goal of Object.keys(GOALS))
        for (const experience of Object.keys(EXPERIENCE))
          for (const minutes of MINUTES)
            for (const avoid of AVOIDS) {
              const program = buildProgram({ days, equipment, goal, experience, minutes, avoid });
              const label = JSON.stringify({ days, equipment, goal, experience, minutes, avoid });
              assert.ok(Object.keys(program).length >= 2, label);
              for (const [name, exercises] of Object.entries(program)) {
                // Bodyweight only has few pulling moves; everything else gets at least 3.
                assert.ok(
                  exercises.length >= (equipment === 'body' ? 2 : 3),
                  `${label} ${name}: ${exercises.length}`,
                );
                assert.ok(exercises.length <= exercisesFor(minutes), label);
                assert.equal(new Set(exercises.map((e) => e.name)).size, exercises.length, label);
                for (const e of exercises) {
                  assert.ok(matchExercise(e.name, library), `${e.name} has no How to`);
                  if (e.alt) assert.ok(matchExercise(e.alt, library), `${e.alt} has no How to`);
                }
              }
            }
});

test('answers change the program: no knee-heavy moves, no barbell for brand new, bodyweight only', () => {
  const names = (p) =>
    Object.values(p)
      .flat()
      .map((e) => e.name);
  const knees = names(
    buildProgram({
      days: 4,
      equipment: 'gym',
      goal: 'muscle',
      experience: 'more',
      minutes: 75,
      avoid: ['knees'],
    }),
  );
  for (const n of ['Back squat', 'Goblet squat', 'Bulgarian split squat', 'Leg extension'])
    assert.ok(!knees.includes(n), n);
  const fresh = names(
    buildProgram({ days: 4, equipment: 'gym', goal: 'strength', experience: 'new', minutes: 60 }),
  );
  assert.ok(!fresh.includes('Back squat') && !fresh.includes('Barbell bench press'));
  const home = names(
    buildProgram({ days: 3, equipment: 'body', goal: 'fitness', experience: 'new', minutes: 45 }),
  );
  for (const n of home)
    assert.ok(!/cable|machine|press$|pulldown/i.test(n) || n === 'Pallof press', n);
  const strong = buildProgram({
    days: 2,
    equipment: 'gym',
    goal: 'strength',
    experience: 'more',
    minutes: 60,
  })['Full body A'];
  assert.match(strong[0].note, /^4 × 5–8 reps/);
});

test('saving a program replaces plans with the same name, and backups accept it', () => {
  const state = emptyState();
  state.onboarded = true;
  state.templates.push({
    id: 'x',
    name: 'Full body A',
    exercises: [{ id: 'y', name: 'Old', note: '', sets: [] }],
  });
  const program = buildProgram({
    days: 2,
    equipment: 'dumbbells',
    goal: 'muscle',
    experience: 'some',
    minutes: 45,
  });
  assert.deepEqual(saveProgram(state, program), ['Full body A', 'Full body B']);
  assert.notEqual(state.templates.find((t) => t.name === 'Full body A').exercises[0].name, 'Old');
  assert.equal(validateBackup(structuredClone(state)).templates.length, 2);
});
