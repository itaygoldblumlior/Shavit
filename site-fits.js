// The website's Fit check preview: an example week of outfits, drawn, never real photos.
const TOPS = [
  // tee
  'M20 16 26 13Q30 17 34 13L40 16 48 26 43 30 40 27V52H20V27L17 30 12 26Z',
  // hoodie
  'M19 18Q30 6 41 18L49 30 45 46 41 44V56H19V44L15 46 11 30Z',
  // tank
  'M24 14H26Q30 20 34 14H36L40 26V50H20V26Z',
  // jacket
  'M20 15 28 12 30 30 32 12 40 15 48 28 46 60H14L12 28Z',
];
const BOTTOMS = [
  // jeans
  'M21 54H39L41 102H33L30 66 27 102H19Z',
  // joggers
  'M21 58H39L40 100 33 102 30 70 27 102 20 100Z',
  // shorts
  'M20 52H40L42 72H32L30 62 28 72H18Z',
  // trousers
  'M22 62H38L39 102H32L30 76 28 102H21Z',
];
// Top and bottom for each day of the example week.
const LOOKS = [
  [0, 0],
  [1, 1],
  [2, 2],
  [3, 3],
  [0, 3],
  [1, 0],
  [3, 0],
];
const SHOES = 'M17 105H27V109H15ZM33 105H43L45 109H33Z';

export const outfit = (i) =>
  `<svg class="fit-art fit-art-${i % 3}" viewBox="0 0 60 116" aria-hidden="true"><path class="fa-top" d="${TOPS[LOOKS[i % 7][0]]}"/><path class="fa-bottom" d="${BOTTOMS[LOOKS[i % 7][1]]}"/><path class="fa-shoe" d="${SHOES}"/></svg>`;

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

// A 4 + 3 week grid like the app's "week in fits". `filled` lists the day indexes with a fit.
export function fitsWeekPreview(filled, label = 'Example week in fits') {
  return `<div class="fits-preview" role="img" aria-label="${label}: ${filled.length} of 7 days">${DAYS.map(
    (d, i) =>
      `<div class="fp-day"><div class="fp-tile${filled.includes(i) ? '' : ' empty'}">${filled.includes(i) ? outfit(i) : '<b>+</b>'}</div><span>${d}</span></div>`,
  ).join(
    '',
  )}<p class="fp-foot">shavit<span class="brand-dot">.</span> <small>my week in fits</small></p></div>`;
}

export const fitsSection = () =>
  `<section class="site-fits" id="fit-check" aria-labelledby="fits-title"><div><p class="welcome-kicker">NEW · FIT CHECK</p><h2 id="fits-title">Your week, <em>in fits.</em></h2><p>Snap what you’re wearing each day. Shavit gives you a gentle nudge in the morning, and on Sunday it lays out your whole week in one picture you can share.</p><p class="site-fits-note"><span aria-hidden="true">⌁</span> Optional: turn it on in You. Your photos stay on your phone.</p></div>${fitsWeekPreview([0, 1, 2, 3, 4, 5])}</section>`;
