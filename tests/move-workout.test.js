import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  emptyState,
  activitiesOn,
  retimeWorkoutEveryWeek,
  moveWorkoutEveryWeek,
  sessionKey,
  createSession,
  validateBackup,
} from '../helper-model.js';

// Mon 7 Dec 2026 is "today"; Tuesdays: 8, 15 Dec; Thursdays: 10, 17 Dec; last Tuesday: 1 Dec.
const TODAY = '2026-12-07';
const setup = () => {
  const state = emptyState();
  state.onboarded = true;
  state.start = '2026-11-01';
  state.schedule[2] = [{ id: 'legs', name: 'Legs', type: 'lift', time: '16:00', duration: 75 }];
  state.schedule[4] = [{ id: 'up', name: 'Upper', type: 'lift', time: '17:30', duration: 60 }];
  return state;
};
const names = (state, d) => activitiesOn(state, d).map((a) => `${a.name}@${a.time}`);

test('new time every week: this Tuesday and later change, last Tuesday stays', () => {
  const state = setup();
  retimeWorkoutEveryWeek(state, '2026-12-08', 'legs', '18:30', TODAY);
  assert.deepEqual(names(state, '2026-12-08'), ['Legs@18:30']);
  assert.deepEqual(names(state, '2026-12-15'), ['Legs@18:30']);
  assert.deepEqual(names(state, '2026-12-01'), ['Legs@16:00']);
  validateBackup(structuredClone(state));
});

test('new time every week needs a weekly workout and a real time', () => {
  const state = setup();
  assert.throws(
    () => retimeWorkoutEveryWeek(state, '2026-12-08', 'nope', '18:30', TODAY),
    /only on this day/,
  );
  assert.throws(() => retimeWorkoutEveryWeek(state, '2026-12-08', 'legs', 'later', TODAY), /time/);
});

test('move to another weekday every week, keeping its time; past weeks untouched', () => {
  const state = setup();
  moveWorkoutEveryWeek(state, '2026-12-08', 'legs', '2026-12-10', TODAY);
  assert.deepEqual(names(state, '2026-12-08'), []);
  assert.deepEqual(names(state, '2026-12-10'), ['Upper@17:30', 'Legs@16:00']);
  assert.deepEqual(names(state, '2026-12-15'), []);
  assert.deepEqual(names(state, '2026-12-17'), ['Upper@17:30', 'Legs@16:00']);
  assert.deepEqual(names(state, '2026-12-01'), ['Legs@16:00']);
  assert.deepEqual(names(state, '2026-12-03'), ['Upper@17:30']);
  validateBackup(structuredClone(state));
});

test('moving to an earlier day (today) starts there; a started session comes along', () => {
  const state = setup();
  state.sessions[sessionKey('2026-12-08', 'legs')] = createSession(
    state,
    '2026-12-08',
    state.schedule[2][0],
  );
  const moved = moveWorkoutEveryWeek(state, '2026-12-08', 'legs', TODAY, TODAY);
  assert.deepEqual(names(state, TODAY), ['Legs@16:00']);
  assert.deepEqual(names(state, '2026-12-08'), []);
  assert.equal(state.sessions[sessionKey('2026-12-08', 'legs')], undefined);
  assert.equal(state.sessions[sessionKey(TODAY, moved.id)].date, TODAY);
  validateBackup(structuredClone(state));
});

test('move every week refuses the past, the same weekday and finished workouts', () => {
  const state = setup();
  assert.throws(
    () => moveWorkoutEveryWeek(state, '2026-12-08', 'legs', '2026-12-06', TODAY),
    /future/,
  );
  assert.throws(
    () => moveWorkoutEveryWeek(state, '2026-12-08', 'legs', '2026-12-15', TODAY),
    /different day/,
  );
  state.sessions[sessionKey('2026-12-08', 'legs')] = {
    ...createSession(state, '2026-12-08', state.schedule[2][0]),
    completed: true,
  };
  assert.throws(
    () => moveWorkoutEveryWeek(state, '2026-12-08', 'legs', '2026-12-10', TODAY),
    /history/,
  );
});
