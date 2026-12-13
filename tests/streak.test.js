import { test } from 'node:test';
import assert from 'node:assert/strict';
import { emptyState, streakStats, sessionKey, trainedOn } from '../helper-model.js';

// A lift every day; Saturday also has a treadmill (Itay's week, 12 Dec 2026).
const week = () => {
  const s = emptyState();
  s.start = '2026-12-06';
  for (let d = 0; d < 7; d++)
    s.schedule[d] = [{ id: 'L' + d, name: 'Lift', type: 'lift', time: '18:00', duration: 60 }];
  s.schedule[6].push({ id: 'C6', name: 'Treadmill', type: 'cardio', time: '19:00', duration: 30 });
  return s;
};
const done = (s, date, id) => (s.sessions[sessionKey(date, id)] = { completed: true, date });
const wd = (date) => new Date(date + 'T12:00').getDay();

test('a day with two workouts counts when one is finished (the fire no longer drops to 1)', () => {
  const s = week();
  for (let d = 6; d <= 13; d++) {
    const date = `2026-12-${String(d).padStart(2, '0')}`;
    done(s, date, 'L' + wd(date)); // the lift every day; Saturday's treadmill skipped
  }
  assert.equal(trainedOn(s, '2026-12-12'), true);
  assert.deepEqual(streakStats(s, '2026-12-13'), { current: 8, best: 8, total: 8, missed: 0 });
});

test('a workout day with nothing done still puts the fire out; rest days never do', () => {
  const s = week();
  s.schedule[3] = []; // Wednesday becomes a rest day
  for (const date of ['2026-12-06', '2026-12-07', '2026-12-08', '2026-12-10', '2026-12-12'])
    done(s, date, 'L' + wd(date));
  // Wed 9 is rest (safe), Fri 11 had a lift and nothing done: out. Sat 12 starts again.
  const r = streakStats(s, '2026-12-12');
  assert.equal(r.current, 1);
  assert.equal(r.best, 4);
  assert.equal(r.missed, 1);
});

test("today not done yet doesn't break the fire", () => {
  const s = week();
  for (const date of ['2026-12-06', '2026-12-07', '2026-12-08']) done(s, date, 'L' + wd(date));
  assert.equal(streakStats(s, '2026-12-09').current, 3);
});
