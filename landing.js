// shavit.pages.dev: a hero page about Shavit and a "how it works" page. The app itself is the
// iPhone app; here visitors get a small guided demo (an example day, nothing saved) and can
// try Shavit's three looks.
import { heroView } from './hero-view.js';
import { howView } from './how-view.js';
import { THEMES } from './helper-model.js';
import { mountSiteDemo } from './site-demo.js';
import { fitsSection, fitsWeekPreview } from './site-fits.js';
import { talkSection, weightsSection, socialsSection, socialsFooter } from './site-new.js';

const face = `<svg class="face" aria-label="Shavit’s smiling face" role="img" viewBox="0 0 100 100"><path d="M79 49c2 23-12 34-32 32S18 69 19 48 32 18 51 19s29 12 28 30Z" stroke="currentColor" stroke-width="4" fill="none"/><path d="m37 41 1 5m24-6 1 5M35 59q16 16 30-1" stroke="currentColor" stroke-width="4" fill="none" stroke-linecap="round"/></svg>`;
const howPage = /how-it-works(?:\.html)?\/?$/.test(location.pathname);
const COLORS = { midnight: '#0c1526', paper: '#f4efe4', coach: '#0b0c0e' };

const current = () => {
  try {
    const t = localStorage.getItem('shavit-theme');
    return THEMES.some((x) => x.id === t) ? t : 'midnight';
  } catch {
    return 'midnight';
  }
};
function applyTheme(id) {
  document.documentElement.dataset.theme = id;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', COLORS[id]);
  try {
    localStorage.setItem('shavit-theme', id);
  } catch {}
  document
    .querySelectorAll('[data-site-theme]')
    .forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.siteTheme === id)));
}
const switcher = () =>
  `<div class="site-themes" role="group" aria-label="Try a look">${THEMES.map(
    (t) =>
      `<button class="site-theme" data-site-theme="${t.id}" aria-pressed="false" title="${t.name}"><span class="theme-swatch theme-swatch-${t.id}" aria-hidden="true"></span><span class="site-theme-name">${t.name.split(' ')[0]}</span></button>`,
  ).join('')}</div>`;

document.getElementById('launch')?.remove();
document.getElementById('app').innerHTML = howPage
  ? howView(face, fitsWeekPreview([0, 1, 2, 4, 5], 'Example week in fits'))
  : heroView(face, false);
if (!howPage) {
  document.querySelector('.welcome').classList.add('welcome-motion');
  document
    .querySelector('.welcome-nav-note')
    ?.replaceWith(
      Object.assign(document.createElement('div'), { innerHTML: switcher() }).firstElementChild,
    );
  const cta = document.getElementById('get-started');
  cta.outerHTML =
    '<p class="welcome-cta coming-soon" id="get-started" role="note"><span aria-hidden="true"></span> Coming soon to iPhone</p>';
  document.querySelector('.welcome-reassurance').innerHTML =
    '<span aria-hidden="true">⌁</span> No signup. Your records stay on your phone.';
  document.querySelector('.welcome-how-link').remove();
  document
    .querySelector('.welcome-how')
    .insertAdjacentHTML(
      'afterend',
      talkSection(face) + weightsSection() + fitsSection() + socialsSection(),
    );
  document.querySelectorAll('[data-site-theme]').forEach((b) => {
    b.onclick = () => applyTheme(b.dataset.siteTheme);
  });
  mountSiteDemo(document.querySelector('.welcome-example'), face, applyTheme);
}
// Socials in the footer too, on both pages.
document.querySelector('.welcome-footer div')?.insertAdjacentHTML('afterbegin', socialsFooter());
applyTheme(current());
// Visitors from the old web app may still have its offline copy installed: remove it.
navigator.serviceWorker
  ?.getRegistrations()
  .then((list) => list.forEach((r) => r.unregister()))
  .catch(() => {});
