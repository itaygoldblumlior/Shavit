import { LocalNotifications } from '@capacitor/local-notifications';
import { isNative } from './helper-store.js';
export async function setReminder(enabled) {
  if (!isNative && enabled)
    throw new Error(
      'Daily background reminders work in the installed iPhone app. Open its Settings to enable them.',
    );
  if (!isNative) return;
  if (enabled) {
    const permission = await LocalNotifications.requestPermissions();
    if (permission.display !== 'granted')
      throw new Error('Notifications are off. Allow them in iPhone Settings, then try again.');
  }
  await LocalNotifications.cancel({ notifications: [{ id: 9001 }] });
  if (enabled)
    await LocalNotifications.schedule({
      notifications: [
        {
          id: 9001,
          title: 'Good morning from Shavit ☺',
          body: 'Your day is ready. Check your schedule, workout and tasks.',
          schedule: { on: { hour: 9, minute: 0 }, repeats: true },
          sound: 'default',
        },
      ],
    });
}

// Fit check: a gentle daily nudge at 8:30 to snap today's outfit.
export async function setFitReminder(enabled) {
  if (!isNative && enabled)
    throw new Error('Reminders work in the installed iPhone app. Turn it on there.');
  if (!isNative) return;
  if (enabled) {
    const permission = await LocalNotifications.requestPermissions();
    if (permission.display !== 'granted')
      throw new Error('Notifications are off. Allow them in iPhone Settings, then try again.');
  }
  await LocalNotifications.cancel({ notifications: [{ id: 9002 }] });
  if (enabled)
    await LocalNotifications.schedule({
      notifications: [
        {
          id: 9002,
          title: 'Fit check 📸',
          body: 'What are you wearing today? Snap it for your week in fits.',
          schedule: { on: { hour: 8, minute: 30 }, repeats: true },
          sound: 'default',
        },
      ],
    });
}

let reminderQueue = Promise.resolve(),
  lastSignature = '';
export function syncActivityReminders(state) {
  if (!isNative) return Promise.resolve();
  const snapshot = structuredClone(state);
  const work = async () => {
    const { activityNotificationPlan } = await import('./reminder-plan.js');
    const events = activityNotificationPlan(snapshot);
    const signature = JSON.stringify(events);
    if (signature === lastSignature) return;
    const permission = await LocalNotifications.checkPermissions();
    if (permission.display !== 'granted') return;
    const pending = await LocalNotifications.getPending();
    const managed = pending.notifications.filter((n) => n.id >= 20000 && n.id < 20100);
    if (managed.length)
      await LocalNotifications.cancel({ notifications: managed.map((n) => ({ id: n.id })) });
    if (events.length)
      await LocalNotifications.schedule({
        notifications: events.map((e) => ({
          id: e.id,
          title: e.title,
          body: e.body,
          schedule: { at: e.at },
          sound: 'default',
          ...(e.item ? { actionTypeId: 'SHAVIT_TASK' } : {}),
          extra: { shavitEvent: e.key, ...(e.item ?? {}) },
        })),
      });
    lastSignature = signature;
  };
  const result = reminderQueue.catch(() => {}).then(work);
  reminderQueue = result;
  return result;
}
export async function enableActivityReminders() {
  if (!isNative) throw new Error('Task and gym reminders work in the installed iPhone app.');
  const p = await LocalNotifications.requestPermissions();
  if (p.display !== 'granted')
    throw new Error('Allow notifications for Shavit in iPhone Settings, then try again.');
}

// Buttons on task and event reminders: Done, Snooze 10 min, In 1 hour.
// They open Shavit to apply the change: if the app was fully closed, a background action
// could be lost, and a lost "Done" would mean more nagging for something already done.
export async function listenForReminderActions(onAction) {
  if (!isNative) return;
  await LocalNotifications.registerActionTypes({
    types: [
      {
        id: 'SHAVIT_TASK',
        actions: [
          { id: 'done', title: 'Done ✓', foreground: true },
          { id: 'snooze10', title: 'Snooze 10 min', foreground: true },
          { id: 'snooze60', title: 'In 1 hour', foreground: true },
        ],
      },
    ],
  });
  await LocalNotifications.addListener('localNotificationActionPerformed', (event) => {
    const extra = event.notification?.extra ?? {};
    if (extra.task && extra.date) onAction(event.actionId, extra);
  });
}
