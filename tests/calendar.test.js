import { test } from 'node:test';
import assert from 'node:assert/strict';
import { emptyState, sessionKey } from '../helper-model.js';
import {
  localCalendarItems,
  eventDates,
  eventFingerprint,
  importCalendarEvent,
  applyCalendarEvent,
} from '../calendar-model.js';
import { reconcileCalendar } from '../device-connections.js';
const today = '2026-11-04';
function fixture() {
  const s = emptyState();
  s.calendar = {
    enabled: true,
    id: 'main',
    name: 'Calendar',
    links: {},
    ignored: [],
    ignoredLocal: [],
  };
  s.tasks = [
    { id: 'read', name: 'Read', time: '16:00', date: today, days: [], start: today, done: [] },
  ];
  return s;
}
function fake() {
  let n = 0;
  return {
    events: [],
    writes: 0,
    deletes: 0,
    async calendarSnapshot() {
      return { events: structuredClone(this.events) };
    },
    async saveEvent(item) {
      this.writes++;
      let found = this.events.find((e) => e.id === item.id);
      const event = {
        id: found?.id ?? 'native-' + ++n,
        title: item.title,
        start: item.start,
        end: item.end,
        allDay: !!item.allDay,
        url: found?.url ?? 'shavit://planned?item=' + encodeURIComponent(item.localId),
      };
      this.events = this.events.filter((e) => e.id !== event.id);
      this.events.push(event);
      return structuredClone(event);
    },
    async deleteEvent({ id }) {
      this.deletes++;
      this.events = this.events.filter((e) => e.id !== id);
    },
  };
}
const appointment = (extra = {}) => ({
  id: 'ext',
  title: 'Appointment',
  ...eventDates(today, '10:00'),
  url: '',
  ...extra,
});
test('one-way: Shavit never writes to or deletes from the calendar', async () => {
  const s = fixture(),
    d = fake();
  d.events = [appointment()];
  await reconcileCalendar(s, d, today);
  await reconcileCalendar(s, d, today);
  assert.equal(d.writes, 0);
  assert.equal(d.deletes, 0);
  assert.deepEqual(
    s.tasks.map((t) => t.name),
    ['Read', 'Appointment'],
  );
  // Editing or removing Shavit's own plans never reaches the calendar.
  s.tasks[0].name = 'Read two pages';
  s.tasks = s.tasks.filter((t) => t.id !== 'read');
  await reconcileCalendar(s, d, today);
  assert.equal(d.writes + d.deletes, 0);
  assert.equal(d.events.length, 1);
});
test('one-way: a renamed or moved calendar event updates Shavit quietly', async () => {
  const s = fixture(),
    d = fake();
  d.events = [appointment()];
  await reconcileCalendar(s, d, today);
  Object.assign(d.events[0], { title: 'Dentist', ...eventDates('2026-11-06', '15:30', 45) });
  await reconcileCalendar(s, d, today);
  const t = s.tasks.find((t) => t.calendarOrigin);
  assert.equal(t.name, 'Dentist');
  assert.equal(t.date, '2026-11-06');
  assert.equal(t.time, '15:30');
  assert.equal(t.duration, 45);
  assert.equal(s.tasks.filter((t) => t.calendarOrigin).length, 1);
  assert.deepEqual(s.calendar.pending, []);
});
test('one-way: an event deleted in the calendar is removed from Shavit, no review', async () => {
  const s = fixture(),
    d = fake();
  d.events = [appointment()];
  await reconcileCalendar(s, d, today);
  d.events = [];
  await reconcileCalendar(s, d, today);
  assert.deepEqual(
    s.tasks.map((t) => t.name),
    ['Read'],
  );
  assert.deepEqual(s.calendar.pending, []);
});
test('one-way: events Shavit wrote before stay in the calendar and are not imported back', async () => {
  const s = fixture(),
    d = fake();
  // A link from the old two-way sync, plus the event it wrote.
  d.events = [
    { ...appointment({ id: 'old', title: 'Read' }), url: 'shavit://planned?item=task%3Aread' },
  ];
  s.calendar.links['task:read'] = {
    item: { localId: 'task:read', kind: 'task', taskId: 'read', date: today },
    event: structuredClone(d.events[0]),
    localFingerprint: 'x',
    remoteFingerprint: 'x',
  };
  s.calendar.pending = [{ kind: 'local-delete', localId: 'task:read', label: 'Read' }];
  await reconcileCalendar(s, d, today);
  assert.equal(d.events.length, 1);
  assert.equal(d.writes + d.deletes, 0);
  assert.equal(s.tasks.length, 1);
  assert.deepEqual(s.calendar.links, {});
  assert.deepEqual(s.calendar.pending, []);
  // An unlinked Shavit-written event is not imported as a duplicate either.
  d.events.push({
    ...appointment({ id: 'old2', title: 'Gym' }),
    url: 'shavit://planned?item=workout%3Ax',
  });
  await reconcileCalendar(s, d, today);
  assert.equal(s.tasks.length, 1);
});
test('calendar import is one-off, does not generate extra notifications, and does not duplicate', async () => {
  const s = fixture(),
    d = fake();
  s.tasks = [];
  d.events = [{ id: 'external', title: 'Appointment', ...eventDates(today, '10:00'), url: '' }];
  await reconcileCalendar(s, d, today);
  assert.equal(s.tasks.length, 1);
  assert.equal(s.tasks[0].notify, false);
  assert.equal(s.tasks[0].date, today);
  await reconcileCalendar(s, d, today);
  assert.equal(s.tasks.length, 1);
});
test('changing one synced recurring occurrence preserves the recurring task on other days', () => {
  const s = fixture();
  s.tasks[0] = { ...s.tasks[0], date: '', days: [3], start: today };
  const item = localCalendarItems(s, today, '2026-11-12')[0];
  applyCalendarEvent(s, item, { title: 'Different reading', ...eventDates('2026-11-05', '17:00') });
  assert.equal(s.tasks.length, 2);
  assert.deepEqual(s.tasks[0].excludedDates, [today]);
  assert.equal(s.tasks[1].date, '2026-11-05');
  assert.equal(localCalendarItems(s, '2026-11-11', '2026-11-12')[0].title, 'Read');
});

