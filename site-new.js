// The website's newest sections (29 Dec 2026): talking to Shavit, and changing a plan's weights.
// Illustrative content only: drawn, no real data, nothing saved.

const CHECK =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
const MIC =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="12" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/></svg>';
const SEND = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13M13 6l6 6-6 6"/></svg>';

export const talkSection = (face) =>
  `<section class="site-new site-talk" id="talk" aria-labelledby="talk-title"><div><p class="welcome-kicker">NEW · TALK TO SHAVIT</p><h2 id="talk-title">Just tell him. <em>He asks first.</em></h2><p>Tap his face and say it like you would to a friend: “haircut tomorrow at 5”, “move my workout to 2”, “remove my runs next week”. Shavit shows you exactly what will change and asks Yes or No. Changed your mind? Undo.</p><ul class="site-points"><li>${CHECK}Adds, moves and clears things, never on his own</li><li>${CHECK}Type it, or tap the mic and talk. He answers in text</li><li>${CHECK}His brain runs on your iPhone. Nothing you say leaves it</li></ul></div><div class="site-phone" role="img" aria-label="Example chat: remove my runs next week. Shavit lists two runs and asks Yes or No."><div class="sp-head"><span class="sp-face">${face}</span><span><b>Shavit</b><small>Your week, on call</small></span></div><div class="sp-body"><p class="sp-me">remove my runs next week</p><p class="sp-he">Remove these 2 runs?</p><div class="sp-list"><span><b>Run</b><small>Tue 5 Jan · 07:30</small></span><span><b>Run</b><small>Fri 8 Jan · 08:00</small></span></div><div class="sp-yesno"><span class="sp-yes">Yes</span><span>No</span></div></div><div class="sp-input"><span>Talk to Shavit</span><i>${MIC}</i><i class="sp-send">${SEND}</i></div></div></section>`;

export const weightsSection = () =>
  `<section class="site-new site-weights" id="weights" aria-labelledby="weights-title"><div class="site-phone sp-sheet" role="img" aria-label="Example: the Squat sheet with kilograms and reps for each set"><div class="sp-sheet-head"><b>Squat</b><small>One row per set</small></div>${[
    ['40', '8'],
    ['60', '6'],
    ['65', '6'],
  ]
    .map(
      ([kg, r], i) =>
        `<div class="sp-set"><span>${i + 1}</span><span class="sp-box${i === 2 ? ' sp-edit' : ''}">${kg}<small>kg</small></span><span class="sp-box">${r}<small>reps</small></span></div>`,
    )
    .join(
      '',
    )}<div class="sp-sheet-btns"><span>＋ Set</span><span>Use last time</span></div><span class="sp-save">Save</span></div><div><p class="welcome-kicker">NEW · YOUR PLANS</p><h2 id="weights-title">Heavier this week? <em>Two taps.</em></h2><p>Tap any exercise in a plan to change the weight and reps of each set. Add a set, drop one, or fill it all in from what you lifted last time. In the workout, last time sits right beside every set.</p></div></section>`;

// Follow Shavit: the two real accounts (from the Buffer channels). Simple drawn icons, no brand logos.
export const SOCIALS = [
  {
    name: 'Instagram',
    handle: '@shavitcoolfriend',
    url: 'https://www.instagram.com/shavitcoolfriend/',
    line: 'Behind the scenes and new features.',
    icon: '<rect x="4" y="4" width="16" height="16" rx="5"/><circle cx="12" cy="12" r="3.6"/><circle cx="17" cy="7" r="0.6"/>',
  },
  {
    name: 'TikTok',
    handle: '@shavitapp',
    url: 'https://www.tiktok.com/@shavitapp',
    line: 'Short videos of Shavit in action.',
    icon: '<path d="M14 4v10.5a3.5 3.5 0 1 1-3.5-3.5"/><path d="M14 4c.4 2.6 2 4.2 4.5 4.5"/>',
  },
];
const socialIcon = (s) => `<svg viewBox="0 0 24 24" aria-hidden="true">${s.icon}</svg>`;
export const socialsSection = () =>
  `<section class="site-socials" id="follow" aria-labelledby="follow-title"><div><p class="welcome-kicker">FOLLOW SHAVIT</p><h2 id="follow-title">Come say hi. <em>He’ll smile back.</em></h2></div><div class="socials-cards">${SOCIALS.map(
    (s) =>
      `<a class="social-card" href="${s.url}" target="_blank" rel="noopener" aria-label="Follow Shavit on ${s.name}, ${s.handle}"><span class="social-icon">${socialIcon(s)}</span><span class="social-text"><b>${s.name}</b><span>${s.handle}</span><small>${s.line}</small></span><span class="social-follow">Follow</span></a>`,
  ).join('')}</div></section>`;
export const socialsFooter = () =>
  SOCIALS.map((s) => `<a href="${s.url}" target="_blank" rel="noopener">${s.name}</a>`).join('');
