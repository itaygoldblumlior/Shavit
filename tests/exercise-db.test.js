import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { ALIASES, matchExercise, searchExercises, tokens } from '../exercise-db.js';
import { starterExercises, STARTER_PLANS, liftNames } from '../starter-plans.js';

const library = JSON.parse(
  readFileSync(new URL('../public/exercises/exercises.json', import.meta.url)),
);

test('the library ships with every photo it lists', () => {
  assert.ok(library.length > 700);
  for (const e of library)
    for (let i = 0; i < e.photos; i++)
      assert.ok(
        existsSync(new URL(`../public/exercises/img/${e.id}-${i}.webp`, import.meta.url)),
        e.id,
      );
});

test('every alias points at a real library exercise', () => {
  const ids = new Set(library.map((e) => e.id));
  for (const [name, id] of Object.entries(ALIASES)) assert.ok(ids.has(id), `${name} → ${id}`);
});

test('every starter-plan exercise and its swap has a how-to', () => {
  const names = new Set();
  for (const plan of STARTER_PLANS)
    for (const w of liftNames(plan))
      for (const e of starterExercises(w)) names.add(e.name).add(e.alt);
  for (const name of names) assert.ok(matchExercise(name, library), name);
});

test('matching: aliases, short forms, plurals; nonsense matches nothing', () => {
  assert.equal(matchExercise('Bench press', library).id, 'Barbell_Bench_Press_-_Medium_Grip');
  assert.equal(matchExercise('RDL', library).id, 'Romanian_Deadlift');
  assert.equal(matchExercise('Hammer curls', library).id, 'Hammer_Curls');
  assert.equal(matchExercise('Preacher curl', library).id, 'Preacher_Curl');
  assert.equal(matchExercise('Something I made up', library), null);
  assert.deepEqual(tokens('DB Rows'), ['dumbbell', 'row']);
  assert.ok(searchExercises('row', library).length > 3);
});
