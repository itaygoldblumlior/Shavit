import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseMove, findMatches, destination, applyMove, nameScore } from '../tell-move.js';
import { emptyState, tasksOn, activitiesOn } from '../helper-model.js';

const TODAY = '2026-12-17'; // a Thursday

function world() {
  const s = emptyState();
  s.schedule[1] = [{ id: 'legs', name: 'Legs', type: 'lift', time: '18:00' }]; // Mondays
  s.schedule[3] = [{ id: 'push', name: 'Chest shoulders biceps', type: 'lift', time: '17:00' }];
  s.tasks = [
    {
      id: 'dent',
      kind: 'event',
      name: 'Dentist',
      time: '15:30',
      duration: 60,
      days: [],
      date: '2026-12-21',
      start: TODAY,
      done: [],
    },
    {
      id: 'guitar',
      kind: 'event',
      name: 'Guitar lesson',
      time: '16:00',
      duration: 60,
      days: [3],
      date: '',
      start: '2026-12-01',
      done: [],
    },
    {
      id: 'mom',
      kind: 'task',
      name: 'Call mom',
      time: '18:00',
      days: [],
      date: '2026-12-18',
      start: TODAY,
      done: [],
    },
  ];
  return s;
}
const plan = (s, text) => {
  const m = parseMove(text, TODAY);
  const [item] = findMatches(s, m, TODAY);
  return { m, item, dest: item && destination(item, m.to, TODAY) };
};

test('only move sentences are moves', () => {
  assert.equal(parseMove('dentist on monday at 3', TODAY), null);
  assert.ok(parseMove('hey shavit can you move the dentist to tuesday', TODAY));
  assert.equal(parseMove('move the dentist', TODAY).missing, 'where');
});

test('names match loosely: "leg day" finds Legs, "chest workout" finds the push day', () => {
  assert.equal(nameScore('leg day', 'Legs'), 1);
  assert.ok(nameScore('chest workout', 'Chest shoulders biceps') >= 0.5);
  assert.equal(nameScore('dentist', 'Guitar lesson'), 0);
});

test('a one-time event moves to a weekday in its own week, keeping its time', () => {
  const s = world();
  const { item, dest } = plan(s, 'move the dentist to tuesday');
  assert.deepEqual([item.id, item.date], ['dent', '2026-12-21']);
  assert.deepEqual(dest, { date: '2026-12-22', time: '15:30' });
  applyMove(s, item, dest, false, TODAY);
  assert.deepEqual(
    tasksOn(s, '2026-12-22').map((t) => t.id),
    ['dent'],
  );
  assert.equal(tasksOn(s, '2026-12-21').length, 0);
});

test('just a new time keeps the day', () => {
  const s = world();
  const { item, dest } = plan(s, 'push call mom to 8pm');
  assert.deepEqual(dest, { date: '2026-12-18', time: '20:00' });
});

test('a weekly event moved once leaves the other weeks alone', () => {
  const s = world();
  const { item, dest } = plan(s, 'move guitar lesson to thursday at 5');
  assert.deepEqual([item.date, dest.date, dest.time], ['2026-12-23', '2026-12-24', '17:00']);
  applyMove(s, item, dest, false, TODAY);
  assert.equal(tasksOn(s, '2026-12-23').length, 0);
  assert.equal(tasksOn(s, '2026-12-24')[0].time, '17:00');
  assert.equal(tasksOn(s, '2026-12-30')[0].time, '16:00');
});

test('a weekly event moved every week keeps the past as it was', () => {
  const s = world();
  const { item, dest } = plan(s, 'move guitar lesson to thursday at 5');
  applyMove(s, item, dest, true, TODAY);
  assert.equal(tasksOn(s, '2026-12-16')[0].time, '16:00'); // last week, unchanged
  assert.equal(tasksOn(s, '2026-12-23').length, 0);
  assert.equal(tasksOn(s, '2026-12-31')[0].time, '17:00');
});

test('the friend’s example: next week’s leg workout to Monday at 15:00', () => {
  const s = world();
  const { item, dest } = plan(s, "move next week's leg workout to monday at 15:00");
  assert.deepEqual([item.kind, item.id, item.date], ['workout', 'legs', '2026-12-21']);
  assert.deepEqual(dest, { date: '2026-12-21', time: '15:00' });
  applyMove(s, item, dest, false, TODAY);
  assert.equal(activitiesOn(s, '2026-12-21')[0].time, '15:00');
  assert.equal(activitiesOn(s, '2026-12-28')[0].time, '18:00');
});

test('a workout moves to another day just once', () => {
  const s = world();
  const { item, dest } = plan(s, 'move leg day to tuesday');
  applyMove(s, item, dest, false, TODAY);
  assert.equal(activitiesOn(s, '2026-12-21').length, 0);
  assert.equal(activitiesOn(s, '2026-12-22')[0].name, 'Legs');
  assert.equal(activitiesOn(s, '2026-12-28')[0].name, 'Legs');
});

test('nothing in the past, and nothing that matches nothing', () => {
  const s = world();
  assert.equal(findMatches(s, parseMove('move piano to friday', TODAY), TODAY).length, 0);
  const { item } = plan(s, 'move the dentist to tuesday');
  assert.throws(() => applyMove(s, item, { date: '2026-12-10', time: '10:00' }, false, TODAY));
});
