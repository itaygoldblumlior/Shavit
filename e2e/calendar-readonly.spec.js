// Calendar events are read-only in Shavit (one-way sync); all-day events sit above the timeline.
import { test, expect } from '@playwright/test';
import { readFile, writeFile } from 'node:fs/promises';
import { freezeTime, onboard, goTo } from './helpers.js';

const fromCalendar = (extra) => ({
  days: [],
  start: '2026-11-29',
  date: '2026-11-29',
  done: [],
  notify: false,
  calendarOrigin: true,
  calendarEventId: 'e-' + extra.id,
  calendarEventStart: '2026-11-29T09:00:00Z',
  calendarExternalId: '',
  ...extra,
});

test('calendar events open read-only, and all-day ones need no time', async ({ page }, info) => {
  await freezeTime(page); // Sunday 29 Nov 2026, 10:00
  await onboard(page);
  await goTo(page, 'settings');
  const download = page.waitForEvent('download');
  await page.locator('[data-space="backup"]').click();
  await page.getByRole('button', { name: 'Export backup' }).click();
  const backup = JSON.parse(await readFile(await (await download).path(), 'utf8'));
  backup.tasks.push(
    fromCalendar({
      id: 'dentist',
      name: 'Dentist',
      time: '11:00',
      kind: 'event',
      duration: 45,
      calendarDuration: 45,
      calendarAllDay: false,
    }),
    fromCalendar({
      id: 'bday',
      name: 'Eitan’s birthday',
      time: '',
      kind: 'task',
      calendarAllDay: true,
      calendarDuration: 1440,
    }),
  );
  const file = info.outputPath('with-calendar.json');
  await writeFile(file, JSON.stringify(backup));
  await page.locator('#import-backup').setInputFiles(file);
  await page.locator('#import-mode').selectOption('replace');
  await page.locator('#editor-save').click();
  await expect(page.locator('#editor')).toBeHidden();

  await goTo(page, 'today');
  // All-day: shown above the timeline, checkable, and not counted as "needs a time".
  const allDay = page.locator('.all-day-item', { hasText: 'Eitan’s birthday' });
  await expect(allDay).toBeVisible();
  await expect(page.locator('#place-times')).toHaveCount(0);
  await allDay.locator('input[type=checkbox]').check();
  await expect(allDay).toHaveClass(/is-done/);

  // Timed event: opens a read-only view, no Save, no edit fields.
  await page
    .getByRole('button', { name: /Dentist/ })
    .first()
    .click();
  await expect(page.locator('#editor')).toContainText('From your calendar');
  await expect(page.locator('#editor')).toContainText('11:00 – 11:45');
  await expect(page.locator('#editor-save')).toBeHidden();
  await expect(page.locator('#editor input')).toHaveCount(0);
});

test('a short event (under an hour) still shows its name', async ({ page }) => {
  await freezeTime(page);
  await onboard(page);
  await goTo(page, 'today');
  await page.getByRole('button', { name: 'Add a task or event' }).click();
  await page.locator('#add-kind-event').click();
  await page.locator('#task-name').fill('Coffee with Noa');
  await page.locator('#task-time').fill('11:00');
  await page.locator('#task-end').fill('11:30');
  await page.locator('#editor-save').click();
  const name = page.locator('.slot-event strong', { hasText: 'Coffee with Noa' });
  await expect(name).toBeVisible();
  expect((await name.boundingBox()).height).toBeGreaterThan(10);
});
