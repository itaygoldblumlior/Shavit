// Rate your day: one rating (1-5) and an optional line per day, kept on this phone.
import { dateKey, localDate, shiftDate, trainedOn } from './helper-model.js';

export const RATINGS = [
  { r: 1, name: 'Awful day', short: 'Awful' },
  { r: 2, name: 'Bad', short: 'Bad' },
  { r: 3, name: 'Okay', short: 'Okay' },
  { r: 4, name: 'Solid', short: 'Solid' },
  { r: 5, name: 'Great day', short: 'Great' },
];
export const ratingName = (r) => RATINGS.find((x) => x.r === r)?.name ?? '';
// Colours for the share image (the app itself uses theme colours from helper.css).
export const RATING_COLOURS = {
  1: '#5f6b7a',
  2: '#7f93ad',
  3: '#a4c2df',
  4: '#f0eadb',
  5: '#f0b9be',
};

const MOUTHS = {
  1: 'm37 41 1 5m24-6 1 5M37 66q13-9 26 0',
  2: 'm37 41 1 5m24-6 1 5M37 62h26',
  3: 'm37 41 1 5m24-6 1 5M38 60q12 7 24 0',
  4: 'm37 41 1 5m24-6 1 5M35 59q16 16 30-1',
  5: 'm35 43 4-3 4 3m14-1 4-3 4 3M31 57q19 21 38-1',
};
export const ratingFace = (r, size = 34) =>
  `<svg class="rate-face" viewBox="0 0 100 100" width="${size}" height="${size}" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"><path d="M79 49c2 23-12 34-32 32S18 69 19 48 32 18 51 19s29 12 28 30Z"></path><path d="${MOUTHS[r]}"></path></svg>`;

export const ratingOn = (state, date) => state.ratings?.[date] ?? null;

/** Saves (or with r = 0, clears) a day's rating. Ratings for future days are refused. */
export function rateDay(state, date, r, note = '', today = dateKey()) {
  if (date > today) throw new Error('You can only rate today or a day before it.');
  const ratings = { ...(state.ratings ?? {}) };
  if (!r) delete ratings[date];
  else {
    if (!RATINGS.some((x) => x.r === r)) throw new Error('A rating is 1 to 5.');
    ratings[date] = { r, ...(note.trim() ? { note: note.trim().slice(0, 140) } : {}) };
  }
  state.ratings = ratings;
  return state;
}

/** The evening question shows once a day, from 20:00, until it's answered or put off. */
export function shouldAskRating(state, now = new Date()) {
  const today = dateKey(now);
  return (
    !!state.onboarded &&
    state.rateAsk !== false &&
    now.getHours() >= 20 &&
    !ratingOn(state, today) &&
    state.rateAsked !== today
  );
}

const avg = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);

/** One honest line about a month's ratings, or null when there's too little to say. */
export function noticedMonth(state, month, today = dateKey()) {
  const days = [];
  for (let d = month + '-01'; d.slice(0, 7) === month && d <= today; d = shiftDate(d, 1)) {
    const rating = ratingOn(state, d);
    if (rating) days.push({ r: rating.r, trained: trainedOn(state, d) });
  }
  if (days.length < 5) return null;
  const great = days.filter((d) => d.r === 5);
  if (great.length >= 2 && great.every((d) => d.trained))
    return 'Your great days this month all had a workout.';
  const withW = avg(days.filter((d) => d.trained).map((d) => d.r)),
    without = avg(days.filter((d) => !d.trained).map((d) => d.r));
  if (withW !== null && without !== null && withW - without >= 0.5)
    return 'Days you trained were brighter than days you didn’t.';
  const counts = RATINGS.map((x) => days.filter((d) => d.r === x.r).length),
    most = counts.indexOf(Math.max(...counts)) + 1;
  return `Mostly ${ratingName(most).toLowerCase()} days so far.`;
}

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

/** One honest line about a year: the brightest month (needs 5 rated days in it). */
export function noticedYear(state, year) {
  const byMonth = MONTHS.map((_, m) =>
    Object.entries(state.ratings ?? {})
      .filter(([d]) => d.startsWith(`${year}-${String(m + 1).padStart(2, '0')}`))
      .map(([, v]) => v.r),
  );
  const scored = byMonth.map((rs, m) => ({ m, n: rs.length, a: avg(rs) })).filter((x) => x.n >= 5);
  if (!scored.length) return null;
  const best = scored.reduce((a, b) => (b.a > a.a ? b : a));
  if (scored.length === 1) return `${MONTHS[best.m]} is your first month of ratings.`;
  const worst = scored.reduce((a, b) => (b.a < a.a ? b : a));
  return worst.m === best.m
    ? `Your brightest month so far: ${MONTHS[best.m]}.`
    : `Your brightest month: ${MONTHS[best.m]}. The greyest: ${MONTHS[worst.m]}.`;
}

/** Every day of a year as [month][day] = rating or null, for the year grid. */
export function yearGrid(state, year) {
  return MONTHS.map((_, m) => {
    const len = new Date(year, m + 1, 0).getDate();
    return Array.from({ length: len }, (_, i) => {
      const d = `${year}-${String(m + 1).padStart(2, '0')}-${String(i + 1).padStart(2, '0')}`;
      return ratingOn(state, d)?.r ?? null;
    });
  });
}

export const goodDays = (state, year) =>
  Object.entries(state.ratings ?? {}).filter(([d, v]) => d.startsWith(String(year)) && v.r >= 4)
    .length;

/** A 1080x1920 story image of the year, as a PNG data URL. Browser only. */
export async function yearCard(state, year) {
  const W = 1080,
    H = 1920,
    c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');
  try {
    await document.fonts?.load('600 100px Gelasio');
  } catch {
    // The serif may not load; the card falls back to Georgia.
  }
  g.fillStyle = '#0f1b2c';
  g.fillRect(0, 0, W, H);
  g.fillStyle = '#f0eadb';
  g.font = '600 64px Gelasio, Georgia, serif';
  g.fillText('shavit', 80, 190);
  g.font = '600 104px Gelasio, Georgia, serif';
  g.fillText(`my ${year},`, 80, 400);
  g.fillStyle = '#a4c2df';
  g.fillText('one day at a time.', 80, 530);
  const grid = yearGrid(state, year),
    x0 = 80,
    y0 = 630,
    gw = W - 160,
    cw = (gw - 11 * 12) / 12,
    rh = 26;
  g.fillStyle = '#152438';
  g.beginPath();
  g.roundRect(x0 - 30, y0 - 30, gw + 60, 31 * (rh + 6) + 54, 36);
  g.fill();
  grid.forEach((days, m) =>
    days.forEach((r, d) => {
      g.fillStyle = r ? RATING_COLOURS[r] : '#1d2e45';
      g.beginPath();
      g.roundRect(x0 + m * (cw + 12), y0 + d * (rh + 6), cw, rh, 6);
      g.fill();
    }),
  );
  g.fillStyle = '#9fb2c8';
  g.font = '400 40px -apple-system, Inter, sans-serif';
  g.fillText(`${goodDays(state, year)} solid or great days`, 80, 1750);
  g.fillText('shavitcoolfriend.com', 80, 1830);
  return c.toDataURL('image/png');
}

export const yearOf = (date) => localDate(date).getFullYear();
