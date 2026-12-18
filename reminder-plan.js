import { dateKey, shiftDate, localDate, tasksOn, activitiesOn } from './helper-model.js';

// How early the first heads-up comes, in minutes. 0 = only at the time.
export const LEAD_CHOICES = [0, 10, 30, 45, 60];
export const leadFor = (task) =>
  LEAD_CHOICES.includes(task.lead) ? task.lead : task.kind === 'event' ? 45 : 0;
export const leadLabel = (lead) =>
  lead === 0 ? 'At the time' : lead === 60 ? '1 hour before' : `${lead} minutes before`;

// After the time, Shavit keeps asking until it's ticked off. Minutes after the start.
export const TASK_NAGS = [10, 25, 45, 90, 150];
export const GYM_NAGS = [45, 90, 150]; // after the 19:00 check-in

const pick = (key, lines) => {
  let h = 0;
  for (const c of key) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return lines[h % lines.length];
};
const AT_TIME = [
  (n) => `It’s time. “${n}”. Go on.`,
  (n) => `“${n}”, right now. I believe in you. Mostly.`,
  (n) => `Now’s the moment for “${n}”. Tap Done when it’s done.`,
];
const NAGS = [
  (n) => `Still waiting on “${n}”. I’m not going anywhere.`,
  (n) => `“${n}”. Now. I’m watching.`,
  (n) => `${n.toUpperCase()}. DO IT. …sorry. Calm. Just do it, please.`,
  (n) => `Me again. “${n}”. I can do this all day. Literally, it’s my job.`,
  (n) => `Last one tonight, promise. “${n}”. Then tap Done and I’ll stop.`,
];
const GYM = [
  'Get yo ass to the gym',
  'Still on the couch? Gym. Now.',
  'I can hear the dumbbells crying. Go.',
  'LAST CALL. GYM. …okay, calm. Even 20 minutes counts.',
];

export function activityNotificationPlan(state, now = new Date()) {
  if (state.activityReminders === false) return [];
  const today = dateKey(now),
    snoozed = state.reminderSnooze ?? {},
    events = [];
  const add = (key, at, title, body, item) => {
    if (at > now) events.push({ key, at, title, body, ...(item ? { item } : {}) });
  };
  for (let i = 0; i < 14; i++) {
    const key = shiftDate(today, i);
    for (const task of tasksOn(state, key)) {
      if (
        task.notify === false ||
        !/^([01]\d|2[0-3]):[0-5]\d$/.test(task.time ?? '') ||
        task.done.includes(key)
      )
        continue;
      const [h, m] = task.time.split(':').map(Number),
        when = localDate(key);
      when.setHours(h, m, 0, 0);
      const base = `task:${task.id}:${key}`,
        item = { task: task.id, date: key },
        created = task.reminderAddedAt ?? 0,
        lead = leadFor(task),
        isEvent = task.kind === 'event';
      // A snooze holds everything for this item until it's over, then sends one reminder.
      const quietUntil = snoozed[base] ?? 0;
      const send = (suffix, at, title, body) => {
        if (at.getTime() < quietUntil) return;
        add(`${base}${suffix}`, at, title, body, item);
      };
      if (quietUntil > now.getTime())
        add(
          `${base}:snooze`,
          new Date(quietUntil),
          'Snooze is over ☺',
          `Back to “${task.name}”. Ready?`,
          item,
        );
      if (lead > 0) {
        const normal = when.getTime() - lead * 60000;
        const due = new Date(normal < created ? created + 2 * 60000 : normal);
        if (due < when) {
          const minutes = Math.max(1, Math.round((when - due) / 60000));
          send(
            '',
            due,
            'Hey! A little heads-up ☺',
            `You have “${task.name}” in ${minutes} minutes. Get ready!`,
          );
        }
      }
      if (isEvent && lead > 10) {
        const leave = new Date(when.getTime() - 10 * 60000);
        if (leave.getTime() > created)
          send(':soon', leave, '10 minutes ☺', `“${task.name}” in 10 minutes. Shoes on.`);
      }
      // At the time, unless it was only just added (then the heads-up above is enough).
      if (when.getTime() > created + 60000 || lead === 0)
        send(
          ':now',
          when.getTime() > created ? when : new Date(created + 2 * 60000),
          isEvent ? 'Starting now' : 'Shavit says: now',
          isEvent ? `“${task.name}” is starting. Go go go.` : pick(base, AT_TIME)(task.name),
        );
      // Tasks get nagged until they're done. Events get one check-in.
      const nags = isEvent ? [15] : TASK_NAGS;
      nags.forEach((after, n) =>
        send(
          `:nag${n}`,
          new Date(Math.max(when.getTime(), created) + after * 60000),
          isEvent ? 'Did you make it?' : 'Shavit again',
          isEvent
            ? `Did you make it to “${task.name}”? Tap Done.`
            : NAGS[n % NAGS.length](task.name),
        ),
      );
    }
    const liftDay = activitiesOn(state, key).some((a) => a.type === 'lift');
    const trained = Object.values(state.sessions).some(
      (s) => s.date === key && s.completed && (s.type === 'lift' || s.type === 'run'),
    );
    if (liftDay && !trained) {
      const due = localDate(key);
      due.setHours(19, 0, 0, 0);
      const enabledAt = state.activityRemindersSince ?? 0;
      if (due.getTime() < enabledAt && dateKey(new Date(enabledAt)) === key)
        due.setTime(enabledAt + 2 * 60000);
      add(`gym:${key}`, due, 'Shavit’s checking in ☺', GYM[0]);
      GYM_NAGS.forEach((after, n) => {
        const at = new Date(due.getTime() + after * 60000);
        if (dateKey(at) === key) add(`gym:${key}:nag${n}`, at, 'Shavit again', GYM[n + 1]);
      });
    }
  }
  // iPhone keeps at most 64 waiting notifications; the soonest 60 go in, the rest
  // are scheduled the next time Shavit opens.
  // Nags only for the next two days, so the main reminders still reach two weeks ahead.
  const nagHorizon = now.getTime() + 48 * 3600000;
  return events
    .filter((e) => !/:nag\d+$/.test(e.key) || e.at.getTime() < nagHorizon)
    .sort((a, b) => a.at - b.at || a.key.localeCompare(b.key))
    .slice(0, 60)
    .map((event, i) => ({ ...event, id: 20000 + i }));
}

// What a notification button does to the saved data. Returns a short line for a toast.
export function applyReminderAction(state, actionId, { task: id, date }, now = Date.now()) {
  const task = state.tasks.find((t) => t.id === id);
  if (!task) return '';
  const base = `task:${id}:${date}`;
  // Old snoozes are dropped so this doesn't grow forever.
  const snooze = Object.fromEntries(
    Object.entries(state.reminderSnooze ?? {}).filter(([k, t]) => t > now && k !== base),
  );
  if (actionId === 'done') {
    if (!task.done.includes(date)) task.done = [...task.done, date];
    state.reminderSnooze = snooze;
    return `Done. “${task.name}” ✓ I’ll stop now.`;
  }
  if (actionId === 'snooze10' || actionId === 'snooze60') {
    const minutes = actionId === 'snooze10' ? 10 : 60;
    state.reminderSnooze = { ...snooze, [base]: now + minutes * 60000 };
    return `Fine. ${minutes === 10 ? '10 minutes' : 'One hour'}. Then I’m back for “${task.name}”.`;
  }
  return '';
}
