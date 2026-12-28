import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseTell, describeTell } from '../tell-shavit.js';

const TODAY = '2026-12-17'; // a Thursday
const p = (s, d) => parseTell(s, TODAY, d);

test('the friend’s example: a weekly lesson', () => {
  const r = p(
    'hey shavit, I have a private guitar lesson every wednesday at four, add it to my calendar',
  );
  assert.equal(r.kind, 'event');
  assert.equal(r.name, 'Private guitar lesson');
  assert.deepEqual(r.days, [3]);
  assert.equal(r.time, '16:00');
  assert.equal(r.end, '17:00');
  assert.deepEqual(r.missing, []);
  assert.equal(describeTell(r), 'Every Wednesday · 16:00–17:00');
});

test('remind me to… is a task on a date', () => {
  const r = p('remind me to call mom tomorrow at 6pm');
  assert.deepEqual([r.kind, r.name, r.date, r.time], ['task', 'Call mom', '2026-12-18', '18:00']);
});

test('days of the week, "next", dates and months', () => {
  assert.equal(p('dentist on monday 15:30').date, '2026-12-21');
  assert.equal(p('dentist next monday at 3').date, '2026-12-21');
  assert.equal(p('dentist next friday at 3').date, '2026-12-25');
  assert.equal(p('flight to Rome on 24 dec at 6am').date, '2026-12-24');
  assert.equal(p('haircut 20/12 at 11').date, '2026-12-20');
  assert.equal(p('pay rent on the 1st at 9').date, '2027-01-01');
  assert.equal(p('gym in 3 days at 7am').date, '2026-12-20');
});

test('repeats', () => {
  assert.deepEqual(p('gym weekdays at 7am').days, [1, 2, 3, 4, 5]);
  assert.deepEqual(p('read 10 pages every day at 22:00').days, [0, 1, 2, 3, 4, 5, 6]);
  assert.deepEqual(p('piano class on tuesdays at 5:30').days, [2]);
  assert.deepEqual(p('run every monday and thursday at 7am').days, [1, 4]);
  assert.equal(p('piano class on tuesdays at 5:30').time, '17:30');
});

test('times, ranges and lengths', () => {
  const lunch = p('lunch with Dana friday 1-2pm');
  assert.deepEqual([lunch.name, lunch.time, lunch.end], ['Lunch with Dana', '13:00', '14:00']);
  const meeting = p('meeting from 10 to 1 tomorrow');
  assert.deepEqual([meeting.time, meeting.end], ['10:00', '13:00']);
  assert.equal(p('team meeting tomorrow at 9 for 30 minutes').end, '09:30');
  assert.equal(p('dinner with Eitan tonight at 8').time, '20:00');
  assert.equal(p('stretch at 7am').time, '07:00');
});

test('what it can’t work out is left for the editor', () => {
  assert.deepEqual(p('buy milk').missing, ['time']);
  assert.equal(p('buy milk').date, TODAY);
  assert.equal(p('buy milk', '2026-12-20').date, '2026-12-20');
  assert.deepEqual(p('tomorrow at 5').missing, ['name']);
});

test('from now: "in 3 minutes", "in an hour", across midnight', () => {
  const now = new Date(2026, 11, 21, 14, 32, 40);
  const r = parseTell('remind me to test shavit in 3 minutes', '2026-12-21', '2026-12-21', now);
  assert.deepEqual(
    [r.kind, r.name, r.time, r.date, r.missing],
    ['task', 'Test shavit', '14:35', '2026-12-21', []],
  );
  assert.equal(parseTell('call mom in an hour', '2026-12-21', '2026-12-21', now).time, '15:32');
  assert.equal(parseTell('stretch in half an hour', '2026-12-21', '2026-12-21', now).time, '15:02');
  assert.equal(parseTell('drink water in 20 min', '2026-12-21', '2026-12-21', now).time, '14:52');
  const late = parseTell(
    'sleep in 2 hours',
    '2026-12-21',
    '2026-12-21',
    new Date(2026, 11, 21, 23, 10),
  );
  assert.deepEqual([late.name, late.time, late.date], ['Sleep', '01:10', '2026-12-22']);
  // A length is still a length, not a start time.
  assert.equal(
    parseTell('team meeting tomorrow at 9 for 30 minutes', '2026-12-21', '2026-12-21', now).time,
    '09:00',
  );
});

test('spoken plans: misheard name, "next week on Tuesday", o’clock, evening birthday', () => {
  const today = '2026-12-26'; // Saturday
  let p = parseTell("Hey Savid I have a birthday next week on Tuesday at 8 o'clock", today);
  assert.equal(p.name, 'Birthday');
  assert.equal(p.date, '2026-12-29');
  assert.equal(p.time, '20:00');
  p = parseTell('dentist tuesday next week at 11:30', today);
  assert.equal(p.date, '2026-12-29');
  assert.equal(p.time, '11:30');
  p = parseTell('team lunch next week on monday at 1pm', today);
  assert.equal(p.date, '2026-12-28');
  p = parseTell('hi, call mom at 9am tomorrow', today);
  assert.equal(p.name, 'Call mom');
  assert.equal(p.time, '09:00');
});
