import { test } from 'node:test';
import assert from 'node:assert/strict';
import { emptyState, monthGrid, dayList, sessionKey } from '../helper-model.js';

// Sat 12 Dec 2026 is "today". Lifts on Mondays and Wednesdays.
const TODAY = '2026-12-12';
const setup = () => {
  const state = emptyState();
  state.onboarded = true;
  state.start = '2026-11-01';
  state.schedule[1] = [{ id: 'a', name: 'Full body A', type: 'lift', time: '18:00', duration: 60 }];
  state.schedule[3] = [{ id: 'b', name: 'Full body B', type: 'lift', time: '18:00', duration: 60 }];
  return state;
};

test('December 2026 starts on Tuesday: two blanks, then 31 days', () => {
  const { cells } = monthGrid(setup(), '2026-12', TODAY);
  assert.equal(cells.length, 2 + 31);
  assert.deepEqual(cells.slice(0, 2), [null, null]);
  assert.equal(cells[2].date, '2026-12-01');
  assert.equal(cells.at(-1).date, '2026-12-31');
  assert.equal(cells.find((c) => c?.date === TODAY).today, true);
  assert.equal(cells.find((c) => c?.date === '2026-12-13').weekend, true);
  assert.equal(cells.find((c) => c?.date === '2026-12-14').future, true);
});

test('workouts: done shows a tick, today and later show planned, missed shows nothing', () => {
  const state = setup();
  state.sessions[sessionKey('2026-12-07', 'a')] = { completed: true };
  const { cells, workouts } = monthGrid(state, '2026-12', TODAY);
  const at = (d) => cells.find((c) => c?.date === d);
  assert.equal(at('2026-12-07').workout, 'done');
  assert.equal(at('2026-12-09').workout, null); // a Wednesday that was skipped
  assert.equal(at('2026-12-14').workout, 'planned');
  assert.equal(at('2026-12-12').workout, null); // a rest day
  assert.equal(workouts, 1);
});

test('fits are counted, and a fit dated in the future is ignored', () => {
  const state = setup();
  state.fits = { '2026-12-01': { at: 'x' }, '2026-12-11': { at: 'x' }, '2026-12-20': { at: 'x' } };
  const { cells, fits } = monthGrid(state, '2026-12', TODAY);
  assert.equal(fits, 2);
  assert.equal(cells.find((c) => c?.date === '2026-12-11').fit, true);
  assert.equal(cells.find((c) => c?.date === '2026-12-20').fit, false);
});

test("a day's list: plans, tasks and events in time order, with what's done", () => {
  const state = setup();
  state.sessions[sessionKey('2026-12-07', 'a')] = { completed: true };
  state.tasks.push(
    {
      id: 't1',
      name: 'Groceries',
      date: '2026-12-07',
      time: '16:30',
      days: [],
      done: ['2026-12-07'],
    },
    {
      id: 'e1',
      name: 'Deep work',
      kind: 'event',
      date: '2026-12-07',
      time: '09:00',
      duration: 150,
      days: [],
      done: [],
    },
  );
  assert.deepEqual(
    dayList(state, '2026-12-07').map((i) => [i.name, i.time, i.until, i.done]),
    [
      ['Deep work', '09:00', '11:30', false],
      ['Groceries', '16:30', null, true],
      ['Full body A', '18:00', null, true],
    ],
  );
  assert.deepEqual(dayList(state, '2026-12-12'), []);
});
