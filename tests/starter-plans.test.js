import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  STARTER_PLANS,
  starterSchedule,
  arrangeWeek,
  minDays,
  liftNames,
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

test('each starter plan fills its days, and every exercise has a swap', () => {
  for (const plan of STARTER_PLANS) {
    const week = starterSchedule(plan.id);
    assert.equal(week.length, 7);
    assert.equal(week.flat().length, plan.sessions.length, plan.id);
    assert.equal(week.flat().filter((a) => a.type === 'run').length, plan.runs, plan.id);
    for (const name of liftNames(plan)) {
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

test('the week fits around any free days: hard days apart, a rest day, doubling only when needed', () => {
  const HARD = new Set(['lower', 'full', 'intervals']);
  const all = [0, 1, 2, 3, 4, 5, 6];
  // Every set of free days, for every plan.
  for (const plan of STARTER_PLANS)
    for (let mask = 1; mask < 128; mask++) {
      const free = all.filter((d) => mask & (1 << d));
      const r = arrangeWeek(plan, free);
      const label = `${plan.id} on ${free}`;
      if (free.length < minDays(plan)) {
        assert.equal(r, null, label);
        continue;
      }
      assert.ok(r, label);
      const flat = r.week.flatMap((l, d) => l.map((s) => ({ ...s, d })));
      assert.equal(flat.length, plan.sessions.length, label);
      for (const x of flat) assert.ok(free.includes(x.d), label);
      // Two on one day only as an easy run (first) plus a lift.
      for (const l of r.week)
        if (l.length === 2) {
          assert.equal(l[0].kind, 'easy', label);
          assert.equal(l[1].type, 'lift', label);
        }
      // No doubling while a free day is left over.
      const used = r.week.filter((l) => l.length).length;
      if (r.doubled) assert.ok(used === free.length || used === 6, label);
      // A rest day whenever the plan has fewer than 7 sessions.
      if (plan.sessions.length < 7 || r.doubled) assert.ok(used < 7, label);
      // With enough room (all 7 days free), hard days are never back to back.
      if (free.length === 7)
        for (let d = 0; d < 7; d++) {
          const hard = (k) => r.week[k % 7].some((s) => HARD.has(s.kind));
          assert.ok(!(hard(d) && hard(d + 1)) || plan.id === '5', `${label}: day ${d}`);
        }
    }
});

test('times: morning, midday or evening; a double day runs in the morning and lifts in the evening', () => {
  const morning = starterSchedule('2+2', [1, 4, 6], 'morning');
  const day = morning.find((l) => l.length === 2);
  assert.deepEqual(
    day.map((a) => [a.type, a.time]),
    [
      ['run', '07:00'],
      ['lift', '18:00'],
    ],
  );
  assert.ok(
    starterSchedule('3', [1, 3, 5], 'midday')
      .flat()
      .every((a) => a.time === '12:30'),
  );
  assert.equal(starterSchedule('3+3', [1, 2, 3]), null);
});

test('adding a starter plan keeps a saved plan that already has exercises', () => {
  const state = emptyState();
  state.templates.push({
    id: 'mine',
    name: 'Upper A',
    exercises: [{ id: 'x', name: 'My press', note: '', sets: [] }],
  });
  const added = addStarterTemplates(state, '4');
  assert.deepEqual(added, ['Lower A', 'Upper B', 'Lower B']);
  assert.equal(state.templates.find((t) => t.name === 'Upper A').exercises[0].name, 'My press');
  // Only the names still in the week are added.
  const other = emptyState();
  assert.deepEqual(addStarterTemplates(other, '2', ['Full body A']), ['Full body A']);
});

test('backups accept the swap suggestion, and swapping suggests the original back', () => {
  const state = emptyState();
  state.onboarded = true;
  addStarterTemplates(state, '2');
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