test('workout calendar moves preserve the original routine and completed history', () => {
  const s = fixture();
  s.tasks = [];
  s.schedule[3] = [{ id: 'upper', name: 'Upper', type: 'lift' }];
  s.dayPlans[today] = [{ id: 'upper', name: 'Upper', type: 'lift', calendarUid: 'workout1' }];
  s.workoutTimes = { workout1: { time: '17:00', duration: 60 } };
  const item = localCalendarItems(s, today, '2026-11-06')[0];
  applyCalendarEvent(s, item, {
    title: 'Gym with a friend',
    ...eventDates('2026-11-05', '18:00', 75),
  });
  assert.equal(s.dayPlans[today].length, 0);
  assert.equal(s.dayPlans['2026-11-05'][0].name, 'Upper');
  assert.equal(s.dayPlans['2026-11-05'][0].calendarTitle, 'Gym with a friend');
  assert.equal(s.workoutTimes.workout1.time, '18:00');
  assert.equal(s.schedule[3][0].name, 'Upper');
});
test('completed workout history is protected from a calendar move', () => {
  const s = fixture();
  s.tasks = [];
  s.dayPlans[today] = [{ id: 'upper', name: 'Upper', type: 'lift', calendarUid: 'w' }];
  s.workoutTimes = { w: { time: '17:00', duration: 60 } };
  s.sessions[sessionKey(today, 'upper')] = {
    completed: true,
    date: today,
    type: 'lift',
    plan: 'Upper',
  };
  const item = localCalendarItems(s, today, '2026-11-06')[0];
  assert.throws(() =>
    applyCalendarEvent(s, item, { title: 'Moved', ...eventDates('2026-11-05', '18:00') }),
  );
  assert(s.sessions[sessionKey(today, 'upper')].completed);
  assert.equal(s.dayPlans[today].length, 1);
});
test('restored calendar-origin tasks relink rather than importing duplicates', async () => {
  const s = fixture(),
    d = fake();
  s.tasks = [];
  d.events = [
    {
      id: 'ext',
      externalId: 'cloud-event',
      title: 'Appointment',
      ...eventDates(today, '10:00'),
      url: '',
    },
  ];
  await reconcileCalendar(s, d, today);
  s.calendar.links = {};
  await reconcileCalendar(s, d, today);
  assert.equal(s.tasks.length, 1);
});

test('dates sent to the iPhone calendar have whole seconds (iOS rejects ".000Z")', async () => {
  const sent = [];
  const device = { ...fake() };
  device.calendarSnapshot = async (args) => {
    sent.push(args.start, args.end);
    return { events: [] };
  };
  await reconcileCalendar(fixture(), device, today);
  const item = eventDates(today, '16:00');
  sent.push(item.start, item.end);
  for (const s of sent) assert.match(s, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/);
});

test('a timed Calendar event comes in as a Shavit event; an all-day one as a task', () => {
  const s = fixture();
  importCalendarEvent(s, {
    id: 'a',
    title: 'Dinner',
    start: '2026-11-04T18:00:00Z',
    end: '2026-11-04T20:30:00Z',
    allDay: false,
  });
  importCalendarEvent(s, {
    id: 'b',
    title: 'Birthday',
    start: '2026-11-04T00:00:00Z',
    end: '2026-11-05T00:00:00Z',
    allDay: true,
  });
  const dinner = s.tasks.find((t) => t.name === 'Dinner'),
    birthday = s.tasks.find((t) => t.name === 'Birthday');
  assert.equal(dinner.kind, 'event');
  assert.equal(dinner.duration, 150);
  assert.equal(birthday.kind, 'task');
});
