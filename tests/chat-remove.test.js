import { test } from 'node:test';
import assert from 'node:assert/strict';
import { emptyState, activitiesOn, tasksOn, sessionKey, validateBackup } from '../helper-model.js';
import { parseRemove, applyRemove } from '../chat-remove.js';

// Mon 28 Dec 2026. Runs on Tue and Fri, a lift on Wed, a weekly guitar task on Wed, a dentist once.
const setup = () => {
  const s = emptyState();
  s.onboarded = true;
  s.start = '2026-12-01';
  s.schedule[2] = [{ id: 'r2', name: 'Run', type: 'run', time: '15:30', duration: 45 }];
  s.schedule[3] = [
    { id: 'up', name: 'Chest shoulders biceps', type: 'lift', time: '14:10', duration: 65 },
  ];
  s.schedule[5] = [{ id: 'r5', name: 'Run', type: 'run', time: '13:10', duration: 45 }];
  s.tasks = [
    {
      id: 'g',
      name: 'Guitar',
      days: [3],
      start: '2026-12-01',
      time: '16:00',
      kind: 'task',
      done: [],
    },
    {
      id: 'd',
      name: 'Dentist',
      date: '2026-12-29',
      days: [],
      start: '2026-12-29',
      time: '10:00',
      kind: 'event',
      done: [],
    },
  ];
  return s;
};
const T = '2026-12-28';

test('"remove all of my runs for the next two weeks" finds every run in 14 days', () => {
  const s = setup();
  const r = parseRemove(s, "I'm asking you to remove all of my runs for the next two weeks", T);
  assert.equal(r.what, 'run');
  assert.equal(r.from, '2026-12-28');
  assert.equal(r.to, '2027-01-10');
  assert.deepEqual(
    r.items.map((i) => i.date),
    ['2026-12-29', '2027-01-01', '2027-01-05', '2027-01-08'],
  );
  applyRemove(s, r.items);
  assert.equal(activitiesOn(s, '2026-12-29').length, 0);
  assert.equal(activitiesOn(s, '2027-01-12').length, 1); // after the two weeks: still there
  assert.equal(activitiesOn(s, '2026-12-30').length, 1); // the lift stays
  validateBackup(structuredClone(s));
});

test('by name, one day, and tasks', () => {
  const s = setup();
  const d = parseRemove(s, 'cancel the dentist tomorrow', T);
  assert.deepEqual(
    d.items.map((i) => [i.name, i.date]),
    [['Dentist', '2026-12-29']],
  );
  const g = parseRemove(s, 'skip guitar this week', T);
  assert.deepEqual(
    g.items.map((i) => i.date),
    ['2026-12-30'],
  );
  applyRemove(s, [...d.items, ...g.items]);
  assert.equal(
    s.tasks.some((t) => t.id === 'd'),
    false,
  );
  assert.equal(tasksOn(s, '2026-12-30').length, 0);
  assert.equal(tasksOn(s, '2027-01-06').length, 1); // next week's guitar stays
  validateBackup(structuredClone(s));
});

test('no days named: just the next one; finished workouts and other sentences are left alone', () => {
  const s = setup();
  s.sessions[sessionKey('2026-12-29', 'r2')] = { completed: true, date: '2026-12-29' };
  assert.deepEqual(
    parseRemove(s, 'remove my run', T).items.map((i) => i.date),
    ['2027-01-01'],
  );
  assert.equal(parseRemove(s, 'dentist tuesday at 10', T), null);
  assert.equal(parseRemove(s, 'move gym to friday', T), null);
  assert.deepEqual(
    parseRemove(s, 'delete workouts next week', T).items.map((i) => i.date),
    ['2027-01-05', '2027-01-06', '2027-01-08'],
  );
  assert.deepEqual(
    parseRemove(s, 'remove my run on friday', T).items.map((i) => i.date),
    ['2027-01-01'],
  );
});
