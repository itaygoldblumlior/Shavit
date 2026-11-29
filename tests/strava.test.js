// Strava screenshot reading. Texts are what the phone's text recognition returns for Itay's
// real screenshots (his name and places left out). Two orders are tested: row by row, and
// column by column, because OCR can return either.
import test from 'node:test';
import assert from 'node:assert/strict';
import { parseStravaText } from '../strava.js';

const TODAY = '2026-11-29';
const rows = (head, d, p, t) => [
  'Run',
  'Runner',
  head,
  'ריצה טובה',
  'Your fastest 5K ever!',
  '12m 42s',
  'Distance',
  'Avg Pace',
  d,
  p,
  'Moving Time',
  'Elevation Gain',
  t,
  '75 m',
  'Max Elevation',
  'Steps',
  '109 m',
  '3,634',
  'With someone who didn’t record?',
];

test('5 km, "Today at 15:43", rows', () => {
  assert.deepEqual(
    parseStravaText(rows('Today at 15:43 · City', '5.00 km', '4:49 /km', '24:08'), TODAY),
    { km: 5, seconds: 1448, date: TODAY, warnings: [] },
  );
});
test('3 km, today, streak badge instead of PR', () => {
  const lines = rows('Today at 17:27 · City', '3.00 km', '4:22 /km', '13:08');
  lines[4] = 'You reached a 2 week streak!';
  lines[5] = 'View';
  assert.deepEqual(parseStravaText(lines, TODAY), {
    km: 3,
    seconds: 788,
    date: TODAY,
    warnings: [],
  });
});
test('older run: "26 October 2026 at 18:57", columns', () => {
  const lines = [
    'Runner',
    '26 October 2026 at 18:57 · City',
    'Hate running',
    'Distance',
    '3.00 km',
    'Moving Time',
    '14:18',
    'Max Elevation',
    '34 m',
    'Avg Pace',
    '4:46 /km',
    'Elevation Gain',
    '30 m',
    'Steps',
    '2,182',
  ];
  assert.deepEqual(parseStravaText(lines, TODAY), {
    km: 3,
    seconds: 858,
    date: '2026-10-26',
    warnings: [],
  });
});
test('scrolled past the date: numbers read, date left for Itay', () => {
  const r = parseStravaText(
    rows('You reached a 4 week streak!', '2.00 km', '4:56 /km', '9:53'),
    TODAY,
  );
  assert.deepEqual([r.km, r.seconds, r.date], [2, 593, null]);
  assert.match(r.warnings.join(' '), /No date/);
});
test('yesterday, hours, US date, miles', () => {
  assert.equal(
    parseStravaText(rows('Yesterday at 07:10', '21.10 km', '5:41 /km', '2:00:05'), TODAY).seconds,
    7205,
  );
  assert.equal(
    parseStravaText(rows('Yesterday at 07:10', '5.00 km', '4:49 /km', '24:08'), TODAY).date,
    '2026-11-28',
  );
  assert.equal(
    parseStravaText(rows('November 3, 2026 at 6:00', '5.00 km', '4:49 /km', '24:08'), TODAY).date,
    '2026-11-03',
  );
  const mi = parseStravaText(rows('Today at 8:00', '3.11 mi', '7:45 /mi', '24:08'), TODAY);
  assert.equal(mi.km, 5.01);
  assert.match(mi.warnings.join(' '), /miles/);
});
test('not a Strava run page: a clear error', () => {
  assert.throws(
    () => parseStravaText(['Hello', 'Some photo'], TODAY),
    /Couldn’t read the distance/,
  );
});
test('map labels on top ("Fastest 1/2 mile", street names) are ignored', () => {
  const lines = [
    'Borochov',
    'HaAvoda',
    'Shenkin',
    'Balfour',
    'Fastest 1/2 mile',
    'Lifetime',
    'Maze',
    'Runner',
    '17 October 2026 at 19:05 · City',
    'Evening Run',
    'You reached a 4 week streak!',
    'View',
    'Distance',
    'Avg Pace',
    '2.00 km',
    '4:56 /km',
    'Moving Time',
    'Elevation Gain',
    '9:53',
    '14 m',
  ];
  assert.deepEqual(parseStravaText(lines, TODAY), {
    km: 2,
    seconds: 593,
    date: '2026-10-17',
    warnings: [],
  });
});
