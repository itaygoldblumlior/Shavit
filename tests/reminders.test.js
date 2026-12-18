import { test } from 'node:test';
import assert from 'node:assert/strict';
import { emptyState, dateKey, sessionKey } from '../helper-model.js';
import { activityNotificationPlan, applyReminderAction } from '../reminder-plan.js';
const now = () => new Date('2026-10-31T12:00:00');
function fixture() {
  const s = emptyState();
  s.activityReminders = true;
  s.schedule[6] = [{ id: 'lift', name: 'Upper', type: 'lift' }];
  s.tasks = [
    {
      id: 'book',
      name: 'Buy a book',
      time: '16:00',
      date: '2026-10-31',
      days: [],
      start: '2026-10-31',
      done: [],
      notify: true,
    },
  ];
  return s;
}
test('a task: at the time, then nagging until done; a chosen lead adds a heads-up', () => {
  const s = fixture(),
    n = now();
  let plan = activityNotificationPlan(s, n).filter((e) => e.key.startsWith('task:book:2026-10-31'));
  assert.deepEqual(
    plan.map((e) => `${e.at.getHours()}:${String(e.at.getMinutes()).padStart(2, '0')}`),
    ['16:00', '16:10', '16:25', '16:45', '17:30', '18:30'],
  );
  assert(plan[0].body.includes('Buy a book'));
  assert(plan.every((e) => e.item.task === 'book' && e.item.date === '2026-10-31'));
  s.tasks[0].lead = 45;
  plan = activityNotificationPlan(s, n).filter((e) => e.key.startsWith('task:'));
  assert.equal(plan[0].at.getHours(), 15);
  assert.equal(plan[0].at.getMinutes(), 15);
  assert(plan[0].body.includes('45 minutes'));
  // Added late: the heads-up comes two minutes after adding.
  s.tasks[0].time = '12:20';
  s.tasks[0].reminderAddedAt = n.getTime();
  plan = activityNotificationPlan(s, n).filter((e) => e.key.startsWith('task:'));
  assert.equal(plan[0].at.getTime(), n.getTime() + 120000);
  assert(plan[0].body.includes('18 minutes'));
});
test('an event: heads-up, 10 minutes before, at the start, one check-in', () => {
  const s = fixture();
  s.tasks[0].kind = 'event';
  const plan = activityNotificationPlan(s, now()).filter((e) => e.key.startsWith('task:'));
  assert.deepEqual(
    plan.map((e) => `${e.at.getHours()}:${String(e.at.getMinutes()).padStart(2, '0')}`),
    ['15:15', '15:50', '16:00', '16:15'],
  );
});
test('Done stops the nagging; snooze holds it, then comes back once', () => {
  const s = fixture(),
    n = new Date('2026-10-31T16:05:00');
  assert.match(
    applyReminderAction(s, 'snooze60', { task: 'book', date: '2026-10-31' }, n.getTime()),
    /One hour/,
  );
  let plan = activityNotificationPlan(s, n).filter((e) => e.key.startsWith('task:book:2026-10-31'));
  assert.equal(plan[0].key, 'task:book:2026-10-31:snooze');
  assert.equal(plan[0].at.getTime(), n.getTime() + 3600000);
  assert(plan.every((e) => e.at.getTime() >= n.getTime() + 3600000));
  assert.match(
    applyReminderAction(s, 'done', { task: 'book', date: '2026-10-31' }, n.getTime()),
    /Done/,
  );
  assert.deepEqual(s.tasks[0].done, ['2026-10-31']);
  assert.deepEqual(s.reminderSnooze, {});
  assert(!activityNotificationPlan(s, n).some((e) => e.key.startsWith('task:book:2026-10-31')));
  assert.equal(applyReminderAction(s, 'done', { task: 'gone', date: '2026-10-31' }), '');
});
test('completing tasks, opting out, or training cancels their upcoming reminders', () => {
  const s = fixture();
  s.tasks[0].done = ['2026-10-31'];
  s.sessions[sessionKey('2026-10-31', 'run')] = {
    date: '2026-10-31',
    completed: true,
    type: 'run',
  };
  const plan = activityNotificationPlan(s, now());
  assert(!plan.some((e) => e.key === 'gym:2026-10-31'));
  assert(!plan.some((e) => e.key.startsWith('task:')));
  s.activityReminders = false;
  assert.deepEqual(activityNotificationPlan(s, now()), []);
});
test('gym reminders use the requested wording, skip rest days and fit the native queue', () => {
  const s = fixture(),
    plan = activityNotificationPlan(s, now());
  const gym = plan.find((e) => e.key === 'gym:2026-10-31');
  assert.equal(gym.at.getHours(), 19);
  assert.equal(gym.body, 'Get yo ass to the gym');
  assert.equal(plan.filter((e) => e.key.startsWith('gym:2026-10-31:nag')).length, 3);
  assert(!plan.some((e) => e.key === 'gym:2026-11-01'));
  assert(plan.length <= 60);
  assert.equal(new Set(plan.map((e) => e.id)).size, plan.length);
});
test('recurring tasks use local occurrence dates and respect their per-task switch', () => {
  const s = fixture();
  s.tasks[0] = { ...s.tasks[0], date: '', days: [6], notify: false };
  assert(!activityNotificationPlan(s, now()).some((e) => e.key.startsWith('task:')));
  s.tasks[0].notify = true;
  const events = activityNotificationPlan(s, now()).filter((e) => e.key.endsWith(':now'));
  assert.deepEqual(
    events.map((e) => dateKey(e.at)),
    ['2026-10-31', '2026-11-07'],
  );
});
test('lots of daily tasks: nags stay within two days, at-time reminders still go further', () => {
  const s = fixture();
  s.tasks = Array.from({ length: 4 }, (_, i) => ({
    ...s.tasks[0],
    id: `t${i}`,
    date: '',
    days: [0, 1, 2, 3, 4, 5, 6],
    time: `1${i + 3}:00`,
  }));
  const plan = activityNotificationPlan(s, now());
  assert.equal(plan.length, 60);
  const limit = now().getTime() + 48 * 3600000;
  assert(plan.filter((e) => e.key.includes(':nag')).every((e) => e.at.getTime() < limit));
  assert(plan.some((e) => e.key.endsWith(':now') && e.at.getTime() > limit));
});
