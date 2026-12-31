import { test } from 'node:test';
import assert from 'node:assert/strict';
import { emptyState, validateBackup } from '../helper-model.js';
import {
  rateDay,
  ratingOn,
  shouldAskRating,
  noticedMonth,
  noticedYear,
  yearGrid,
  goodDays,
} from '../day-rating.js';

const fresh = () => ({ ...emptyState(), onboarded: true });

test('a day keeps one rating and an optional short line', () => {
  const s = fresh();
  rateDay(s, '2026-12-28', 4, '  Legs felt strong.  ', '2026-12-28');
  assert.deepEqual(ratingOn(s, '2026-12-28'), { r: 4, note: 'Legs felt strong.' });
  rateDay(s, '2026-12-28', 5, '', '2026-12-28');
  assert.deepEqual(ratingOn(s, '2026-12-28'), { r: 5 });
  rateDay(s, '2026-12-28', 0, '', '2026-12-28');
  assert.equal(ratingOn(s, '2026-12-28'), null);
});

test('future days and ratings outside 1-5 are refused', () => {
  const s = fresh();
  assert.throws(() => rateDay(s, '2026-12-29', 3, '', '2026-12-28'), /today or a day before/);
  assert.throws(() => rateDay(s, '2026-12-28', 6, '', '2026-12-28'), /1 to 5/);
});

test('the evening question: from 20:00, once a day, not after rating, and can be turned off', () => {
  const s = fresh();
  assert.equal(shouldAskRating(s, new Date('2026-12-28T19:59:00')), false);
  assert.equal(shouldAskRating(s, new Date('2026-12-28T20:00:00')), true);
  s.rateAsked = '2026-12-28';
  assert.equal(shouldAskRating(s, new Date('2026-12-28T22:00:00')), false);
  assert.equal(shouldAskRating(s, new Date('2026-12-29T21:00:00')), true);
  rateDay(s, '2026-12-29', 3, '', '2026-12-29');
  assert.equal(shouldAskRating(s, new Date('2026-12-29T21:00:00')), false);
  s.rateAsk = false;
  assert.equal(shouldAskRating(s, new Date('2026-12-30T21:00:00')), false);
});

test('Shavit only notices something after 5 rated days, and says what is true', () => {
  const s = fresh();
  s.schedule[0] = [{ id: 'up', name: 'Upper', type: 'lift' }];
  for (const d of ['01', '02', '03', '04']) rateDay(s, `2026-12-${d}`, 3, '', '2026-12-28');
  assert.equal(noticedMonth(s, '2026-12', '2026-12-28'), null);
  // Two great Sundays with a finished workout; the rest okay.
  for (const d of ['06', '13']) {
    s.sessions[`2026-12-${d}|up`] = {
      date: `2026-12-${d}`,
      activityId: 'up',
      completed: true,
      exercises: [],
    };
    rateDay(s, `2026-12-${d}`, 5, '', '2026-12-28');
  }
  assert.equal(
    noticedMonth(s, '2026-12', '2026-12-28'),
    'Your great days this month all had a workout.',
  );
});

test('the year: grid shape, good days, and the brightest month', () => {
  const s = fresh();
  for (let d = 1; d <= 5; d++) rateDay(s, `2026-03-0${d}`, 1, '', '2026-12-28');
  for (let d = 1; d <= 5; d++) rateDay(s, `2026-07-0${d}`, 5, '', '2026-12-28');
  const g = yearGrid(s, 2026);
  assert.equal(g.length, 12);
  assert.equal(g[1].length, 28);
  assert.equal(g[6][0], 5);
  assert.equal(g[0][0], null);
  assert.equal(goodDays(s, 2026), 5);
  assert.equal(noticedYear(s, 2026), 'Your brightest month: July. The greyest: March.');
});

test('backups keep ratings and refuse broken ones', () => {
  const s = fresh();
  rateDay(s, '2026-12-28', 4, 'ok', '2026-12-28');
  assert.deepEqual(validateBackup(structuredClone(s)).ratings, {
    '2026-12-28': { r: 4, note: 'ok' },
  });
  assert.throws(() => validateBackup({ ...s, ratings: { '2026-12-28': { r: 9 } } }), /day ratings/);
});
