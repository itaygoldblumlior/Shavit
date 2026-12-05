import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  STARTER_PLANS,
  starterSchedule,
  starterExercises,
  addStarterTemplates,
} from '../starter-plans.js';
import {
  emptyState,
  validateBackup,
  createSession,
  swapExercise,
  sessionKey,
} from '../helper-model.js';

test('each starter plan trains on its number of days, and every exercise has a swap', () => {
  for (const plan of STARTER_PLANS) {
    const week = starterSchedule(plan.days);
    assert.equal(week.length, 7);
    assert.equal(week.filter((d) => d.length).length, plan.days);
    for (const name of new Set(Object.values(plan.week))) {
      const exercises = starterExercises(name);
      assert.ok(exercises.length >= 5, name);
      for (const e of exercises) {
        assert.ok(e.alt && e.alt !== e.name, e.name);
        assert.ok(e.sets.some((s) => s.kind === 'working'));
      }
      assert.equal(exercises[0].sets[0].kind, 'warmup');
    }
  }
});

test('adding a starter plan keeps a saved plan that already has exercises', () => {
  const state = emptyState();
  state.templates.push({
    id: 'mine',
    name: 'Upper A',
    exercises: [{ id: 'x', name: 'My press', note: '', sets: [] }],
  });
  const added = addStarterTemplates(state, 4);
  assert.deepEqual(added, ['Lower A', 'Upper B', 'Lower B']);
  assert.equal(state.templates.find((t) => t.name === 'Upper A').exercises[0].name, 'My press');
  // Only the names still in the week are added.
  const other = emptyState();
  assert.deepEqual(addStarterTemplates(other, 2, ['Full body A']), ['Full body A']);
});

test('backups accept the swap suggestion, and swapping suggests the original back', () => {
  const state = emptyState();
  state.onboarded = true;
  addStarterTemplates(state, 2);
  assert.equal(validateBackup(structuredClone(state)).templates.length, 2);
  const bad = structuredClone(state);
  bad.templates[0].exercises[0].alt = 5;
  assert.throws(() => validateBackup(bad));

  const date = '2026-11-30';
  const session = createSession(state, date, { id: 'a', name: 'Full body A', type: 'lift' });
  state.sessions[sessionKey(date, 'a')] = session;
  assert.equal(session.exercises[0].alt, 'Leg press');
  swapExercise(state, session, 0, 'Leg press');
  assert.equal(session.exercises[0].name, 'Leg press');
  assert.equal(session.exercises[0].alt, 'Goblet squat');
});

test('backups accept cardio sessions and reject bad cardio minutes', () => {
  const state = emptyState();
  state.onboarded = true;
  state.schedule[0] = [{ id: 'c', name: 'Treadmill', type: 'cardio', time: '18:00', duration: 30 }];
  const date = '2026-11-29';
  const s = createSession(state, date, state.schedule[0][0]);
  Object.assign(s, { minutes: 25, completed: true });
  state.sessions[sessionKey(date, 'c')] = s;
  assert.equal(validateBackup(structuredClone(state)).sessions[sessionKey(date, 'c')].minutes, 25);
  const bad = structuredClone(state);
  bad.sessions[sessionKey(date, 'c')].minutes = -1;
  assert.throws(() => validateBackup(bad));
});
