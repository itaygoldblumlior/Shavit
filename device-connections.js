import { Capacitor, registerPlugin } from '@capacitor/core';
import { dateKey, shiftDate } from './helper-model.js';
import {
  isoSeconds,
  localCalendarItems,
  eventFingerprint,
  eventKey,
  importCalendarEvent,
  applyCalendarEvent,
  removeLocalCalendarItem,
} from './calendar-model.js';
export const Device = registerPlugin('ShavitDevice');
export const isIPhone = () => Capacitor.getPlatform() === 'ios';
// One-way: the main calendar → Shavit. Shavit never creates, edits or deletes calendar events.
// Imported events are read-only in Shavit; when they move or disappear in the calendar, Shavit follows.
export async function reconcileCalendar(state, device = Device, today = dateKey()) {
  const config = state.calendar;
  if (!config?.enabled) return false;
  const from = shiftDate(today, -30),
    to = shiftDate(today, 91),
    start = isoSeconds(new Date(from + 'T00:00:00')),
    end = isoSeconds(new Date(to + 'T00:00:00'));
  const result = await device.calendarSnapshot({ calendarId: config.id, start, end });
  if (!Array.isArray(result.events))
    throw new Error('Calendar did not return a complete event list.');
  config.links ??= {};
  config.ignored ??= [];
  config.pending = []; // nothing to review any more
  let changed = false;
  const seen = new Set();
  const isImported = (link) =>
    link.item.kind === 'task' &&
    state.tasks.some((t) => t.id === link.item.taskId && t.calendarOrigin);
  // Events Shavit wrote into the calendar before sync became one-way carry a shavit link
  // (url ?item=…). They stay in the calendar, but are never imported back as duplicates.
  const writtenByShavit = (e) => {
    try {
      return new URL(e.url).searchParams.has('item');
    } catch {
      return false;
    }
  };
  const bind = (item, event, oldId) => {
    if (oldId && oldId !== item.localId) delete config.links[oldId];
    config.links[item.localId] = {
      item: { localId: item.localId, kind: 'task', taskId: item.taskId, date: item.date },
      event,
      remoteFingerprint: eventFingerprint(event),
    };
    seen.add(eventKey(event));
    changed = true;
  };
  const unlink = (localId, event) => {
    if (event && !config.ignored.includes(eventKey(event))) config.ignored.push(eventKey(event));
    delete config.links[localId];
    changed = true;
  };
  for (const [localId, link] of Object.entries(config.links)) {
    if (link.event.start < start || link.event.start >= end) continue;
    const exact = result.events.find((e) => e.id === link.event.id && e.start === link.event.start);
    const candidates = result.events.filter((e) => e.id === link.event.id);
    const remote = exact ?? (candidates.length === 1 ? candidates[0] : null);
    // A Shavit plan that used to be sent to the calendar: stop syncing it, leave the event alone.
    if (!isImported(link)) {
      unlink(localId, remote ?? link.event);
      continue;
    }
    if (!remote) {
      // Deleted in the calendar: remove it from Shavit too.
      removeLocalCalendarItem(state, link.item);
      delete config.links[localId];
      changed = true;
      continue;
    }
    seen.add(eventKey(remote));
    if (eventFingerprint(remote) === link.remoteFingerprint) continue;
    // Moved or renamed in the calendar: follow it.
    const item =
      localCalendarItems(state, from, to).find((i) => i.localId === localId) ?? link.item;
    try {
      const ref = applyCalendarEvent(state, item, remote);
      bind({ ...ref, localId: ref.localId ?? localId }, remote, localId);
    } catch {
      unlink(localId, remote);
    }
  }
  // Import the main calendar only. No notes, guests, locations, or other calendars are read into Shavit.
  for (const event of result.events) {
    if (seen.has(eventKey(event)) || config.ignored.includes(eventKey(event))) continue;
    if (writtenByShavit(event)) {
      config.ignored.push(eventKey(event));
      changed = true;
      continue;
    }
    const restored = state.tasks.find(
      (t) =>
        t.calendarEventStart === event.start &&
        (t.calendarEventId === event.id ||
          (event.externalId && t.calendarExternalId === event.externalId)),
    );
    const ref = restored
      ? { localId: 'task:' + restored.id, taskId: restored.id, date: restored.date }
      : importCalendarEvent(state, event);
    bind(ref, event);
  }
  config.lastSync = new Date().toISOString();
  return changed;
}
