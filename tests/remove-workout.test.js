import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  emptyState,
  activitiesOn,
  removeWorkoutFromDay,
  removeWorkoutEveryWeek,
  sessionKey,
  createSession,
  validateBackup,
} from '../helper-model.js';

// Sundays: 2026-11-29, 2026-12-06, 2026-12-13.
const setup = () => {
  const state = emptyState();
  state.onboarded = true;
  state.start = '2026-11-01';
  state.schedule[0] = [
    { id: 'up', name: 'Upper', type: 'lift', time: '17:30', duration: 60 },
    { id: 'run', name: 'Run', type: 'run', time: '07:00', duration: 45 },
  ];
  return state;
};

test('remove just one day: other weeks keep it, an unfinished session goes', () => {
  const state = setup();
  const s = createSession(state, '2026-12-06', state.schedule[0][0]);
  state.sessions[sessionKey('2026-12-06', 'up')] = s;
  removeWorkoutFromDay(state, '2026-12-06', 'up');
  assert.deepEqual(
    activitiesOn(state, '2026-12-06').map((a) => a.id),
    ['run'],
  );
  assert.deepEqual(
    activitiesOn(state, '2026-12-13').map((a) => a.id),
    ['up', 'run'],
  );
  assert.equal(state.sessions[sessionKey('2026-12-06', 'up')], undefined);
  validateBackup(structuredClone(state));
});

test('a finished workout cannot be removed', () => {
  const state = setup();
  state.sessions[sessionKey('2026-11-29', 'up')] = {
    ...createSession(state, '2026-11-29', state.schedule[0][0]),
    completed: true,
  };
  assert.throws(() => removeWorkoutFromDay(state, '2026-11-29', 'up'), /history/);
  assert.equal(activitiesOn(state, '2026-11-29').length, 2);
});

test('remove every week: from that day on; earlier days and finished ones keep it', () => {
  const state = setup();
  state.sessions[sessionKey('2026-11-29', 'up')] = {
    ...createSession(state, '2026-11-29', state.schedule[0][0]),
    completed: true,
  };
  removeWorkoutEveryWeek(state, '2026-12-13', 'up', '2026-12-05');
  assert.deepEqual(
    activitiesOn(state, '2026-11-29').map((a) => a.id),
    ['up', 'run'],
  );
  // 6 Dec is after "today" (5 Dec) but before the chosen day: it keeps Upper.
  assert.deepEqual(
    activitiesOn(state, '2026-12-06').map((a) => a.id),
    ['up', 'run'],
  );
  assert.deepEqual(
    activitiesOn(state, '2026-12-13').map((a) => a.id),
    ['run'],
  );
  assert.deepEqual(
    activitiesOn(state, '2026-12-20').map((a) => a.id),
    ['run'],
  );
  validateBackup(structuredClone(state));
});

test('every week on a past day starts from today, so the past never changes', () => {
  const state = setup();
  removeWorkoutEveryWeek(state, '2026-11-22', 'up', '2026-12-05');
  assert.deepEqual(
    activitiesOn(state, '2026-11-22').map((a) => a.id),
    ['run'],
  );
  assert.deepEqual(
    activitiesOn(state, '2026-11-29').map((a) => a.id),
    ['up', 'run'],
  );
  assert.deepEqual(
    activitiesOn(state, '2026-12-06').map((a) => a.id),
    ['run'],
  );
});

test('a one-off workout has no "every week"', () => {
  const state = setup();
  assert.throws(
    () => removeWorkoutEveryWeek(state, '2026-12-06', 'nope', '2026-12-05'),
    /only on this day/,
  );
});
