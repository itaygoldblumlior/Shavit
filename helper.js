import { nextLine } from './shavit-says.js';
import { parseTell, describeTell } from './tell-shavit.js';
import { parseMove, findMatches, destination, applyMove } from './tell-move.js';
import { showTutorial } from './tutorial.js';
import { openHowTo, gymBasicsView } from './howto.js';
import { attachPicker } from './exercise-picker.js';
import { Device, isIPhone, reconcileCalendar } from './device-connections.js';
import { parseStravaText } from './strava.js';
import { startRest, stopRest, restActive } from './rest-timer.js';
import {
  exerciseProgress,
  progressExerciseNames,
  mountWorkoutGraph,
  exerciseOverview,
  biggestGains,
} from './workout-progress.js';
import { renderWorkoutPhotos } from './workout-photo.js';
import {
  isApp,
  tapFeel,
  successFeel,
  selectFeel,
  nativeTheme,
  hideSplash,
  enableEdgeSwipeBack,
} from './native.js';
// The themed launch screen in index.html is already painted: drop the native one.
hideSplash();
import { heroView } from './hero-view.js';
import {
  STARTER_PLANS,
  starterPlan,
  starterSchedule,
  addStarterTemplates,
  minDays,
  runGuide,
} from './starter-plans.js';
import {
  buildProgram,
  saveProgram,
  GOALS,
  EXPERIENCE,
  EQUIPMENT,
  AVOID,
  MINUTES,
  EQUIPMENT_HINT,
} from './program-builder.js';
import { flame } from './flame.js';
import { celebrateFire, celebrateDay, watchTicks, popTicked, fadeTheme } from './celebrate.js';
import { putFit, getFit, removeFit, shrinkPhoto, weekOf, weekCollage } from './fits.js';
import {
  RATINGS,
  ratingFace,
  ratingName,
  ratingOn,
  rateDay,
  shouldAskRating,
  noticedMonth,
  noticedYear,
  yearGrid,
  goodDays,
  yearCard,
} from './day-rating.js';
import {
  lastCardioNote,
  monthGrid,
  dayList,
  planDays,
  lastResult,
  lastSetsText,
  lastSets,
  planSetsFrom,
  moveExercise,
  startPlanToday,
  fireState,
  logRun,
  recentRuns,
  weekSummary,
  nextSetLabel,
  planOrderDiffers,
  setSideReps,
  applyOrderToPlan,
  backupDue,
  lastDone,
  taskKind,
  eventDuration,
  timelineFor,
  activityTime,
  fromMinutes,
  toMinutes,
  THEMES,
  themeOf,
  weekdays,
  uid,
  dateKey,
  localDate,
  shiftDate,
  emptyState,
  parseWorkout,
  previousExercise,
  streakStats,
  tasksOn,
  validateBackup,
  migrateState,
  activitiesOn,
  dayComplete,
  sessionKey,
  scheduleProgress,
  parseRunTime,
  runSeconds,
  formatRunTime,
  runPace,
  previousRuns,
  addWorkoutToDay,
  createSession,
  changeWeeklySchedule,
  previousSet,
  weeklyRecap,
  swapExercise,
  runComparison,
  runGoalResult,
  finishLiftingWorkout,
  moveWorkout,
  taskInvitation,
  CARDIO_MACHINES,
  removeWorkoutFromDay,
  removeWorkoutEveryWeek,
  retimeWorkoutEveryWeek,
  moveWorkoutEveryWeek,
} from './helper-model.js';
import { loadState, saveState, isNative } from './helper-store.js';
import {
  setReminder,
  setFitReminder,
  syncActivityReminders,
  enableActivityReminders,
  listenForReminderActions,
} from './helper-reminders.js';
import { applyReminderAction, leadFor, leadLabel, LEAD_CHOICES } from './reminder-plan.js';
import { brainLabel } from './brain.js';
import {
  scheduleContext,
  wantsALine,
  cardsFrom,
  fallbackTurn,
  cleanTurn,
  isQuestion,
  mentions,
} from './shavit-chat.js';
import { parseRemove, applyRemove, findRetime } from './chat-remove.js';
import { Share } from '@capacitor/share';
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
const $ = (id) => document.getElementById(id),
  esc = (s) =>
    String(s ?? '').replace(
      /[&<>"']/g,
      (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
    );
let deviceDirty = true,
  deviceLastRefresh = 0;
let deviceTimer,
  deviceBusy = false,
  deviceError = '',
  stepCount = null,
  stepUpdated = '',
  healthEnabled = false,
  brain = null;
let workoutTab = 'plans',
  openPlanId = null,
  graphRange = 'month',
  graphMetric = 'kg',
  graphExercise = '',
  graphOpen = false,
  progressFilter = '',
  recapOpen = false,
  editingRun = false,
  spaceScreen = null,
  restOwner = null, // the workout a running rest belongs to
  disposeGraph = () => {};
let state,
  day = dateKey(),
  view = 'today',
  monthAnchor = dateKey().slice(0, 7), // the Month tab's month, YYYY-MM
  activeId = null,
  sessionMode = false,
  editorAction,
  toastTimer,
  historyFilter = 'all',
  saveStatus = 'Saved on this device',
  recapAnchor = dateKey();
// What the last render showed, so the next one can celebrate a change (fire lit, day done) or
// slide a new screen in. null = nothing shown yet: the first render never celebrates.
let shownLit = null,
  shownDayDone = null,
  shownScreen = null;
watchTicks();
const face = `<svg class="face" aria-label="Shavit’s smiling face" role="img" viewBox="0 0 100 100"><path d="M79 49c2 23-12 34-32 32S18 69 19 48 32 18 51 19s29 12 28 30Z" stroke="currentColor" stroke-width="4" fill="none"/><path d="m37 41 1 5m24-6 1 5M35 59q16 16 30-1" stroke="currentColor" stroke-width="4" fill="none" stroke-linecap="round"/></svg>`;
// Workouts header: "2 of 3 done this week".
function headWeekLine() {
  const w = weekSummary(state, dateKey());
  return w.total ? `${w.done} of ${w.total} done this week` : 'No workouts planned this week';
}
function fireBadge() {
  const { streak, lit } = fireState(state, dateKey());
  return `<button class="fire ${lit ? 'lit' : ''}" id="streak-fire" aria-label="${streak}-day streak${lit ? ', today is logged' : ', log today’s workout to light it'}. Open progress.">${flame}<span>${streak}</span></button>`;
}
const fmt = (key) => localDate(key).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
const plan = (key) =>
  activitiesOn(state, key)
    .map((a) => a.name)
    .join(' + ') || 'Rest';
const activeKey = () => sessionKey(day, activeId);
const activeSession = () => state.sessions[activeKey()];
function tellView() {
  return `<form id="tell-form" class="tell" autocomplete="off"><label class="sr-only" for="tell-input">Tell Shavit what to add</label><input id="tell-input" name="tell" maxlength="200" placeholder="Tell Shavit… “guitar every Wed at 4”" enterkeyhint="send"><button type="submit" aria-label="Tell Shavit">→</button></form>`;
}
const whenLabel = (date, time) =>
  `${localDate(date).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}${time ? ' · ' + time : ''}`;
function tellMove(m) {
  if (m.missing === 'where') return toast('Move it where? Say a day or a time.');
  if (m.missing === 'what') return toast('Move what? Say its name.');
  const today = dateKey(),
    found = findMatches(state, m, today);
  if (!found.length) return toast(`I looked. Nothing called “${m.query}” coming up.`);
  const close = found.filter((f) => f.score === found[0].score);
  if (close.length > 1) {
    openEditor(
      'Which one?',
      `<div class="tell-pick">${close
        .slice(0, 6)
        .map(
          (f, i) =>
            `<button type="button" class="secondary" data-move-pick="${i}"><strong>${esc(f.name)}</strong><span>${esc(whenLabel(f.date, f.time))}</span></button>`,
        )
        .join('')}</div>`,
      () => {},
      'Cancel',
    );
    document
      .querySelectorAll('[data-move-pick]')
      .forEach((b) => (b.onclick = () => moveCard(close[Number(b.dataset.movePick)], m)));
    return;
  }
  moveCard(found[0], m);
}
function moveCard(item, m) {
  const dest = destination(item, m.to, dateKey()),
    kindWord = { event: 'EVENT', task: 'TASK', workout: 'WORKOUT' }[item.kind],
    everyDay = weekdays[localDate(dest.date).getDay()];
  openEditor(
    'Move it?',
    `<div class="tell-card"><small>MOVE · ${kindWord}</small><strong>${esc(item.name)}</strong><span class="tell-from">${esc(whenLabel(item.date, item.time))}</span><span>→ ${esc(whenLabel(dest.date, dest.time))}</span></div>${
      item.repeats
        ? `<fieldset class="tell-repeat"><legend class="sr-only">How often</legend><label><input type="radio" name="every" value="once" checked> Just this once</label><label><input type="radio" name="every" value="week"> Every week from then (${esc(everyDay)}s${dest.time ? ' at ' + esc(dest.time) : ''})</label></fieldset>`
        : ''
    }${item.kind === 'workout' ? '' : '<button type="button" class="secondary" id="tell-edit">Edit…</button>'}`,
    (form) => {
      const before = {
        tasks: structuredClone(state.tasks),
        schedule: structuredClone(state.schedule),
        dayPlans: structuredClone(state.dayPlans),
        sessions: structuredClone(state.sessions),
      };
      applyMove(state, item, dest, form.get('every') === 'week', dateKey());
      day = dest.date;
      setTimeout(
        () =>
          toast(`Moved. ${item.name}, ${whenLabel(dest.date, dest.time)}.`, async () => {
            Object.assign(state, before);
            await persist();
            render();
          }),
        0,
      );
    },
    'Move',
  );
  if ($('tell-edit')) $('tell-edit').onclick = () => taskEditor(item.id);
}
// Add what Tell Shavit (or the chat) understood. `p` comes from parseTell.
function addTold(p, lead = leadFor({ kind: p.kind })) {
  const task = {
    id: uid(),
    kind: p.kind,
    ...(p.kind === 'event' ? { duration: eventLength(p.time, p.end) } : {}),
    name: p.name.slice(0, 100),
    time: p.time,
    days: p.days,
    date: p.days.length ? '' : p.date,
    start: day,
    done: [],
    notify: true,
    lead,
    reminderAddedAt: Date.now(),
  };
  state.tasks = [...state.tasks, task];
  setTimeout(
    () => toast(state.activityReminders === false ? 'Added.' : 'Added. I’ll remind you. A lot.'),
    0,
  );
  return task;
}
function tellShavit(text) {
  if (!text.trim()) return;
  const m = parseMove(text, dateKey());
  if (m) return tellMove(m);
  const p = parseTell(text, dateKey(), day);
  if (p.missing.includes('name') || p.missing.includes('time')) {
    taskEditor(null, p.kind, p);
    toast(
      p.missing.includes('name')
        ? 'Didn’t catch what it is. What should I call it?'
        : 'Didn’t catch the time. When?',
    );
    return;
  }
  openEditor(
    'Shavit got it',
    `<div class="tell-card"><small>${p.kind === 'event' ? 'EVENT' : 'TASK'}</small><strong>${esc(p.name)}</strong><span>${esc(describeTell(p))}</span>${state.activityReminders === false ? '<p class="muted">Reminders are off in Settings.</p>' : ''}</div>${state.activityReminders === false ? '' : `<label for="tell-lead">First reminder</label><select id="tell-lead" name="lead">${LEAD_CHOICES.map((l) => `<option value="${l}" ${l === leadFor({ kind: p.kind }) ? 'selected' : ''}>${leadLabel(l)}</option>`).join('')}</select>`}<button type="button" class="secondary" id="tell-edit">Edit…</button>`,
    (form) => addTold(p, Number(form.get('lead') ?? leadFor({ kind: p.kind }))),
    'Add',
  );
  $('tell-edit').onclick = () => taskEditor(null, p.kind, p);
}
let weekSlide = 0;
let monthMode = 'workouts'; // Month tab: 'workouts' or 'days' (Rate your day colours)
function toast(text, undo) {
  $('toast').replaceChildren(document.createTextNode(text));
  if (undo) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = 'Undo';
    button.onclick = async () => {
      await undo();
      $('toast').style.display = 'none';
    };
    $('toast').append(button);
  }
  $('toast').style.display = 'flex';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => ($('toast').style.display = 'none'), undo ? 9000 : 3500);
}
function updateSaveStatus(text) {
  saveStatus = text;
  document.querySelectorAll('[data-save-status]').forEach((node) => (node.textContent = text));
}
let enablingReminders = false;
async function maybeEnableReminders() {
  if (!isNative || !state.onboarded || state.activityReminders !== undefined || enablingReminders)
    return;
  enablingReminders = true;
  try {
    await enableActivityReminders();
    state.activityReminders = true;
    state.activityRemindersSince = Date.now();
  } catch {
    state.activityReminders = false;
    toast('Enable task & gym reminders in More when you’re ready.');
  } finally {
    await saveState(state);
    enablingReminders = false;
  }
}
async function persist() {
  updateSaveStatus('Saving…');
  try {
    await saveState(state);
    await maybeEnableReminders();
    updateSaveStatus('Saved on this device');
    syncActivityReminders(state).catch(() =>
      toast('Saved. Could not refresh reminders; reopen Shavit to try again.'),
    );
    deviceDirty = true;
    scheduleDeviceRefresh();
  } catch (e) {
    updateSaveStatus('Could not save');
    toast('Could not save. Export a backup before closing.');
    throw e;
  }
}
function keepScroll() {
  const y = window.scrollY;
  render();
  window.scrollTo(0, y);
}
function openEditor(title, html, action, save = 'Save') {
  $('editor-content').onclick = null;
  $('editor-content').onchange = null;
  $('editor-title').textContent = title;
  $('editor-content').innerHTML = html;
  $('editor-error').textContent = '';
  $('editor-save').hidden = save === null;
  $('editor-save').textContent = save ?? '';
  $('editor-save').disabled = false;
  editorAction = action;
  if (!$('editor').open) $('editor').showModal();
  // A new sheet always starts at the top, never where the last one was scrolled to.
  $('editor').scrollTop = 0;
  $('editor-content').scrollTop = 0;
}
$('close-editor').onclick = () => $('editor').close();
$('editor').addEventListener('close', () => scheduleDeviceRefresh());
$('editor-form').onsubmit = async (e) => {
  e.preventDefault();
  $('editor-save').disabled = true;
  const before = structuredClone(state);
  try {
    await editorAction(new FormData(e.target));
    await persist();
    $('editor').close();
    render();
  } catch (error) {
    state = before;
    $('editor-error').textContent = error.message;
  } finally {
    $('editor-save').disabled = false;
  }
};
const option = (v, selected) =>
  `<option value="${esc(v)}" ${v === selected ? 'selected' : ''}>${esc(v)}</option>`;
const defaultTime = (type) => (type === 'run' ? '07:00' : '17:30');
const timeField = (activity, index) =>
  `<input type="time" data-time required aria-label="${weekdays[index]} ${esc(activity.name || activity.type)} start time" value="${esc(activity.time ?? defaultTime(activity.type))}">`;
function scheduleRow(activity, index) {
  const duration = esc(String(activity.duration ?? (activity.type === 'run' ? 45 : 60)));
  if (activity.type === 'run')
    return `<div class="schedule-activity run-activity" data-row data-id="${esc(activity.id)}" data-duration="${duration}"><input type="hidden" data-type value="run"><input type="hidden" data-name value="${esc(activity.name || 'Run')}"><span class="run-label">${esc(activity.name || 'Run')}</span>${timeField(activity, index)}<button type="button" data-remove-activity aria-label="Remove ${esc(activity.name || 'Run')}">×</button></div>`;
  return `<div class="schedule-activity" data-row data-id="${esc(activity.id)}" data-duration="${duration}"><label class="sr-only">Activity type</label><select data-type aria-label="${weekdays[index]} activity type"><option value="lift" ${activity.type !== 'run' ? 'selected' : ''}>Lift</option><option value="run">Run</option></select><input data-name aria-label="${weekdays[index]} activity name" list="plan-names" required maxlength="80" placeholder="Upper, Lower, Full body…" value="${esc(activity.name)}">${timeField(activity, index)}<button type="button" data-remove-activity aria-label="Remove ${esc(activity.name || 'activity')}">×</button></div>`;
}
function scheduleFields() {
  return `<p class="muted">Your split, your way. Name any workout and add as many activities as you need. Lift and run on the same day. Leave a day empty for rest.</p><datalist id="plan-names">${[...new Set([...state.templates.map((t) => t.name), 'Upper', 'Lower', 'Full body', 'Push', 'Pull', 'Legs', 'Easy run', 'Long run'])].map((n) => `<option value="${esc(n)}">`).join('')}</datalist>${weekdays.map((name, i) => `<section class="schedule-day"><h3>${name}</h3><div data-day-activities="${i}">${state.schedule[i].map((a) => scheduleRow(a, i)).join('')}</div><p class="muted rest-label" ${state.schedule[i].length ? 'hidden' : ''}>Rest day</p><button type="button" class="text-button" data-add-activity="${i}">＋ Add lift</button><button type="button" class="text-button" data-add-run="${i}">＋ Add run</button></section>`).join('')}`;
}
function bindSchedule() {
  $('editor-content').onchange = (event) => {
    if (event.target.matches('select[data-type]') && event.target.value === 'run') {
      const row = event.target.closest('[data-row]'),
        i = Number(row.parentElement.dataset.dayActivities);
      row.outerHTML = scheduleRow({ id: row.dataset.id, name: 'Run', type: 'run' }, i);
    }
  };
  $('editor-content').onclick = (event) => {
    const add = event.target.closest('[data-add-activity], [data-add-run]'),
      remove = event.target.closest('[data-remove-activity]');
    if (add) {
      const i = Number(add.dataset.addActivity ?? add.dataset.addRun),
        list = $('editor-content').querySelector(`[data-day-activities="${i}"]`);
      if (list.children.length >= 10) {
        $('editor-error').textContent = 'Up to 10 activities per day.';
        return;
      }
      list.insertAdjacentHTML(
        'beforeend',
        scheduleRow(
          {
            id: uid(),
            name: add.hasAttribute('data-add-run') ? 'Run' : '',
            type: add.hasAttribute('data-add-run') ? 'run' : 'lift',
          },
          i,
        ),
      );
      list.parentElement.querySelector('.rest-label').hidden = true;
      list.lastElementChild.querySelector('input:not([type=hidden])')?.focus();
    }
    if (remove) {
      const section = remove.closest('.schedule-day');
      remove.closest('[data-row]').remove();
      section.querySelector('.rest-label').hidden =
        section.querySelectorAll('[data-row]').length > 0;
    }
  };
}
function readSchedule() {
  return weekdays.map((_, i) =>
    [...$('editor-content').querySelector(`[data-day-activities="${i}"]`).children].map((row) => ({
      id: row.dataset.id,
      name: row.querySelector('[data-name]').value.trim(),
      type: row.querySelector('[data-type]').value,
      time: row.querySelector('[data-time]').value,
      duration: Number(row.dataset.duration) || 60,
    })),
  );
}
// "Start with a plan": a beginner plan (gym only, or gym + running) fills the week editor below
// it, arranged around the days the person can train and the time of day they like.
let starterDays = null; // the chosen plan's id, e.g. '3' or '3+2'
let starterFits = true; // false while the picked days are too few for the plan
const planButton = (p) =>
  `<button type="button" class="starter-choice" data-starter="${p.id}" aria-pressed="false" aria-label="${p.runs ? `${p.lifts} lifts + ${p.runs} runs a week` : `${p.days} days a week`}: ${esc(p.title)}"><b>${p.runs ? `${p.lifts}+${p.runs}` : p.days}</b><span>${p.runs ? `${p.lifts} lifts · ${p.runs} runs` : 'days a week'}<small>${esc(p.title)}</small></span></button>`;
function starterPicker(own) {
  return `<section class="starter" aria-label="Start with a plan">${own ? '<h3>New to the gym? Start with a plan</h3>' : ''}<p class="muted">Pick a plan and the days you can train. Shavit arranges the week for you, and you can change anything later.</p><p class="list-label">GYM</p><div class="starter-choices" role="group" aria-label="Gym plans">${STARTER_PLANS.filter(
    (p) => !p.runs,
  )
    .map(planButton)
    .join(
      '',
    )}</div><p class="list-label">GYM + RUNNING</p><div class="starter-choices" role="group" aria-label="Gym and running plans">${STARTER_PLANS.filter(
    (p) => p.runs,
  )
    .map(planButton)
    .join(
      '',
    )}</div>${own ? '<button type="button" class="starter-choice starter-own" data-starter="own" aria-pressed="false"><span>I’ll build my own</span></button>' : ''}<div class="starter-fit" id="starter-fit" hidden><p class="fit-label" id="free-days-label">Days you can train</p><div class="free-days" role="group" aria-labelledby="free-days-label">${weekdays.map((d, i) => `<button type="button" data-free-day="${i}" aria-pressed="false" aria-label="${d}">${d.slice(0, 2)}</button>`).join('')}</div><p class="fit-label" id="train-when-label">Usually train</p><div class="train-when" role="group" aria-labelledby="train-when-label">${[
    ['morning', 'Morning'],
    ['midday', 'Midday'],
    ['evening', 'Evening'],
  ]
    .map(
      ([v, t]) =>
        `<button type="button" data-train-when="${v}" aria-pressed="${v === 'evening'}">${t}</button>`,
    )
    .join(
      '',
    )}</div></div><p class="muted starter-note" id="starter-note" aria-live="polite"></p>${tailorFields()}</section>`;
}
// "Make it fit me": optional answers that shape the plan's exercises (program-builder.js).
const selectField = (id, label, options, value) =>
  `<div><label for="${id}">${label}</label><select id="${id}">${Object.entries(options)
    .map(([v, t]) => `<option value="${v}" ${v === value ? 'selected' : ''}>${esc(t)}</option>`)
    .join('')}</select></div>`;
const tailorFields = () =>
  `<details class="starter-tailor" id="starter-tailor"><summary>Make it fit me <small>optional · 5 questions</small></summary><p class="muted">Shavit picks the exercises and sets for you from its exercise library.</p><div class="fieldgrid">${selectField('fit-goal', 'Goal', GOALS, 'muscle')}${selectField('fit-experience', 'Experience', EXPERIENCE, 'new')}</div><div class="fieldgrid">${selectField('fit-minutes', 'Workout length', Object.fromEntries(MINUTES.map((m) => [String(m), `${m} min`])), '60')}${selectField('fit-equipment', 'Equipment', EQUIPMENT, 'gym')}</div><p class="muted fit-note">${EQUIPMENT_HINT}</p><fieldset class="fit-avoid"><legend>Go easy on</legend>${Object.entries(
    AVOID,
  )
    .map(
      ([v, t]) => `<label><input type="checkbox" name="fit-avoid" value="${v}"> ${esc(t)}</label>`,
    )
    .join(
      '',
    )}</fieldset><p class="muted fit-note">Something hurts? Shavit only picks easier exercises. It isn’t medical advice; check with a doctor or physio about pain.</p></details>`;
function readTailor() {
  if (!$('starter-tailor')?.open) return null;
  return {
    goal: $('fit-goal').value,
    experience: $('fit-experience').value,
    minutes: Number($('fit-minutes').value),
    equipment: $('fit-equipment').value,
    avoid: [...document.querySelectorAll('[name="fit-avoid"]:checked')].map((b) => b.value),
  };
}
// Adds the chosen plan's workouts: tailored when "Make it fit me" is open, else the starter plan.
function addChosenPlan(names) {
  const answers = readTailor();
  if (!answers) return addStarterTemplates(state, starterDays, names);
  const program = buildProgram({ ...answers, days: starterDays });
  const saved = saveProgram(state, program, names);
  // Workouts last as long as the person said.
  for (const day of state.schedule)
    for (const a of day) if (saved.includes(a.name)) a.duration = answers.minutes;
  return saved;
}
function bindStarter(original) {
  starterDays = null;
  starterFits = true;
  const section = $('editor-content').querySelector('.starter');
  let free = [],
    when = 'evening';
  const fill = (week) =>
    week.forEach((activities, i) => {
      const list = $('editor-content').querySelector(`[data-day-activities="${i}"]`);
      list.innerHTML = activities.map((a) => scheduleRow(a, i)).join('');
      list.parentElement.querySelector('.rest-label').hidden = activities.length > 0;
    });
  const arrange = () => {
    const plan = starterPlan(starterDays);
    section
      .querySelectorAll('[data-free-day]')
      .forEach((b) =>
        b.setAttribute('aria-pressed', String(free.includes(Number(b.dataset.freeDay)))),
      );
    section
      .querySelectorAll('[data-train-when]')
      .forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.trainWhen === when)));
    const week = starterSchedule(starterDays, free, when);
    if (!week) {
      $('starter-note').textContent =
        `This plan needs at least ${minDays(plan)} days. Pick more days, or a smaller plan.`;
      $('starter-note').classList.add('warn');
      starterFits = false;
      return;
    }
    $('starter-note').classList.remove('warn');
    starterFits = true;
    // A gym-only plan keeps the runs already in the week; a gym + running plan brings its own.
    fill(
      plan.runs
        ? week
        : week.map((day, i) => [...day, ...original[i].filter((a) => a.type === 'run')]),
    );
    const doubled = week.filter((d) => d.length === 2).length;
    $('starter-note').textContent = `${plan.note} ${
      doubled
        ? `With ${free.length} days, ${doubled === 1 ? 'one day has' : `${doubled} days have`} an easy run in the morning and a lift in the evening.`
        : 'Hard days are kept apart, with rest in between.'
    } Change any day below.`;
  };
  section.addEventListener('click', (event) => {
    const day = event.target.closest('[data-free-day]');
    if (day && starterDays) {
      const d = Number(day.dataset.freeDay);
      free = free.includes(d) ? free.filter((x) => x !== d) : [...free, d];
      return arrange();
    }
    const time = event.target.closest('[data-train-when]');
    if (time && starterDays) {
      when = time.dataset.trainWhen;
      return arrange();
    }
    const choice = event.target.closest('[data-starter]');
    if (!choice) return;
    section
      .querySelectorAll('[data-starter]')
      .forEach((b) => b.setAttribute('aria-pressed', String(b === choice)));
    if (choice.dataset.starter === 'own') {
      starterDays = null;
      $('starter-fit').hidden = true;
      fill(original);
      $('starter-note').textContent = 'Your week is yours to build below.';
      return;
    }
    starterDays = choice.dataset.starter;
    free = [...starterPlan(starterDays).defaultDays];
    $('starter-fit').hidden = false;
    arrange();
  });
}
function setup() {
  openEditor(
    'Your week, your way',
    starterPicker(true) + scheduleFields(),
    () => {
      state.schedule = readSchedule();
      if (state.schedule.flat().some((a) => !a.name))
        throw new Error('Name each activity or remove its row.');
      if (starterDays && !starterFits) throw new Error('Pick more days for this plan first.');
      if (starterDays) addChosenPlan(state.schedule.flat().map((a) => a.name));
      state.start = dateKey();
      state.onboarded = true;
    },
    'Let’s go',
  );
  bindSchedule();
  bindStarter(structuredClone(state.schedule));
}
function starterFromWorkouts() {
  openEditor(
    'Start with a plan',
    starterPicker(false) +
      scheduleFields() +
      '<p class="muted">This replaces the lifting in your weekly schedule from today; your runs stay, unless you pick a gym + running plan. Past days and your history stay as they are. A saved plan with the same name keeps its own exercises, unless you use “Make it fit me”: then it gets the new ones.</p>',
    () => {
      if (!starterDays) throw new Error('Pick a plan first.');
      if (!starterFits) throw new Error('Pick more days for this plan first.');
      const next = readSchedule();
      if (next.flat().some((a) => !a.name))
        throw new Error('Name each activity or remove its row.');
      changeWeeklySchedule(state, next);
      const tailored = Boolean(readTailor());
      const added = addChosenPlan(next.flat().map((a) => a.name));
      toast(
        added.length
          ? `${tailored ? 'Built' : 'Added'} ${added.length} ${added.length === 1 ? 'plan' : 'plans'}: ${added.join(', ')}.`
          : 'Your week is set. Your saved plans kept their exercises.',
      );
    },
    'Use this plan',
  );
  bindSchedule();
  bindStarter(structuredClone(state.schedule));
}

function navIcon(id) {
  const paths = {
    today: 'M5 4h14v16H5z M8 2v4 M16 2v4 M5 9h14 M8 13h3 M8 16h6',
    plans: 'M5 9v6 M8 6v12 M16 6v12 M19 9v6 M8 12h8',
    progress: 'M4 19V5 M4 19h16 M7 15l4-4 4 2 5-8',
    month:
      'M4 4h4v4H4z M10 4h4v4h-4z M16 4h4v4h-4z M4 10h4v4H4z M10 10h4v4h-4z M16 10h4v4h-4z M4 16h4v4H4z M10 16h4v4h-4z',
    settings: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z M5 20c1-4 4-6 7-6s6 2 7 6',
  };
  return `<svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[id]}"/></svg>`;
}
// The launch screen (index.html) shows Shavit's smile in the theme colours,
// then fades away once the first screen is ready.
function dismissLaunch() {
  const launch = $('launch');
  if (!launch || launch.dataset.leaving) return;
  launch.dataset.leaving = '1';
  setTimeout(() => {
    launch.classList.add('gone');
    setTimeout(() => launch.remove(), 400);
  }, 350);
}
function applyTheme() {
  const theme = themeOf(state);
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem('shavit-theme', theme);
  } catch {}
  document.documentElement.classList.toggle('app', isApp);
  nativeTheme(theme);
  const colour = { midnight: '#0c1526', paper: '#f5efe3', coach: '#0d0e10' }[theme];
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', colour);
}
function render() {
  applyTheme();
  dismissLaunch();
  disposeGraph();
  if (!state.onboarded || new URLSearchParams(location.search).has('welcome')) {
    $('app').innerHTML = heroView(face, state.onboarded);
    if (document.documentElement.classList.contains('qa-sandbox'))
      document.querySelector('.welcome-brand').href = '?sandbox=1&welcome=1';
    const start = () => {
      const params = new URLSearchParams(location.search);
      params.delete('welcome');
      history.replaceState(null, '', location.pathname + (params.size ? '?' + params : ''));
      if (state.onboarded) render();
      else setup();
    };
    $('get-started').onclick = start;
    document.querySelectorAll('[data-welcome-open]').forEach((button) => (button.onclick = start));
    return;
  }
  const today = day === dateKey(),
    stats = streakStats(state),
    start = shiftDate(day, -localDate(day).getDay());
  $('app').innerHTML =
    `<main class="ui ${sessionMode ? 'logging-mode' : ''} ${(view === 'today' && sessionMode) || (view === 'plans' && workoutTab === 'plans' && openPlanId && state.templates.some((t) => t.id === openPlanId)) ? 'has-sub' : ''}"><header class="top ${view === 'today' || view === 'plans' || view === 'month' ? 'compact' : ''}"><button id="face-says" class="face-says" type="button" aria-label="Talk to Shavit">${face}</button><div class="titles">${
      view === 'today'
        ? `<h1>${today ? 'Today' : weekdays[localDate(day).getDay()]}</h1><p class="h-sub">${localDate(day).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}</p>`
        : view === 'plans'
          ? `<h1>Workouts</h1><p class="h-sub">${headWeekLine()}</p>`
          : view === 'month'
            ? `<h1>${monthName(monthAnchor)}</h1><p class="h-sub">${monthAnchor.slice(0, 4)}</p>`
            : `<h1>You</h1><p class="h-sub">Your space, kept on this phone</p>`
    }</div><div class="head-right">${fireBadge()}${view === 'today' && !state.says?.tapped ? '<div id="says-bubble" class="says-bubble says-hint" role="status">psst. tap me.</div>' : ''}</div></header>${
      view === 'today'
        ? `<div class="datebar planner-bar"><div class="pill"><button id="prev-week" aria-label="Previous week">‹</button><button id="choose-date" aria-label="Choose a date">${localDate(day).toLocaleDateString('en-GB', { month: 'long' })}</button><button id="next-week" aria-label="Next week">›</button></div><div class="pill"><button id="today" ${today ? '' : 'class="away" aria-label="Back to today"'}>Today</button>${sessionMode ? '' : '<button id="add-task" aria-label="Add a task or event">＋</button>'}</div></div><div class="week">${weekdays
            .map((name, i) => {
              const key = shiftDate(start, i);
              return `<button class="day ${key === day ? 'selected' : ''} ${key === dateKey() ? 'today' : ''} ${dayComplete(state, key) ? 'done' : ''}" data-day="${key}" aria-label="${name} ${fmt(key)}, ${esc(plan(key))}"><small>${name.slice(0, 3)}</small><strong>${localDate(key).getDate()}</strong><span class="dot ${dayComplete(state, key) ? 'is-done' : plan(key) === 'Rest' ? 'is-rest' : 'is-train'}" aria-hidden="true"></span></button>`;
            })
            .join('')}</div>${sessionMode ? workoutView() : todayView(stats)}`
        : view === 'plans'
          ? plansView()
          : view === 'month'
            ? monthView()
            : settingsView()
    }</main><nav class="nav" aria-label="Main navigation">${[
      ['today', '◷', 'Day'],
      ['plans', '▤', 'Workouts'],
      ['month', '▦', 'Month'],
      ['settings', '☷', 'You'],
    ]
      .map(
        ([id, icon, name]) =>
          `<button data-view="${id}" class="${view === id ? 'active' : ''}" ${view === id ? 'aria-current="page"' : ''}><span aria-hidden="true">${navIcon(id)}</span><small>${name}</small></button>`,
      )
      .join('')}</nav>`;
  bind();
  afterRender();
  // The rest keeps going on every screen; it ends on Skip, time up, or when its workout is finished.
  if (restActive() && (!restOwner || state.sessions[restOwner.key]?.completed !== false))
    stopRest();
  scheduleDeviceRefresh();
  // The tour shows once after setup, on the website and in the iPhone app.
  if (state.onboarded && !state.tutorialVersion) queueMicrotask(startTutorial);
  // From 20:00, once a day, Shavit asks how the day was (off in You → Ask how my day was).
  else if (
    view === 'today' &&
    !sessionMode &&
    shouldAskRating(state) &&
    !document.querySelector('dialog[open]')
  ) {
    state.rateAsked = dateKey();
    saveState(state).catch(() => {});
    queueMicrotask(() => openRateSheet(dateKey(), { auto: true }));
  }
}
function afterRender() {
  popTicked();
  bindFitCard();
  bindMonth();
  const today = dateKey();
  const { streak, lit } = fireState(state, today);
  const done = dayComplete(state, today);
  if (shownLit === false && lit) {
    // The count-up plays once a day. A second workout the same day shows the fire, same number.
    const again = state.fireShown?.date === today && state.fireShown.streak === streak;
    celebrateFire(streak, !again);
    state.fireShown = { date: today, streak };
    saveState(state).catch(() => {});
  }
  if (shownDayDone === false && done) celebrateDay();
  shownLit = lit;
  shownDayDone = done;
  // A different screen (tab, workout, plan, a Your space page) slides in; re-renders of the same one don't.
  const screen = [view, sessionMode, openPlanId, spaceScreen].join('|');
  if (shownScreen !== null && screen !== shownScreen)
    document.querySelector('#app > main')?.classList.add('enter');
  shownScreen = screen;
}
function startTutorial() {
  const scheduled = new Set(
    state.schedule
      .flat()
      .filter((a) => a.type === 'lift')
      .map((a) => a.name),
  );
  showTutorial(
    async () => {
      state.tutorialVersion = 1;
      await saveState(state);
    },
    {
      native: isNative,
      hasPlan: state.templates.some((t) => scheduled.has(t.name) && t.exercises.length),
    },
  );
}
function stepsView() {
  if (!healthEnabled) return '';
  const goal = state.stepGoal ?? 10000;
  return `<section class="card steps-card" aria-label="Daily steps"><div class="section-head" style="margin-top:0"><h2>A little movement.</h2><button id="step-goal" class="text-button">Goal: ${goal.toLocaleString()}</button></div><p class="steps-total">${stepCount === null ? '—' : stepCount.toLocaleString()} <small>steps today</small></p>${stepCount !== null ? `<progress max="${goal}" value="${Math.min(stepCount, goal)}" aria-label="${stepCount} of ${goal} steps"></progress><p class="muted">${stepCount >= goal ? 'Daily goal reached. Nice one.' : (goal - stepCount).toLocaleString() + ' to go.'} Separate from your schedule.</p>` : `<p class="muted">${healthEnabled ? 'Connect Apple Health to see steps from your iPhone and Apple Watch.' : 'Apple Health is prepared; this test build needs HealthKit signing before it can connect.'}</p>`}<button id="connect-health" class="text-button">${state.healthConnected ? 'Refresh Apple Health' : 'Connect Apple Health'} ↗</button>${stepUpdated ? '<small class="muted">Updated ' + new Date(stepUpdated).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + '</small>' : ''}</section>`;
}
function connectionsView() {
  if (!isIPhone()) return '';
  return `<section class="card"><h2>Your phone, connected.</h2><p class="muted">Optional. Calendar plans stay on this device.</p><h3>Main calendar</h3><p class="muted">${state.calendar?.enabled ? esc(state.calendar.name) : 'Bring the events from your main calendar into your day. Shavit only reads it.'}</p><details class="quiet-details"><summary>How calendar sync works</summary><p class="muted">One way: from your calendar into Shavit. Shavit reads your main calendar (30 days back, 3 months ahead) while it’s open and when you return. It never adds, changes or deletes calendar events. Calendar events are read-only in Shavit: you can check them off, and when you move, rename or delete one in Calendar, Shavit follows.</p></details>${state.calendar?.enabled ? `<button class="secondary" id="sync-calendar">Sync now</button><button class="text-button" id="disconnect-calendar">Disconnect calendar</button>${state.calendar.lastSync ? '<p class="muted">Last synced ' + new Date(state.calendar.lastSync).toLocaleString() + '</p>' : ''}` : '<button class="secondary" id="connect-calendar">Connect main calendar</button>'}${deviceError ? `<p class="error">${esc(deviceError)}</p>` : ''}${healthEnabled ? `<h3>Apple Health</h3><p class="muted">Read today’s steps only. Your daily goal stays separate from tasks and training.</p><button class="secondary" id="connect-health">${state.healthConnected ? 'Refresh' : 'Connect'} Apple Health</button><button class="text-button" id="step-goal">Daily step goal · ${(state.stepGoal ?? 10000).toLocaleString()}</button>` : ''}</section>`;
}
const HOUR = 56;
function todayView(stats) {
  const progress = scheduleProgress(state, day),
    { timed, untimed, allDay } = timelineFor(state, day),
    now = new Date(),
    nowMin = day === dateKey() ? now.getHours() * 60 + now.getMinutes() : null;
  const block = (i) => {
    const style = `top:${(i.start / 60) * HOUR}px;height:${Math.max(((i.end - i.start) / 60) * HOUR - 3, 34)}px;left:calc(var(--gutter) + (100% - var(--gutter)) * ${i.lane} / ${i.lanes});width:calc((100% - var(--gutter)) / ${i.lanes} - 4px)`;
    if (i.kind === 'event')
      return `<div class="slot slot-event ${i.done ? 'is-done' : ''} ${i.end - i.start < 60 ? 'short' : ''} ${i.lanes > 1 ? 'narrow' : ''} ${i.fromYesterday ? 'from-yesterday' : ''}" style="${style}"><button class="event-open grow" data-edit-task="${esc(i.id)}" aria-label="Edit ${esc(i.name)}"><strong>${esc(i.name)}</strong><small>${i.fromYesterday ? `until ${i.until} · from yesterday` : `${esc(i.time)} – ${i.until}${i.nextDay ? ' next day' : ''}`}</small></button>${
        // The rest of last night's event: ticking it off belongs to the day it started.
        i.fromYesterday
          ? ''
          : `<label class="check-hit"><input class="check" type="checkbox" data-task="${esc(i.id)}" aria-label="Complete ${esc(i.name)}" ${i.done ? 'checked' : ''}></label>`
      }</div>`;
    if (i.kind === 'task')
      return `<div class="slot slot-task ${i.done ? 'is-done' : ''}" style="${style}"><label class="check-hit"><input class="check" type="checkbox" data-task="${esc(i.id)}" aria-label="Complete ${esc(i.name)}" ${i.done ? 'checked' : ''}></label><span class="grow">${esc(i.name)}</span><small>${esc(i.time)}</small><button class="text-button" data-edit-task="${esc(i.id)}" aria-label="Edit ${esc(i.name)}">⋯</button></div>`;
    const session = state.sessions[sessionKey(day, i.id)];
    const count = (
      session?.exercises ??
      state.templates.find((t) => t.name === i.name)?.exercises ??
      []
    ).length;
    return `<div class="slot slot-workout ${session?.completed ? 'is-done' : ''} ${i.end - i.start < 60 ? 'short' : ''}" style="${style}"><button class="slot-open" data-open-activity="${esc(i.id)}" aria-label="${session?.completed ? 'View' : 'Open'} ${esc(i.name)} →"><strong>${esc(i.name)}${session?.completed ? ' ✓' : ''}</strong><small>${esc(i.time)} – ${fromMinutes(i.end % 1440)} · ${i.type === 'run' ? 'Run' : i.type === 'cardio' ? 'Cardio' : count + ' exercises'}</small></button><button class="text-button" data-time-activity="${esc(i.id)}" aria-label="Time for ${esc(i.name)}">⋯</button></div>`;
  };
  const backup = day === dateKey() ? backupDue(state) : null;
  return `${tellView()}${stepsView()}${
    backup
      ? `<div class="backup-card" role="note"><span class="grow"><strong>Time for a little backup?</strong><small>${backup.never ? 'You haven’t saved one yet.' : `Last one was ${backup.days} days ago.`} It stays on your device.</small></span><button class="backup-save" id="backup-save">Save</button><button class="icon backup-later" id="backup-later" aria-label="Remind me in a week">×</button></div>`
      : ''
  }${fitCard()}${
    untimed.length
      ? `<button class="needs-time" id="place-times"><span>${untimed.length} ${untimed.length === 1 ? 'item needs' : 'items need'} a time</span><span class="accent">Place ${untimed.length === 1 ? 'it' : 'them'} →</span></button>`
      : ''
  }${
    allDay.length
      ? `<div class="all-day" aria-label="All-day events">${allDay.map((i) => `<div class="all-day-item ${i.done ? 'is-done' : ''}"><label class="check-hit"><input class="check" type="checkbox" data-task="${esc(i.id)}" ${i.done ? 'checked' : ''} aria-label="${esc(i.name)} done"></label><button class="all-day-open" data-edit-task="${esc(i.id)}">${esc(i.name)}<small>All day</small></button></div>`).join('')}</div>`
      : ''
  }${
    timed.length || untimed.length
      ? ''
      : `<div class="rest-day" role="note"><span class="grow"><strong>${activitiesOn(state, day).length ? 'Nothing timed yet' : 'Rest day'}</strong><small>Recovery belongs in your plan. Add a task or a workout any time.</small></span><button class="secondary" id="rest-add">＋ Add</button></div>`
  }<section class="timeline" id="timeline" aria-label="Day timeline"><div class="timeline-grid" style="height:${24 * HOUR}px">${Array.from(
    { length: 24 },
    (_, h) => `<div class="hour" style="top:${h * HOUR}px"><span>${h}:00</span></div>`,
  ).join(
    '',
  )}${nowMin === null ? '' : `<div class="now-line" style="top:${(nowMin / 60) * HOUR}px" aria-label="Now ${fromMinutes(nowMin)}"></div>`}${timed.map(block).join('')}</div></section>`;
}
// ── Month tab: the month at a glance, your fit on each day; tap a day for its fit and list ──
const monthName = (ym) =>
  localDate(ym.slice(0, 7) + '-01').toLocaleDateString('en-GB', { month: 'long' });
const shiftMonth = (ym, by) => {
  const d = localDate(ym.slice(0, 7) + '-01');
  d.setMonth(d.getMonth() + by);
  return dateKey(d).slice(0, 7);
};
function monthView() {
  const { cells, fits, workouts } = monthGrid(state, monthAnchor),
    thisMonth = monthAnchor === dateKey().slice(0, 7),
    plural = (n, word) => `<b>${n}</b> ${word}${n === 1 ? '' : 's'}`;
  const cell = (c) => {
    if (!c) return '<span class="month-cell blank" aria-hidden="true"></span>';
    const src = c.fit ? fitSrc(c.date) : null,
      label = `${weekdays[localDate(c.date).getDay()]} ${fmt(c.date)}${c.fit ? ', fit saved' : ''}${c.workout === 'done' ? ', workout done' : c.workout === 'planned' ? ', workout planned' : ''}`;
    const rated = monthMode === 'days' ? ratingOn(state, c.date) : null;
    if (monthMode === 'days')
      return `<button class="month-cell rate-cell ${c.today ? 'today' : ''} ${c.future ? 'future' : ''} ${rated ? `rated r${rated.r}` : ''}" data-month-day="${c.date}" aria-label="${esc(`${weekdays[localDate(c.date).getDay()]} ${fmt(c.date)}${rated ? `, ${ratingName(rated.r)}` : c.future ? '' : ', not rated'}${c.workout === 'done' ? ', workout done' : ''}`)}"><span class="month-num">${c.day}</span><span class="month-mark ${c.workout === 'done' ? 'done' : ''}" aria-hidden="true"></span></button>`;
    return `<button class="month-cell ${c.weekend ? 'weekend' : ''} ${c.today ? 'today' : ''} ${c.future ? 'future' : ''}" data-month-day="${c.date}" aria-label="${esc(label)}"><span class="month-num">${c.day}</span><span class="month-mark ${c.workout ?? ''}" aria-hidden="true">${c.workout === 'done' ? '✓' : ''}</span>${c.fit ? `<span class="month-fit">${src ? `<img src="${src}" alt="">` : ''}</span>` : ''}</button>`;
  };
  const modeSwitch = `<div class="segmented month-mode" role="tablist" aria-label="Month shows">${[
    ['workouts', 'Workouts'],
    ['days', 'Days'],
  ]
    .map(
      ([k, n]) =>
        `<button role="tab" data-month-mode="${k}" aria-selected="${monthMode === k}">${n}</button>`,
    )
    .join('')}</div>`;
  return `${modeSwitch}<div class="datebar month-bar"><div class="pill"><button id="prev-month" aria-label="Previous month">‹ ${monthName(shiftMonth(monthAnchor, -1)).slice(0, 3)}</button><button id="next-month" aria-label="Next month">${monthName(shiftMonth(monthAnchor, 1)).slice(0, 3)} ›</button></div><div class="pill"><button id="this-month" ${thisMonth ? '' : 'class="away" aria-label="Back to this month"'}>Today</button></div></div><p class="month-sum">${state.showFit || fits ? `${plural(fits, 'fit')} · ` : ''}${plural(workouts, 'workout')}</p><div class="month-week" aria-hidden="true">${['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d) => `<span>${d}</span>`).join('')}</div><div class="month-grid">${cells.map(cell).join('')}</div>${monthMode === 'days' ? daysExtras() : ''}`;
}
// Month → Days: the legend, what Shavit noticed, and the way to the year.
function daysExtras() {
  const noticed = noticedMonth(state, monthAnchor);
  return `<div class="rate-legend" aria-hidden="true">${RATINGS.map((x) => `<span><i class="rate-dot r${x.r}"></i>${x.short}</span>`).join('')}</div>${noticed ? `<div class="list rate-noticed"><div class="list-row"><span class="rate-chip r5">${ratingFace(5, 24)}</span><span class="grow"><small>Shavit noticed</small><strong>${esc(noticed)}</strong></span></div></div>` : `<p class="hint rate-hint">Tap a day to rate it. After a few days, Shavit tells you what he notices.</p>`}<div class="list"><button class="list-row" id="open-year"><span class="grow"><strong>Your year</strong></span><span class="row-side">${monthAnchor.slice(0, 4)}</span><span class="chev" aria-hidden="true">›</span></button></div>`;
}
function bindMonth() {
  if (view !== 'month') return;
  const go = (ym) => {
    monthAnchor = ym;
    render();
  };
  $('prev-month').onclick = () => go(shiftMonth(monthAnchor, -1));
  $('next-month').onclick = () => go(shiftMonth(monthAnchor, 1));
  $('this-month').onclick = () => go(dateKey().slice(0, 7));
  document.querySelectorAll('[data-month-mode]').forEach(
    (b) =>
      (b.onclick = () => {
        monthMode = b.dataset.monthMode;
        render();
      }),
  );
  document
    .querySelectorAll('[data-month-day]')
    .forEach(
      (b) =>
        (b.onclick = () =>
          monthMode === 'days' && b.dataset.monthDay <= dateKey()
            ? openRateSheet(b.dataset.monthDay)
            : openMonthDay(b.dataset.monthDay)),
    );
  if ($('open-year')) $('open-year').onclick = () => openYear(Number(monthAnchor.slice(0, 4)));
}
// "How was today?": five faces, one optional line, Save. Also opens for any past day from Month → Days.
function openRateSheet(date, { auto = false } = {}) {
  document.querySelector('dialog.rate-sheet')?.remove();
  const dialog = document.createElement('dialog');
  dialog.className = 'rate-sheet';
  document.body.append(dialog);
  const had = ratingOn(state, date);
  let pick = had?.r ?? 0;
  const isToday = date === dateKey(),
    when = isToday
      ? 'Today'
      : localDate(date).toLocaleDateString('en-GB', {
          weekday: 'long',
          day: 'numeric',
          month: 'long',
        }),
    items = dayList(state, date),
    done = items.filter((i) => i.done).length,
    summary = items.length ? `${when} had ${done} of ${items.length} things done.` : '';
  const draw = () => {
    dialog.innerHTML = `<form method="dialog" class="rate-form"><div class="rate-head"><div><p class="rate-when">${esc(when)}</p><h2>${isToday ? 'How was today?' : 'How was this day?'}</h2></div><button type="button" class="text-button" data-rate-close>${auto ? 'Not now' : 'Close'}</button></div><div class="rate-faces" role="radiogroup" aria-label="Rating">${RATINGS.map((x) => `<button type="button" role="radio" aria-checked="${pick === x.r}" class="rate-pick r${x.r} ${pick === x.r ? 'on' : ''}" data-rate="${x.r}"><span class="rate-chip r${x.r}">${ratingFace(x.r, 36)}</span><small>${x.name}</small></button>`).join('')}</div><label class="rate-note">One line about ${isToday ? 'today' : 'this day'}, if you want<input name="note" maxlength="140" value="${esc(had?.note ?? '')}" autocomplete="off"></label>${summary ? `<p class="hint">${esc(summary)}</p>` : ''}<button type="submit" class="primary" ${pick ? '' : 'disabled'}>${pick ? `Save ${esc(ratingName(pick).replace(' day', ''))}` : 'Pick a face'}</button>${had ? '<button type="button" class="text-button danger" data-rate-clear>Clear this rating</button>' : ''}</form>`;
    dialog.querySelector('[data-rate-close]').onclick = () => dialog.close();
    dialog.querySelectorAll('[data-rate]').forEach(
      (b) =>
        (b.onclick = () => {
          const note = dialog.querySelector('[name=note]').value;
          pick = Number(b.dataset.rate);
          draw();
          dialog.querySelector('[name=note]').value = note;
        }),
    );
    const clear = dialog.querySelector('[data-rate-clear]');
    if (clear)
      clear.onclick = async () => {
        rateDay(state, date, 0);
        await persist();
        dialog.close();
        render();
        toast('Rating cleared.', async () => {
          rateDay(state, date, had.r, had.note ?? '');
          await persist();
          render();
        });
      };
    dialog.querySelector('form').onsubmit = async (e) => {
      e.preventDefault();
      if (!pick) return;
      try {
        rateDay(state, date, pick, dialog.querySelector('[name=note]').value);
        await persist();
        dialog.close();
        render();
        toast(
          `${isToday ? 'Today' : 'That day'} saved as ${ratingName(pick).replace(' day', '').toLowerCase()}.`,
        );
      } catch (error) {
        toast(error.message);
      }
    };
  };
  dialog.addEventListener('close', () => dialog.remove());
  draw();
  dialog.showModal();
}
// The year: every day as a small bar in its colour, what Shavit noticed, and Share my year.
function openYear(year) {
  document.querySelector('dialog.year-sheet')?.remove();
  const dialog = document.createElement('dialog');
  dialog.className = 'year-sheet';
  document.body.append(dialog);
  const grid = yearGrid(state, year),
    noticed = noticedYear(state, year),
    good = goodDays(state, year);
  dialog.innerHTML = `<div class="year-head"><button class="text-button" data-year-close>Close</button></div><h2 class="year-title">${year}</h2><p class="year-sub">Your year, one day at a time</p><div class="year-grid" role="img" aria-label="Every day of ${year} in its rating colour. ${good} solid or great days.">${'JFMAMJJASOND'
    .split('')
    .map((m) => `<span class="year-m">${m}</span>`)
    .join('')}${Array.from({ length: 31 }, (_, d) =>
    grid
      .map((days) =>
        d < days.length
          ? `<i class="year-bar ${days[d] ? `r${days[d]}` : ''}"></i>`
          : '<i class="year-bar none"></i>',
      )
      .join(''),
  ).join(
    '',
  )}</div><div class="rate-legend" aria-hidden="true">${RATINGS.map((x) => `<span><i class="rate-dot r${x.r}"></i>${x.short}</span>`).join('')}</div>${noticed ? `<div class="list rate-noticed"><div class="list-row"><span class="grow"><small>Shavit noticed</small><strong>${esc(noticed)}</strong></span></div></div>` : ''}<button class="primary" data-year-share ${good || Object.keys(state.ratings ?? {}).some((d) => d.startsWith(String(year))) ? '' : 'disabled'}>Share my year</button>`;
  dialog.querySelector('[data-year-close]').onclick = () => dialog.close();
  dialog.querySelector('[data-year-share]').onclick = async () => {
    try {
      const png = await yearCard(state, year),
        name = `shavit-year-${year}.png`;
      if (isNative) {
        const file = await Filesystem.writeFile({
          path: name,
          data: png.split(',')[1],
          directory: Directory.Cache,
        });
        await Share.share({ title: `My ${year} with Shavit`, files: [file.uri] });
      } else {
        const a = document.createElement('a');
        a.href = png;
        a.download = name;
        a.click();
      }
    } catch (error) {
      if (!/cancel/i.test(error?.message ?? '')) toast('Could not make the image.');
    }
  };
  dialog.addEventListener('close', () => dialog.remove());
  dialog.showModal();
}
// One day from the Month tab: its fit big (‹ › jump between fits), its list, and a way there.
function openMonthDay(start) {
  let date = start;
  const dialog = document.createElement('dialog');
  dialog.className = 'month-day';
  document.body.append(dialog);
  const fitDates = () =>
    Object.keys(state.fits ?? {})
      .filter((d) => d <= dateKey())
      .sort();
  const draw = () => {
    if (!dialog.isConnected) return;
    const has = !!state.fits?.[date],
      src = has ? fitSrc(date, draw) : null,
      future = date > dateKey(),
      all = fitDates(),
      prev = [...all].reverse().find((d) => d < date),
      next = all.find((d) => d > date),
      items = dayList(state, date),
      name = weekdays[localDate(date).getDay()].slice(0, 3),
      when = localDate(date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
    const photo = has
      ? `<div class="month-photo">${src ? `<img src="${src}" alt="Your fit, ${esc(fmt(date))}">` : ''}${prev ? `<button class="month-photo-nav prev" data-month-go="${prev}" aria-label="Previous fit">‹</button>` : ''}${next ? `<button class="month-photo-nav next" data-month-go="${next}" aria-label="Next fit">›</button>` : ''}</div>`
      : future
        ? ''
        : `<button class="month-photo empty" data-month-add aria-label="Add the fit for ${esc(fmt(date))}">${camera}<span>${date === dateKey() ? 'What are you wearing? Snap it.' : 'Add the photo from that day.'}</span></button>`;
    const list = items.length
      ? `<ul class="month-list">${items
          .map(
            (i) =>
              `<li class="${i.done ? 'done' : ''}"><span class="month-check" aria-hidden="true">${i.done ? '✓' : ''}</span><span class="grow">${esc(i.name)}</span><small>${i.time ? (i.until ? `${i.time} – ${i.until}` : i.time) : ''}${i.done ? `${i.time ? ' · ' : ''}done` : ''}</small></li>`,
          )
          .join('')}</ul>`
      : `<p class="muted month-empty">${future ? 'Nothing planned yet.' : 'Nothing on this day.'}</p>`;
    dialog.innerHTML = `<div class="month-day-head"><h2>${name} <span>· ${when}</span></h2><button class="icon" data-month-close aria-label="Close">×</button></div>${photo}${list}<button class="primary" data-month-open>Go to this day →</button>${has ? '<div class="month-day-more"><button class="text-button" data-month-add>Change photo</button><span aria-hidden="true">·</span><button class="text-button" data-month-remove>Remove</button></div>' : ''}<input type="file" id="fit-file" accept="image/*" hidden>`;
    dialog.querySelector('[data-month-close]').onclick = () => dialog.close();
    dialog.querySelectorAll('[data-month-go]').forEach(
      (b) =>
        (b.onclick = () => {
          date = b.dataset.monthGo;
          draw();
        }),
    );
    dialog
      .querySelectorAll('[data-month-add]')
      .forEach((b) => (b.onclick = () => pickFit(date, draw)));
    dialog.querySelector('[data-month-open]').onclick = () => {
      dialog.close();
      day = date;
      view = 'today';
      sessionMode = false;
      render();
      window.scrollTo(0, 0);
    };
    const remove = dialog.querySelector('[data-month-remove]');
    if (remove)
      remove.onclick = async () => {
        const gone = date,
          photo = await getFit(gone),
          entry = state.fits[gone];
        await removeFit(gone);
        fitCache.delete(gone);
        const { [gone]: _, ...rest } = state.fits;
        state.fits = rest;
        await persist();
        dialog.close(); // the Undo below must be tappable, so the sheet goes first
        render();
        toast('Fit removed.', async () => {
          if (photo) await putFit(gone, photo);
          fitCache.set(gone, photo);
          state.fits = { ...(state.fits ?? {}), [gone]: entry };
          await persist();
          render();
        });
      };
  };
  dialog.addEventListener('close', () => dialog.remove());
  draw();
  dialog.showModal();
}
// ── Fit check: one outfit photo a day, and the week's fits on Sunday ──
const fitCache = new Map(),
  fitLoading = new Set();
// The photo for a day: a data URL, null if none, or undefined while it loads (then render again).
function fitSrc(date, rerender = render) {
  if (!state.fits?.[date]) return null;
  if (fitCache.has(date)) return fitCache.get(date);
  if (!fitLoading.has(date)) {
    fitLoading.add(date);
    getFit(date).then((src) => {
      fitCache.set(date, src);
      fitLoading.delete(date);
      rerender();
    });
  }
  return undefined;
}
const camera =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8.5A2.5 2.5 0 0 1 6.5 6h1.6l1.4-2h5l1.4 2h1.6A2.5 2.5 0 0 1 20 8.5v8a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 16.5Z" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="12" cy="12.5" r="3.6" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>';
function fitCard() {
  // Off until you turn it on in You: no nagging card on days you don't take a photo.
  if (!state.showFit || day > dateKey()) return '';
  const isToday = day === dateKey(),
    title = isToday ? 'Today’s fit' : `Fit · ${fmt(day)}`,
    has = !!state.fits?.[day],
    src = fitSrc(day),
    sunday = isToday && localDate(day).getDay() === 0,
    weekLabel = sunday ? 'Last week’s fits →' : 'Your week in fits →';
  // One compact row, so the day's timeline keeps its room on small screens.
  return `<section class="fit-card ${has ? 'has' : ''}" aria-label="${esc(title)}"><input type="file" id="fit-file" accept="image/*" hidden>${
    has
      ? `<button class="fit-thumb" data-fit-view aria-label="See ${esc(title)}">${src ? `<img src="${src}" alt="">` : ''}</button>`
      : `<button class="fit-add" data-fit-add aria-label="Add your fit">${camera}</button>`
  }<div class="grow"><h3>${esc(title)}${has ? ' ✓' : ''}</h3><p class="muted">${has ? 'Saved · <button class="text-button fit-change" data-fit-add>Change</button>' : isToday ? 'What are you wearing? Snap it.' : 'Add the photo from that day.'}</p></div><button class="fit-week" data-fits-week aria-label="${weekLabel}">${sunday ? 'Last week' : 'Week'} →</button></section>`;
}
// Pick or take a photo for a date (the iPhone offers camera or library).
function pickFit(date, after = render) {
  const input =
    $('fit-file') ??
    Object.assign(document.createElement('input'), { type: 'file', accept: 'image/*' });
  input.value = '';
  input.onchange = async () => {
    const file = input.files[0];
    if (!file) return;
    try {
      const photo = await shrinkPhoto(file);
      await putFit(date, photo);
      fitCache.set(date, photo);
      state.fits = { ...(state.fits ?? {}), [date]: { at: new Date().toISOString() } };
      await persist();
      selectFeel();
      toast(date === dateKey() ? 'Fit saved. Looking good.' : 'Fit saved.');
      render();
      after();
    } catch (error) {
      toast(error.message || 'Couldn’t save this photo.');
    }
  };
  input.click();
}
function bindFitCard() {
  document.querySelectorAll('[data-fit-add]').forEach((b) => (b.onclick = () => pickFit(day)));
  document.querySelectorAll('[data-fits-week]').forEach((b) => {
    b.onclick = () => {
      const sunday = day === dateKey() && localDate(day).getDay() === 0;
      openFitsWeek(sunday ? shiftDate(day, -7) : day);
    };
  });
  const view = document.querySelector('[data-fit-view]');
  if (view) view.onclick = () => openFitsWeek(day);
}
// The week's fits: Sun–Wed on top, Thu–Sat below, like a little calendar of outfits.
function openFitsWeek(anyDay) {
  let dates = weekOf(anyDay);
  const dialog = document.createElement('dialog');
  dialog.className = 'fits-week';
  document.body.append(dialog);
  const range = () => `${fmt(dates[0])} – ${fmt(dates[6])}`;
  const draw = () => {
    if (!dialog.isConnected) return;
    const tiles = dates
      .map((d) => {
        const src = fitSrc(d, draw),
          future = d > dateKey(),
          name = weekdays[localDate(d).getDay()].slice(0, 3);
        return `<div class="fits-day"><span>${name}</span>${
          state.fits?.[d]
            ? `<button class="fits-tile" data-fit-day="${d}" aria-label="${name} ${fmt(d)}: change fit">${src ? `<img src="${src}" alt="${name}'s fit">` : ''}</button>`
            : `<button class="fits-tile empty" data-fit-day="${d}" ${future ? 'disabled' : ''} aria-label="${name} ${fmt(d)}: ${future ? 'not yet' : 'add a fit'}"><b>${localDate(d).getDate()}</b>${future ? '' : '<small>＋</small>'}</button>`
        }</div>`;
      })
      .join('');
    const count = dates.filter((d) => state.fits?.[d]).length;
    dialog.innerHTML = `<div class="fits-head"><button class="icon" data-fits-prev aria-label="Previous week">‹</button><h2>${range()}</h2><button class="icon" data-fits-next aria-label="Next week" ${dates[6] >= dateKey() ? 'disabled' : ''}>›</button><button class="icon" data-fits-close aria-label="Close">×</button></div><p class="muted">${count ? `${count} of 7 fits this week.` : 'No fits this week yet.'}</p><div class="fits-grid">${tiles}</div><button class="primary" data-fits-share ${count ? '' : 'disabled'}>${isNative ? 'Share your week ↗' : 'Download your week ↗'}</button>`;
    dialog.querySelector('[data-fits-close]').onclick = () => dialog.close();
    dialog.querySelector('[data-fits-prev]').onclick = () => {
      dates = weekOf(shiftDate(dates[0], -7));
      draw();
    };
    dialog.querySelector('[data-fits-next]').onclick = () => {
      dates = weekOf(shiftDate(dates[0], 7));
      draw();
    };
    dialog
      .querySelectorAll('[data-fit-day]')
      .forEach((b) => (b.onclick = () => pickFit(b.dataset.fitDay, draw)));
    dialog.querySelector('[data-fits-share]').onclick = () => shareFitsWeek(dates, range());
  };
  dialog.addEventListener('close', () => dialog.remove());
  draw();
  dialog.showModal();
}
async function shareFitsWeek(dates, title) {
  try {
    const css = getComputedStyle(document.documentElement),
      v = (name) => css.getPropertyValue(name).trim();
    const days = await Promise.all(
      dates.map(async (d) => ({
        date: d,
        label: weekdays[localDate(d).getDay()].slice(0, 3),
        photo: state.fits?.[d] ? await getFit(d) : null,
      })),
    );
    const png = await weekCollage(days, title, {
      bg: v('--c-0c1526'),
      text: v('--c-edf2fc'),
      accent: v('--c-86b9ff'),
      muted: v('--c-91a2bd'),
      panel: v('--c-0f1c30'),
    });
    const name = `shavit-fits-${dates[0]}.png`;
    if (isNative) {
      const file = await Filesystem.writeFile({
        path: name,
        data: png.split(',')[1],
        directory: Directory.Cache,
      });
      await Share.share({ title: 'My week in fits', files: [file.uri] });
    } else {
      const a = document.createElement('a');
      a.href = png;
      a.download = name;
      a.click();
    }
  } catch (error) {
    if (!/cancel/i.test(String(error?.message)))
      toast('Couldn’t make the image. Please try again.');
  }
}
function placeTimesEditor() {
  const { untimed } = timelineFor(state, day);
  openEditor(
    'Give everything a time',
    `<p class="muted">Every task and workout lives at a time on your day. Workouts keep their time every week unless you change it.</p>${untimed
      .map(
        (i) =>
          `<div class="fieldgrid"><div><label for="place-${esc(i.id)}">${esc(i.name)}</label><input id="place-${esc(i.id)}" type="time" required name="${i.kind}:${esc(i.id)}" value="${i.kind === 'task' ? '09:00' : defaultTime(i.type)}"></div>${i.kind === 'activity' ? `<div><label for="dur-${esc(i.id)}">Minutes</label><input id="dur-${esc(i.id)}" type="number" min="5" max="600" required name="duration:${esc(i.id)}" value="${i.type === 'run' ? 45 : 60}"></div>` : ''}</div><div class="place-actions">${
            i.kind === 'activity'
              ? `<button type="button" class="secondary" data-move-act="${esc(i.id)}" aria-label="Move ${esc(i.name)} to another day">Move</button><button type="button" class="secondary" data-skip-act="${esc(i.id)}" aria-label="Skip ${esc(i.name)} today">Skip today</button><button type="button" class="secondary danger" data-remove-act="${esc(i.id)}" aria-label="Remove ${esc(i.name)}">Remove</button>`
              : `<button type="button" class="secondary" data-edit-task="${esc(i.id)}" aria-label="Edit or remove ${esc(i.name)}">Edit or remove</button>`
          }</div>`,
      )
      .join(
        '',
      )}<div class="place-more"><button type="button" class="secondary" id="place-add">＋ Add something</button><button type="button" class="text-button" id="place-later">Not now</button></div>`,
    (form) => {
      for (const i of untimed) {
        const time = form.get(`${i.kind}:${i.id}`);
        if (i.kind === 'task') state.tasks.find((t) => t.id === i.id).time = time;
        else setActivityTime(i.id, time, Number(form.get(`duration:${i.id}`)), false);
      }
    },
  );
  // Not today after all? Move it (only these dates, like everywhere else) instead of giving it a time.
  document.querySelectorAll('[data-move-act]').forEach((b) => {
    b.onclick = () => moveWorkoutEditor(b.dataset.moveAct);
  });
  // Change your mind right here: skip it today, remove it (today or every week), edit a task,
  // add something else, or just close it and decide later.
  const closeThen = (fn) => () => {
    $('editor').close();
    fn();
  };
  document.querySelectorAll('[data-skip-act]').forEach((b) => {
    b.onclick = closeThen(() =>
      removeWorkout(b.dataset.skipAct, false).catch((e) => toast(e.message)),
    );
  });
  document.querySelectorAll('[data-remove-act]').forEach((b) => {
    b.onclick = closeThen(() => removeWorkoutEditor(b.dataset.removeAct));
  });
  document.querySelectorAll('[data-edit-task]').forEach((b) => {
    b.onclick = closeThen(() => taskEditor(b.dataset.editTask));
  });
  $('place-add').onclick = closeThen(() => addChooser());
  $('place-later').onclick = () => $('editor').close();
}
function setActivityTime(id, time, duration, onlyToday) {
  if (onlyToday && !state.dayPlans[day])
    state.dayPlans[day] = structuredClone(activitiesOn(state, day));
  const list = state.dayPlans[day] ?? state.schedule[localDate(day).getDay()];
  const a = list.find((a) => a.id === id);
  a.time = time;
  a.duration = duration;
}
function activityTimeEditor(id) {
  const a = activitiesOn(state, day).find((a) => a.id === id),
    t = activityTime(state, a) ?? {
      time: defaultTime(a.type),
      duration: a.type === 'run' ? 45 : 60,
    },
    weekly = !state.dayPlans[day];
  openEditor(
    `${esc(a.name)} · ${fmt(day)}`,
    `<div class="fieldgrid"><div><label for="act-time">Start time</label><input id="act-time" name="time" type="time" required value="${esc(t.time)}"></div><div><label for="act-duration">Minutes</label><input id="act-duration" name="duration" type="number" min="5" max="600" required value="${t.duration}"></div></div>${weekly ? `<label class="repeat-workout"><input type="checkbox" name="only"> Only on ${fmt(day)} (otherwise every ${weekdays[localDate(day).getDay()]})</label>` : ''}<button type="button" class="secondary" id="move-from-time">Move to another day</button><button type="button" class="text-button danger" id="remove-from-time">Remove…</button>`,
    (form) => setActivityTime(id, form.get('time'), Number(form.get('duration')), form.has('only')),
  );
  $('move-from-time').onclick = () => moveWorkoutEditor(id);
  $('remove-from-time').onclick = () => removeWorkoutEditor(id);
}
// Press and hold a workout on the timeline (about half a second, without moving): it lifts up.
// Drag it up or down to a new time, or onto a day in the week strip to move it there.
// Let go without dragging and the Remove sheet opens, as before.
// Listens on the document, so a re-render in the middle of the press doesn't lose it.
// The click that ends a press-and-hold is skipped; the next press clears the flag.
let longPressFired = false;
{
  const SNAP = 15;
  let timer = null,
    press = null, // { id, x, y, type }
    drag = null; // { id, slot, box, start, length, y0, scroll0, minutes, target, moved, raf }
  const cancel = () => {
    clearTimeout(timer);
    timer = null;
  };
  const movable = (id) => day >= dateKey() && !state.sessions[sessionKey(day, id)]?.completed;
  const lift = (id) => {
    longPressFired = true;
    tapFeel();
    const button = document.querySelector(`[data-open-activity="${CSS.escape(id)}"]`),
      slot = button?.closest('.slot'),
      item = timelineFor(state, day).timed.find((t) => t.kind === 'activity' && t.id === id);
    if (!slot || !item || !movable(id)) {
      press = null;
      return removeWorkoutEditor(id);
    }
    drag = {
      id,
      slot,
      box: $('timeline'),
      start: item.start,
      length: item.end - item.start,
      y0: press.y,
      scroll0: $('timeline').scrollTop,
      minutes: item.start,
      target: null,
      moved: false,
      raf: 0,
      lastY: press.y,
    };
    slot.classList.add('lifted');
    document.body.classList.add('dragging-workout');
  };
  const label = () => {
    const small = drag.slot.querySelector('small');
    if (!small) return;
    small.textContent = drag.target
      ? `Move to ${weekdays[localDate(drag.target).getDay()].slice(0, 3)} ${fmt(drag.target)}`
      : `${fromMinutes(drag.minutes)} – ${fromMinutes((drag.minutes + drag.length) % 1440)}`;
  };
  const follow = (clientX, clientY) => {
    drag.lastY = clientY;
    // Over a day in the week strip? That day is the target; the time stays.
    const over = document.elementFromPoint(clientX, clientY)?.closest?.('[data-day]');
    const target =
      over && over.dataset.day !== day && over.dataset.day >= dateKey() ? over.dataset.day : null;
    document
      .querySelectorAll('[data-day].drop-target')
      .forEach((d) => d.classList.remove('drop-target'));
    if (target) over.classList.add('drop-target');
    drag.target = target;
    drag.slot.classList.toggle('to-day', !!target);
    const dy = clientY - drag.y0 + (drag.box.scrollTop - drag.scroll0),
      raw = drag.start + (dy / HOUR) * 60,
      minutes = Math.min(
        Math.max(Math.round(raw / SNAP) * SNAP, 0),
        24 * 60 - Math.max(drag.length, SNAP),
      );
    // Over a day, the block waits where it was (the timeline would clip it), saying where it goes.
    if (target) drag.slot.style.transform = '';
    else {
      drag.slot.style.transform = `translateY(${((minutes - drag.start) / 60) * HOUR}px)`;
      if (minutes !== drag.minutes) tapFeel();
      drag.minutes = minutes;
    }
    label();
  };
  // Near the top or bottom of the timeline, keep scrolling while the finger rests there.
  const edgeScroll = () => {
    if (!drag) return;
    const r = drag.box.getBoundingClientRect(),
      edge = 48;
    let step = 0;
    if (drag.lastY < r.top + edge && drag.lastY > r.top - 4) step = -8;
    else if (drag.lastY > r.bottom - edge) step = 8;
    if (step && !drag.target) {
      drag.box.scrollTop += step;
      follow(press.x, drag.lastY);
    }
    drag.raf = requestAnimationFrame(edgeScroll);
  };
  const drop = () => {
    const d = drag;
    drag = null;
    cancelAnimationFrame(d.raf);
    document.body.classList.remove('dragging-workout');
    document
      .querySelectorAll('[data-day].drop-target')
      .forEach((x) => x.classList.remove('drop-target'));
    if (!d.moved) {
      d.slot.classList.remove('lifted');
      d.slot.style.transform = '';
      return removeWorkoutEditor(d.id);
    }
    if (d.target) return placeWorkout(d.id, { to: d.target });
    if (d.minutes === d.start) {
      d.slot.classList.remove('lifted');
      d.slot.style.transform = '';
      return;
    }
    placeWorkout(d.id, { time: fromMinutes(d.minutes) });
  };
  document.addEventListener('pointerdown', (e) => {
    const button = e.target.closest?.('[data-open-activity]');
    longPressFired = false;
    if (!button || e.button !== 0) return;
    press = { id: button.dataset.openActivity, x: e.clientX, y: e.clientY, type: e.pointerType };
    cancel();
    timer = setTimeout(() => {
      timer = null;
      lift(press.id);
    }, 500);
  });
  document.addEventListener('pointermove', (e) => {
    if (timer && Math.hypot(e.clientX - press.x, e.clientY - press.y) > 8) cancel();
    if (!drag) return;
    if (!drag.moved && Math.hypot(e.clientX - press.x, e.clientY - drag.y0) < 6) return;
    press.x = e.clientX;
    drag.moved = true;
    if (!drag.raf) drag.raf = requestAnimationFrame(edgeScroll);
    follow(e.clientX, e.clientY);
  });
  // While a workout is lifted the page must not scroll under the finger (iPhone).
  document.addEventListener(
    'touchmove',
    (e) => {
      if (drag) e.preventDefault();
    },
    { passive: false },
  );
  document.addEventListener('pointerup', () => {
    cancel();
    if (drag) drop();
  });
  document.addEventListener('pointercancel', () => {
    cancel();
    if (!drag) return;
    const d = drag;
    drag = null;
    cancelAnimationFrame(d.raf);
    document.body.classList.remove('dragging-workout');
    render();
  });
  // Right-click on a computer opens the Remove sheet. On a phone the system's own long-press
  // menu is blocked, since holding is how a workout is picked up.
  document.addEventListener('contextmenu', (e) => {
    const button = e.target.closest?.('[data-open-activity]');
    if (!button) return;
    e.preventDefault();
    if (longPressFired || drag || press?.type === 'touch') return;
    cancel();
    longPressFired = true;
    removeWorkoutEditor(button.dataset.openActivity);
  });
}
// After a drag: a new time, or another day. A weekly workout asks: just this day, or every week?
function placeWorkout(id, { time, to }) {
  const a = activitiesOn(state, day).find((x) => x.id === id);
  if (!a) return render();
  const weekday = localDate(day).getDay(),
    weekly = state.schedule[weekday].some((x) => x.id === id),
    duration = activityTime(state, a)?.duration ?? 60,
    toName = to && weekdays[localDate(to).getDay()],
    sameWeekday = to && localDate(to).getDay() === weekday;
  const apply = async (everyWeek) => {
    const before = {
      schedule: structuredClone(state.schedule),
      dayPlans: structuredClone(state.dayPlans),
      sessions: structuredClone(state.sessions),
    };
    if (to) {
      if (everyWeek) moveWorkoutEveryWeek(state, day, id, to);
      else moveWorkout(state, day, to, id);
    } else if (everyWeek) retimeWorkoutEveryWeek(state, day, id, time);
    else setActivityTime(id, time, duration, true);
    await persist();
    render();
    toast(
      to
        ? `${a.name} moved to ${everyWeek ? `every ${toName}` : fmt(to)}.`
        : `${a.name} at ${time}${everyWeek ? ` every ${weekdays[weekday]}` : ` on ${fmt(day)}`}.`,
      async () => {
        Object.assign(state, before);
        await persist();
        render();
      },
    );
  };
  if (!weekly || sameWeekday) {
    apply(false).catch((e) => {
      render();
      toast(e.message);
    });
    return;
  }
  openEditor(
    to ? `Move ${a.name} to ${toName}?` : `${a.name} at ${time}?`,
    `<p class="muted">It’s on your schedule every ${weekdays[weekday]}. Your history stays as it is.</p><button type="button" class="secondary" id="place-every-week">${to ? `Every ${toName} from now on` : `Every ${weekdays[weekday]} from now on`}</button>`,
    () => apply(false),
    to ? 'Just this week' : `Just ${fmt(day)}`,
  );
  // Closing the sheet without choosing puts the workout back.
  $('editor').addEventListener('close', () => render(), { once: true });
  $('place-every-week').onclick = async () => {
    try {
      await apply(true);
      $('editor').close();
    } catch (e) {
      $('editor-error').textContent = e.message;
    }
  };
}
function removeWorkoutEditor(id) {
  const a = activitiesOn(state, day).find((x) => x.id === id);
  if (!a) return;
  const done = state.sessions[sessionKey(day, id)]?.completed,
    weekly = state.schedule[localDate(day).getDay()].some((x) => x.id === id),
    weekdayName = weekdays[localDate(day).getDay()];
  if (done) {
    openEditor(
      `Remove ${a.name}?`,
      '<p class="muted">You finished this workout, so it stays in your history and on this day.</p>',
      () => {},
      'OK',
    );
    return;
  }
  openEditor(
    `Remove ${a.name}?`,
    `<p class="muted">${weekly ? `It’s on your schedule every ${weekdayName}.` : `It’s only on ${fmt(day)}.`} Your history stays as it is.</p>${weekly ? `<button type="button" class="secondary danger-outline" id="remove-every-week">Every ${weekdayName} from now on</button>` : ''}`,
    () => removeWorkout(id, false),
    weekly ? `Just ${fmt(day)}` : 'Remove',
  );
  if (weekly)
    $('remove-every-week').onclick = async () => {
      try {
        await removeWorkout(id, true);
        $('editor').close();
      } catch (e) {
        $('editor-error').textContent = e.message;
      }
    };
}
async function removeWorkout(id, everyWeek) {
  const before = {
    schedule: structuredClone(state.schedule),
    dayPlans: structuredClone(state.dayPlans),
    sessions: structuredClone(state.sessions),
  };
  const name = activitiesOn(state, day).find((x) => x.id === id)?.name ?? 'Workout';
  if (everyWeek) removeWorkoutEveryWeek(state, day, id);
  else removeWorkoutFromDay(state, day, id);
  await persist();
  render();
  toast(
    everyWeek
      ? `${name} removed from every ${weekdays[localDate(day).getDay()]}.`
      : `${name} removed from ${fmt(day)}.`,
    async () => {
      Object.assign(state, before);
      await persist();
      render();
    },
  );
}
// The timeline fills the screen from where it starts down to the tab bar.
function fitTimeline() {
  const box = $('timeline'),
    nav = document.querySelector('.nav');
  if (!box) return;
  // Measure against the tab bar itself, not window.innerHeight: on iPhone (WebKit)
  // innerHeight can include space the tab bar and safe area already cover.
  const top = box.getBoundingClientRect().top + window.scrollY,
    bottom = nav ? nav.getBoundingClientRect().top : window.innerHeight;
  box.style.height = Math.max(180, bottom - top - 8) + 'px';
}
window.addEventListener('resize', () => fitTimeline());
function scrollTimeline() {
  const box = $('timeline');
  const { timed } = timelineFor(state, day),
    n = new Date(),
    target = day === dateKey() ? n.getHours() * 60 + n.getMinutes() : (timed[0]?.start ?? 8 * 60);
  // iOS sizes the box late (fonts, safe areas), and scrollTop set before that is clamped to 0.
  // So size and scroll again after layout settles, until the person scrolls themselves.
  const settle = () => {
    fitTimeline();
    if (box && !box.dataset.touched) box.scrollTop = Math.max(0, (target / 60 - 1) * HOUR - 16);
  };
  if (box) {
    const mark = () => (box.dataset.touched = '1');
    box.addEventListener('pointerdown', mark, { once: true });
    box.addEventListener('wheel', mark, { once: true, passive: true });
    box.addEventListener('touchstart', mark, { once: true, passive: true });
  }
  settle();
  requestAnimationFrame(() => requestAnimationFrame(settle));
  setTimeout(settle, 300);
  document.fonts?.ready.then(settle).catch(() => {});
}
function workoutView() {
  const s = activeSession();
  if (!s) return '';
  if (s.type === 'run') return runView(s);
  if (s.type === 'cardio') return cardioView(s);
  const checked = s.exercises.flatMap((e) => e.sets).filter((s) => s.done).length,
    total = s.exercises.reduce((n, e) => n + e.sets.length, 0);
  return `<button class="back" id="back-workout">← Your day</button><div class="section-head"><h2>${esc(s.plan)} · ${fmt(day)}</h2><span class="pill">${checked}/${total} SETS</span></div><p class="save-note" data-save-status>${saveStatus}</p><progress max="${total || 1}" value="${checked}"></progress>${s.exercises.length ? '' : '<p class="empty">No exercises yet. Add your first one below, and Shavit remembers it for next time.</p>'}${!s.completed && s.exercises.length > 1 ? '<button class="text-button reorder-link" id="reorder-exercises">↕ Change the order</button>' : ''}${s.exercises
    .map((e, i) => {
      const prev = previousExercise(state, e.name, day);
      return `<section class="card exercise"><div class="section-head" style="margin:0"><h3>${esc(e.name)}${e.oneArm ? ' <small class="one-arm-tag">one arm · L / R</small>' : ''}</h3><div class="exercise-actions"><button class="text-button" data-howto="${esc(e.name)}" aria-label="How to do ${esc(e.name)}">How to</button><button class="text-button" data-exercise-swap="${i}" ${s.completed ? 'disabled' : ''}>Swap</button><button class="text-button" data-exercise-edit="${i}" ${s.completed ? 'disabled' : ''}>Edit</button></div></div>${prev ? `<p class="previous">Last time · ${fmt(prev.date)} · shown beside each set</p>` : i === 0 ? '<p class="previous">Your first logged session. Every rep starts somewhere.</p>' : ''}${e.note ? `<p class="muted">${esc(e.note)}</p>` : ''}<div class="set-head"><span>SET TYPE</span><span>KG</span><span>${e.oneArm ? 'REPS L · R' : 'REPS'}</span><span>LAST TIME</span><span>DONE</span></div>${e.sets
        .map(
          (set, j) =>
            `<div class="set-row"><select data-kind="${i},${j}" aria-label="${esc(e.name)} set ${j + 1} type" ${s.completed ? 'disabled' : ''}><option value="warmup" ${set.kind === 'warmup' ? 'selected' : ''}>Warm-up</option><option value="working" ${set.kind === 'working' ? 'selected' : ''}>Working</option></select><input data-set="${i},${j},kg" required type="number" inputmode="decimal" min="0" max="2000" step="any" value="${set.kg}" aria-label="${esc(e.name)} set ${j + 1} kg" ${s.completed ? 'disabled' : ''}>${
              e.oneArm
                ? `<span class="lr">${['L', 'R']
                    .map(
                      (side) =>
                        `<input data-side="${i},${j},${side}" required type="number" inputmode="decimal" min="0.5" max="1000" step="0.5" placeholder="${side}" value="${set['reps' + side] || ''}" aria-label="${esc(e.name)} set ${j + 1} ${side === 'L' ? 'left' : 'right'} reps" ${s.completed ? 'disabled' : ''}>`,
                    )
                    .join('')}</span>`
                : `<input data-set="${i},${j},reps" required type="number" inputmode="decimal" min="0.5" max="1000" step="0.5" placeholder="Reps" value="${set.reps || ''}" aria-label="${esc(e.name)} set ${j + 1} reps" ${s.completed ? 'disabled' : ''}>`
            }<span class="set-last" aria-label="Previous results for set ${j + 1}">${(() => {
              const last = previousSet(e, j, prev);
              return last
                ? `${last.kg} kg <span>× ${e.oneArm && last.repsL ? `${last.repsL}L ${last.repsR}R` : last.reps}</span>`
                : '—';
            })()}</span><label class="check-hit"><input class="check" type="checkbox" data-done="${i},${j}" aria-label="Complete ${esc(e.name)} set ${j + 1}" ${set.done ? 'checked' : ''} ${s.completed ? 'disabled' : ''}></label></div>`,
        )
        .join(
          '',
        )}${!s.completed ? `<button class="text-button danger exercise-remove" data-exercise-remove="${i}" aria-label="Remove ${esc(e.name)} from this workout">Remove from this workout</button>` : ''}</section>`;
    })
    .join(
      '',
    )}<details class="workout-tools"><summary>Share & routine options</summary><button class="secondary" id="export-workout-photo">Export workout photo ↗</button><button class="secondary" id="save-session-plan">Use these exercises as my plan</button></details><button class="secondary" id="add-exercise" ${s.completed ? 'disabled' : ''}>＋ Add exercise</button>${s.completed ? '<p class="empty">Workout completed ✓</p><button id="reopen-workout" class="secondary">Edit saved results</button>' : `<button class="primary" id="finish-workout" ${total === 0 || checked !== total || day > dateKey() ? 'disabled' : ''}>Finish workout ✓</button><p class="muted">Check every set to finish. Changes save as you go.${day > dateKey() ? ' Future workouts cannot be completed yet.' : ''}</p>`}`;
}
function runSummary(s) {
  const c = runComparison(state, s),
    seconds = runSeconds(s),
    delta = (n) =>
      n === null
        ? 'Add your time to compare.'
        : n > 0
          ? `${formatRunTime(n)} faster`
          : n < 0
            ? `${formatRunTime(-n)} slower`
            : 'Same time';
  return `<div class="run-metrics"><div><small>YOUR TIME</small><strong>${seconds ? formatRunTime(seconds) : '—'}</strong></div><div><small>PACE / KM</small><strong>${runPace(s)}</strong></div></div>${
    c.last
      ? `<div class="run-compare-grid">${[
          ['Last time', c.last, c.deltaLast],
          ['Previous best', c.best, c.deltaBest],
        ]
          .map(
            ([label, r, d]) =>
              `<div class="previous"><small>${label} · ${fmt(r.date)}</small><b>${formatRunTime(runSeconds(r))}</b><span>${runPace(r)}</span><p class="run-comparison ${d < 0 ? 'run-slower' : ''}">${delta(d)}</p></div>`,
          )
          .join(
            '',
          )}</div><p class="muted run-scope">Compared over the same ${s.km} km.${c.deltaBest > 0 ? (s.completed ? ' A new best for this run.' : ' A new best—finish this run to save it.') : ''}</p>`
      : `<p class="muted">${s.km > 0 ? 'No earlier completed ' + s.km + ' km runs yet. Your next one will have a comparison.' : 'Enter a distance to compare runs over the same distance.'}</p>`
  }${c.previous.length ? `<details class="run-history"><summary>Your ${s.km} km history (${c.previous.length})</summary>${c.previous.map((r) => `<div class="row"><span class="time">${fmt(r.date)}</span><b class="grow">${formatRunTime(runSeconds(r))}</b><span class="muted">${runPace(r)}</span></div>`).join('')}</details>` : ''}<div class="run-linked-goals">${(
    state.runGoals ?? []
  )
    .filter((g) => Math.round(g.km * 100) === Math.round(s.km * 100))
    .map((g) => {
      const target =
        g.seconds === null ? `${g.km} km` : `${g.km} km in ${formatRunTime(g.seconds)}`;
      const met = seconds > 0 && (g.seconds === null || seconds <= g.seconds);
      return `<p class="previous">Your goal · ${target}<br>${met ? (s.completed ? 'Goal reached ✓' : 'On target—finish the run to save it.') : g.seconds && seconds ? formatRunTime(seconds - g.seconds) + ' away from your target time.' : 'Your next little challenge.'}</p>`;
    })
    .join('')}</div>`;
}
function runningGoalsView() {
  return `<section class="card running-goals"><div class="section-head" style="margin-top:0"><h2>A little further.</h2><button id="add-run-goal" class="text-button">＋ Goal</button></div><p class="muted">Choose a distance, or a time to aim for over that distance.</p>${(
    state.runGoals ?? []
  )
    .map((g) => {
      const r = runGoalResult(state, g);
      return `<div class="row"><div class="grow"><b>${g.km} km${g.seconds ? ' in ' + formatRunTime(g.seconds) : ''}</b><p class="muted">${r.achieved ? 'Reached · ' + fmt(r.achieved.date) + ' ✓' : r.best ? (g.seconds ? `Best ${formatRunTime(runSeconds(r.best))} · ${formatRunTime(r.remaining)} to go` : `Longest ${r.best.km} km`) : 'A fresh goal. Your completed runs will count here.'}</p></div><button class="text-button" data-edit-run-goal="${esc(g.id)}" aria-label="Edit ${g.km} km goal">Edit</button></div>`;
    })
    .join('')}</section>`;
}
function runGoalEditor(id) {
  const goal = (state.runGoals ?? []).find((g) => g.id === id);
  openEditor(
    goal ? 'Your running goal' : 'A new running goal',
    `<label for="goal-km">Distance (km)</label><input id="goal-km" name="km" type="number" inputmode="decimal" min="0.01" max="1000" step="0.01" required value="${goal?.km ?? activeSession()?.km ?? ''}"><label for="goal-time">Target time (optional, minutes:seconds)</label><input id="goal-time" name="time" inputmode="text" placeholder="14:30" value="${goal?.seconds ? formatRunTime(goal.seconds) : ''}"><p class="muted">Leave time blank to aim for completing this distance or further. Time goals compare completed runs at exactly this distance. Your existing runs count, too.</p>${goal ? '<button id="remove-run-goal" type="button" class="text-button danger">Remove goal</button>' : ''}`,
    (form) => {
      const km = Number(form.get('km')),
        seconds = form.get('time').trim() ? parseRunTime(form.get('time')) : null;
      if (!Number.isFinite(km) || km <= 0 || km > 1000) throw new Error('Enter a valid distance.');
      state.runGoals ??= [];
      if (!goal && state.runGoals.length >= 100) throw new Error('Keep up to 100 running goals.');
      const next = { id: goal?.id ?? uid(), km, seconds };
      state.runGoals = goal
        ? state.runGoals.map((g) => (g.id === goal.id ? next : g))
        : [...state.runGoals, next];
    },
  );
  if (goal)
    $('remove-run-goal').onclick = async () => {
      state.runGoals = state.runGoals.filter((g) => g.id !== goal.id);
      await persist();
      $('editor').close();
      render();
      toast('Goal removed.', async () => {
        state.runGoals.push(goal);
        await persist();
        keepScroll();
      });
    };
}
function runView(s) {
  const seconds = runSeconds(s),
    locked = s.completed && !editingRun;
  return `<button class="back" id="back-workout">← Your day</button><section class="card run-card"><p class="eyebrow">${s.extra ? 'EXTRA RUN' : 'RUN'} · ${fmt(day)}</p><h2>${esc(s.plan)}</h2>${runGuide(s.plan) ? `<div class="run-guide"><p>${esc(runGuide(s.plan).how)}</p><p class="muted">${esc(runGuide(s.plan).swap)}</p></div>` : ''}<div class="run-inputs"><label>Distance (km)<input id="run-km" type="number" inputmode="decimal" min="0.01" max="1000" step="0.01" required value="${s.km || ''}" ${locked ? 'disabled' : ''}></label><div class="run-time-field"><span id="run-time-label">Time</span><div class="run-time" role="group" aria-labelledby="run-time-label"><input id="run-minutes" type="number" inputmode="numeric" min="0" max="9999" step="1" aria-label="Minutes" placeholder="min" value="${seconds ? Math.floor(seconds / 60) : ''}" ${locked ? 'disabled' : ''}><span aria-hidden="true">:</span><input id="run-seconds" type="number" inputmode="numeric" min="0" max="59" step="1" aria-label="Seconds" placeholder="sec" value="${seconds ? String(seconds % 60).padStart(2, '0') : ''}" ${locked ? 'disabled' : ''}></div></div></div><p class="form-error" id="run-error" role="alert"></p><div id="run-summary">${runSummary(s)}</div>${
    locked
      ? `<p class="run-saved">Run saved ✓</p><button id="reopen-workout" class="secondary">Edit run</button>`
      : `<button class="primary" id="finish-run" ${runReady(s) ? '' : 'disabled'}>Save run ✓</button>${canReadScreenshots() && !s.extra ? '<button class="secondary" id="run-from-strava">From a Strava screenshot</button>' : ''}<p class="muted">${day > dateKey() ? 'Future runs can’t be saved yet.' : 'Enter the distance and time to save it.'}</p>`
  }${s.extra ? '<button class="text-button danger" id="remove-extra-run">Remove this run</button>' : ''}</section>`;
}
const runReady = (s) => s.km > 0 && runSeconds(s) > 0 && day <= dateKey();
// Cardio on a gym machine: log the minutes and save.
let editingCardio = false;
function cardioView(s) {
  const locked = s.completed && !editingCardio,
    planned = activitiesOn(state, day).find((a) => a.id === s.activityId)?.duration ?? 30,
    last = lastCardioNote(state, s.plan, day);
  return `<button class="back" id="back-workout">← Your day</button><section class="card run-card cardio-card"><p class="eyebrow">CARDIO · ${fmt(day)}</p><h2>${esc(s.plan)}</h2>${last ? `<p class="previous cardio-last">Last time · ${fmt(last.date)} · ${esc(last.note)}</p>` : ''}<div class="run-inputs"><label>Minutes<input id="cardio-minutes" type="number" inputmode="numeric" min="1" max="600" step="1" required value="${s.minutes || planned}" ${locked ? 'disabled' : ''}></label></div>${
    locked
      ? s.note
        ? `<p class="cardio-note-saved"><span>Note</span>${esc(s.note)}</p>`
        : ''
      : `<label for="cardio-note">Note <small class="muted">(optional)</small></label><textarea id="cardio-note" rows="2" maxlength="300" placeholder="Incline 8, speed 5.5. Felt easy.">${esc(s.note ?? '')}</textarea>`
  }<p class="error" id="cardio-error" role="alert"></p>${
    locked
      ? `<p class="run-saved">Cardio saved ✓</p><button id="edit-cardio" class="secondary">Edit cardio</button>`
      : `<button class="primary" id="finish-cardio" ${day > dateKey() ? 'disabled' : ''}>Save cardio ✓</button><p class="muted">${day > dateKey() ? 'Future cardio can’t be saved yet.' : 'How long were you on it?'}</p>`
  }</section>`;
}
function refreshRun() {
  const s = activeSession();
  if (!s || !$('run-summary')) return;
  $('run-summary').innerHTML = runSummary(s);
  if ($('finish-run')) $('finish-run').disabled = !runReady(s);
}
function runsSection() {
  const runs = recentRuns(state);
  return `<div class="roomy-head runs-head"><h2>Runs</h2><button class="text-button" id="log-run">＋ Log a run</button></div>${
    runs.length
      ? `<div class="list">${runs
          .slice(0, 5)
          .map(
            (r) =>
              `<button class="list-row" data-history="${esc(sessionKey(r.date, r.activityId))}"><span class="grow"><strong>${r.km} km · ${formatRunTime(runSeconds(r))}</strong><small>${fmt(r.date)} · ${runPace(r)}${r.extra ? ' · extra' : ''}</small></span><span class="chev" aria-hidden="true">›</span></button>`,
          )
          .join('')}</div>`
      : '<p class="muted">No runs logged yet.</p>'
  }${runningGoalsView()}`;
}
// Text recognition runs on the iPhone (Vision, in the ShavitDevice plugin). Browser tests can
// provide window.__shavitTestOcr instead; nothing else sets it.
const readImageText = (base64) =>
  globalThis.__shavitTestOcr
    ? globalThis.__shavitTestOcr(base64)
    : Device.recognizeText({ image: base64 }).then((r) => r.lines ?? []);
const canReadScreenshots = () => isNative || !!globalThis.__shavitTestOcr;
function bindStravaImport() {
  const pick = $('strava-file');
  if (!pick) return;
  $('strava-pick').onclick = () => pick.click();
  pick.onchange = async () => {
    const file = pick.files[0];
    pick.value = '';
    if (!file) return;
    $('editor-error').textContent = '';
    $('strava-note').textContent = 'Reading your screenshot…';
    try {
      if (file.size > 15e6) throw new Error('Choose a screenshot under 15 MB.');
      const base64 = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result).split(',')[1] ?? '');
        reader.onerror = () => reject(new Error('Couldn’t open this image.'));
        reader.readAsDataURL(file);
      });
      const run = parseStravaText(await readImageText(base64), dateKey());
      if (run.date) $('log-date').value = run.date > dateKey() ? dateKey() : run.date;
      $('log-km').value = run.km;
      $('log-time').value = formatRunTime(run.seconds);
      $('strava-note').textContent = [
        'Read from your screenshot. Check it, then save.',
        ...run.warnings,
      ].join(' ');
      selectFeel();
    } catch (error) {
      $('strava-note').textContent = '';
      $('editor-error').textContent = error.message || 'Couldn’t read this screenshot.';
    }
  };
}
function logRunEditor() {
  openEditor(
    'Log a run',
    `${canReadScreenshots() ? '<button type="button" class="secondary" id="strava-pick">From a Strava screenshot</button><input id="strava-file" type="file" accept="image/*" hidden><p class="muted" id="strava-note" role="status"></p>' : ''}<label for="log-date">Date</label><input id="log-date" name="date" type="date" required max="${dateKey()}" value="${day <= dateKey() ? day : dateKey()}"><label for="log-km">Distance (km)</label><input id="log-km" name="km" type="number" inputmode="decimal" min="0.01" max="1000" step="0.01" required placeholder="5.00"><label for="log-time">Time (minutes:seconds)</label><input id="log-time" name="time" required inputmode="text" placeholder="24:08" autocomplete="off"><p class="muted">If that day has a planned run that isn’t done yet, this fills it in. Otherwise it’s saved as an extra run: it counts for your runs and goals, not your plan or streak.</p>`,
    (form) => {
      const r = logRun(state, {
        date: form.get('date'),
        km: Number(form.get('km')),
        seconds: parseRunTime(form.get('time')),
      });
      setTimeout(() => toast(r.extra ? 'Extra run saved.' : 'Run saved. Nice one.'), 0);
    },
    'Save run',
  );
  bindStravaImport();
}
function plansView() {
  const openPlan = workoutTab === 'plans' && state.templates.find((t) => t.id === openPlanId);
  if (openPlan) return planDetailView(openPlan);
  const names = progressExerciseNames(state);
  if (!names.includes(graphExercise)) graphExercise = names[0] ?? '';
  const points = exerciseProgress(state, graphExercise, graphRange),
    last = points.at(-1),
    first = points[0];
  return `<div class="segmented workout-tabs" role="tablist" aria-label="Workouts sections">${[
    ['plans', 'Plans'],
    ['history', 'History'],
    ['progress', 'Progress'],
  ]
    .map(
      ([key, name]) =>
        `<button role="tab" data-workout-tab="${key}" aria-selected="${workoutTab === key}">${name}</button>`,
    )
    .join('')}</div>${
    workoutTab === 'plans'
      ? routinesView()
      : workoutTab === 'history'
        ? historyView()
        : !graphOpen
          ? `${progressView(streakStats(state))}${exerciseListView()}${runsSection()}`
          : `<button class="back" id="back-progress">← All exercises</button><label for="graph-exercise">Exercise</label><select id="graph-exercise">${names.map((n) => option(n, graphExercise)).join('')}</select><div class="graph-ranges" role="group" aria-label="Time range">${[
              ['week', 'Week'],
              ['month', 'Month'],
              ['all', 'All time'],
            ]
              .map(
                ([key, name]) =>
                  `<button data-graph-range="${key}" aria-pressed="${graphRange === key}">${name}</button>`,
              )
              .join(
                '',
              )}</div><div class="graph-metrics" role="group" aria-label="Progress measure"><button data-graph-metric="kg" aria-pressed="${graphMetric === 'kg'}">Weight</button><button data-graph-metric="reps" aria-pressed="${graphMetric === 'reps'}">Reps</button></div>${last ? `<p class="graph-latest">${last[graphMetric]} <small>${graphMetric === 'kg' ? 'kg' : 'reps'} · latest</small></p><p class="muted">${last[graphMetric] - first[graphMetric] >= 0 ? '+' : ''}${last[graphMetric] - first[graphMetric]} ${graphMetric === 'kg' ? 'kg' : 'reps'} since ${fmt(first.date)}</p><p class="muted">${graphMetric === 'kg' ? 'Heaviest working set per session' : 'Reps in the heaviest working set'} · warm-ups excluded</p><div id="workout-graph"><div class="workout-plot"><svg role="img" aria-label="Exercise progress"></svg><button data-chart-tap aria-label="Tap the graph or use arrow keys to inspect a session"></button></div><div class="graph-selection"><button data-point-prev aria-label="Previous session">←</button><span data-chart-detail aria-live="polite"></span><button data-point-next aria-label="Next session">→</button></div></div><p class="graph-note">Look at you showing up.</p>` : '<p class="empty">No completed working sets in this period. Log a workout or choose another range to see your progress.</p>'}`
  }`;
}
const setsLabel = (sets) =>
  sets.length
    ? sets.map((x) => (x.kg ? `${x.kg}×${x.reps}` : `${x.reps} reps`)).join(' · ')
    : 'No sets yet';
function planDetailView(t) {
  const days = planDays(state, t.name),
    sets = t.exercises.reduce((n, e) => n + e.sets.length, 0);
  return `<button class="back" id="back-plans">← All plans</button><section class="plan-hero"><p class="eyebrow">${days.length ? days.map(shortDay).join(' · ') : 'Not scheduled'}</p><h2>${esc(t.name)}</h2><p class="muted">${t.exercises.length} ${t.exercises.length === 1 ? 'exercise' : 'exercises'} · ${sets} sets · ${lastDoneLabel(lastDone(state, t.name))}</p><button class="primary" id="start-plan" ${t.exercises.length ? '' : 'disabled'}>Start now</button></section><p class="list-label">EXERCISES · ${t.exercises.length}</p>${
    t.exercises.length
      ? `<p class="hint">Tap an exercise to change its weights · drag ≡ to reorder · swipe left to remove</p><ol class="list ex-list" id="ex-list">${t.exercises
          .map((e, i) => {
            const last = lastResult(state, e.name);
            return `<li class="ex-item" data-ex-index="${i}"><button class="ex-remove" data-remove-ex="${i}" aria-label="Remove ${esc(e.name)}">Remove</button><div class="ex-row"><button class="drag" data-drag="${i}" aria-label="Reorder ${esc(e.name)}. Use the arrow keys.">≡</button><button type="button" class="grow ex-open" data-edit-ex="${i}" aria-label="Edit sets for ${esc(e.name)}"><strong>${esc(e.name)}</strong><small>${setsLabel(e.sets)}</small></button><span class="row-side"><small>${last ? 'last' : ''}</small><b>${last ? `${last.kg ? last.kg + ' kg × ' : ''}${last.reps}` : 'new'}</b></span><button class="icon howto-btn" data-howto="${esc(e.name)}" aria-label="How to do ${esc(e.name)}">?</button></div></li>`;
          })
          .join('')}</ol>`
      : '<p class="muted">No exercises yet. Add your first one.</p>'
  }<div class="quick-add"><button class="secondary" id="add-exercise">＋ Add exercise</button><button class="secondary" id="edit-plan-text">Edit as text</button></div><button class="primary" id="done-plan">Done</button><p class="muted">Changes save as you go.</p>`;
}
const shortDay = (d) => weekdays[d].slice(0, 3);
function lastDoneLabel(date) {
  if (!date) return 'not done yet';
  const days = Math.round((localDate(dateKey()) - localDate(date)) / 864e5);
  return days === 0 ? 'last: today ✓' : days === 1 ? 'last: yesterday' : `last: ${days} days ago`;
}
// One mark per day, whatever the number of workouts: ✓ when all are done, otherwise "1/2".
function dayMark(marks) {
  if (!marks.length) return { text: '·' };
  if (marks.length === 1) return { text: marks[0][0] };
  const done = marks.filter((m) => m[1] === 'done').length;
  return done === marks.length ? { text: '✓' } : { text: `${done}/${marks.length}`, count: true };
}
function weekCard() {
  const today = dateKey(),
    w = weekSummary(state, today),
    when = (date) =>
      date === today
        ? 'today'
        : date === shiftDate(today, 1)
          ? 'tomorrow'
          : `on ${weekdays[localDate(date).getDay()]}`,
    line = w.next
      ? `Next: ${esc(w.next.name)} ${when(w.next.date)}`
      : !w.total
        ? 'No workouts planned this week.'
        : w.done === w.total
          ? 'Week done. Nice work.'
          : `${w.done} of ${w.total} this week. Fresh start ${localDate(today).getDay() === 6 ? 'tomorrow' : 'on Sunday'}.`;
  return `<section class="week-card" aria-label="This week"><p class="week-card-head">THIS WEEK · ${w.done} OF ${w.total} DONE</p><div class="week-card-days">${w.days
    .map((d) => {
      const marks = d.workouts.map((x) =>
          x.done ? ['✓', 'done'] : d.date < today ? ['×', 'missed'] : ['○', 'planned'],
        ),
        label = d.workouts.length
          ? d.workouts.map((x, i) => `${x.name}, ${marks[i][1]}`).join('; ')
          : 'rest';
      return `<button class="week-card-day ${d.isToday ? 'is-today' : ''}" data-week-day="${d.date}" aria-label="${fmt(d.date)}: ${esc(label)}"><span>${weekdays[localDate(d.date).getDay()][0]}</span><b aria-hidden="true" ${dayMark(marks).count ? 'class="count"' : ''}>${dayMark(marks).text}</b></button>`;
    })
    .join('')}</div>${
    w.next
      ? `<button class="week-card-next" data-week-day="${w.next.date}">${line} <span aria-hidden="true">→</span></button>`
      : `<p class="week-card-next">${line}</p>`
  }</section>`;
}
function routinesView() {
  const plans = state.templates;
  return `${weekCard()}${
    plans.length
      ? '<label class="search-field"><span aria-hidden="true">⌕</span><span class="sr-only">Search workout plans</span><input type="search" id="plan-search" placeholder="Find a plan or exercise" autocomplete="off"></label>'
      : ''
  }<div class="roomy-head"><h2>Your plans</h2><span>${plans.length} ${plans.length === 1 ? 'plan' : 'plans'}</span></div>${
    plans.length
      ? `<div class="list plan-cards">${plans
          .map((t) => {
            const days = planDays(state, t.name),
              sets = t.exercises.reduce((n, e) => n + e.sets.length, 0);
            return `<button class="list-row" data-plan-card data-plan="${esc(t.id)}" data-search="${esc((t.name + ' ' + t.exercises.map((e) => e.name).join(' ')).toLowerCase())}" aria-label="Open ${esc(t.name)} plan"><span class="grow"><strong>${esc(t.name)}</strong><small>${t.exercises.length} ${t.exercises.length === 1 ? 'exercise' : 'exercises'} · ${sets} sets</small></span><span class="row-side"><b>${days.length ? days.map(shortDay).join(' · ') : 'Not scheduled'}</b><small>${lastDoneLabel(lastDone(state, t.name))}</small></span><span class="chev" aria-hidden="true">›</span></button>`;
          })
          .join(
            '',
          )}</div><p id="no-plans-found" class="empty" hidden>No matching plans. Try another name.</p>`
      : '<p class="empty">No plans yet. Build one, or paste a workout from Notes.</p>'
  }<div class="new-plan"><button class="dashed" id="new-plan">＋ New plan</button><small>Beginner plan, build your own, or import a note</small></div>`;
}
function historyView() {
  return `<div class="history-filters" role="group" aria-label="Filter history">${[
    ['all', 'All'],
    ['lift', 'Lifting'],
    ['run', 'Runs'],
    ['cardio', 'Cardio'],
  ]
    .map(
      ([key, label]) =>
        `<button data-history-filter="${key}" aria-pressed="${historyFilter === key}">${label}</button>`,
    )
    .join('')}</div>${(() => {
    const sessions = Object.values(state.sessions)
      .filter((s) => s.completed && (historyFilter === 'all' || s.type === historyFilter))
      .sort((a, b) => b.date.localeCompare(a.date));
    // Grouped by week (Sunday to Saturday), newest first, with a date block on each row.
    const today = dateKey(),
      weekOf = (d) => shiftDate(d, -localDate(d).getDay()),
      thisWeek = weekOf(today),
      weekName = (w) =>
        w === thisWeek
          ? 'This week'
          : w === shiftDate(thisWeek, -7)
            ? 'Last week'
            : `${fmt(w)} – ${fmt(shiftDate(w, 6))}`,
      groups = [];
    for (const x of sessions) {
      const w = weekOf(x.date);
      if (groups.at(-1)?.week !== w) groups.push({ week: w, items: [] });
      groups.at(-1).items.push(x);
    }
    const sets = sessions
        .filter((x) => x.type === 'lift')
        .reduce(
          (n, x) =>
            n +
            (x.exercises ?? []).reduce(
              (m, e) => m + e.sets.filter((t) => t.kind !== 'warmup').length,
              0,
            ),
          0,
        ),
      headline = `<div class="headline-stats"><div><strong>${sessions.length}</strong><small>${historyFilter === 'run' ? 'runs' : historyFilter === 'cardio' ? 'cardio sessions' : 'workouts'}</small></div><div><strong>${sets}</strong><small>working sets</small></div><div><strong class="accent">${streakStats(state).current}</strong><small>day streak</small></div></div>`;
    const row = (s) =>
      `<button class="list-row history-row" data-history="${esc(sessionKey(s.date, s.activityId))}"><span class="date-block" aria-hidden="true"><b>${localDate(s.date).getDate()}</b><small>${weekdays[localDate(s.date).getDay()].slice(0, 3).toUpperCase()}</small></span><span class="grow"><strong>${esc(s.plan)}</strong><small>${fmt(s.date)} · ${s.type === 'cardio' ? `${Math.round(s.minutes)} min cardio${s.note ? ` · ${esc(s.note.length > 40 ? s.note.slice(0, 39) + '…' : s.note)}` : ''}` : s.type === 'run' ? `${s.km > 0 ? `${s.km} km · ${formatRunTime(runSeconds(s))} · ${runPace(s)}` : 'Run ✓'}${s.extra ? ' · extra' : ''}` : `${s.exercises.length} exercises · ${s.exercises.reduce((n, e) => n + e.sets.filter((x) => x.kind === 'working').length, 0)} working sets`}</small></span><span class="chev" aria-hidden="true">›</span></button>`;
    return sessions.length
      ? `${headline}${groups
          .map(
            (g) =>
              `<div class="roomy-head"><h2>${weekName(g.week)}</h2><span>${g.items.length} ${g.items.length === 1 ? 'workout' : 'workouts'}</span></div><div class="list history-list">${g.items.map(row).join('')}</div>`,
          )
          .join('')}`
      : `<p class="empty">No ${historyFilter === 'all' ? 'workouts' : historyFilter === 'run' ? 'runs' : historyFilter === 'cardio' ? 'cardio sessions' : 'lifting sessions'} logged yet.</p>`;
  })()}`;
}
function sparkline(values) {
  if (values.length < 2) return '<span class="spark spark-empty" aria-hidden="true"></span>';
  const w = 72,
    h = 26,
    min = Math.min(...values),
    max = Math.max(...values),
    span = max - min || 1,
    pts = values.map(
      (v, i) =>
        `${((i / (values.length - 1)) * (w - 4) + 2).toFixed(1)},${(h - 3 - ((v - min) / span) * (h - 6)).toFixed(1)}`,
    );
  return `<svg class="spark" viewBox="0 0 ${w} ${h}" aria-hidden="true"><polyline points="${pts.join(' ')}"/><circle cx="${pts.at(-1).split(',')[0]}" cy="${pts.at(-1).split(',')[1]}" r="2.5"/></svg>`;
}
function exerciseListView() {
  const all = exerciseOverview(state),
    byName = new Map(all.map((x) => [x.name.trim().toLowerCase(), x])),
    row = (x) =>
      `<button class="list-row ex-progress" data-progress-exercise="${esc(x.name)}" aria-label="${esc(x.name)}${x.best ? `, best ${x.best.kg} kg × ${x.best.reps}` : ', no sessions yet'}. Open graph."><span class="grow"><strong>${esc(x.name)}</strong><small>${x.best ? `Best <b>${x.best.kg} × ${x.best.reps}</b>` : 'No sessions yet'}</small></span>${sparkline(x.trend)}<span class="chev" aria-hidden="true">›</span></button>`;
  // Grouped by plan and folded (the first plan open), then anything not in a plan.
  const groups = state.templates
    .map((t) => ({
      name: t.name,
      items: [...new Set(t.exercises.map((e) => e.name.trim().toLowerCase()))]
        .map((k) => byName.get(k))
        .filter(Boolean),
    }))
    .filter((g) => g.items.length);
  const inPlans = new Set(groups.flatMap((g) => g.items.map((x) => x.name)));
  const other = all.filter((x) => !inPlans.has(x.name));
  if (other.length) groups.push({ name: 'Other exercises', items: other });
  return `<div class="roomy-head"><h2>By plan</h2><span>${all.length} ${all.length === 1 ? 'exercise' : 'exercises'}</span></div>${
    groups.length
      ? groups
          .map(
            (g, i) =>
              `<details class="plan-group" ${i === 0 ? 'open' : ''}><summary><span><b>${esc(g.name)}</b><small>${g.items.length}</small></span><span class="fold" aria-hidden="true">⌄</span></summary><div class="list">${g.items.map(row).join('')}</div></details>`,
          )
          .join('')
      : '<p class="muted">No exercises yet. Build a plan to start.</p>'
  }`;
}
function recapView() {
  const r = weeklyRecap(state, recapAnchor);
  return `<section class="card weekly-recap" aria-label="Weekly recap"><div class="recap-heading"><div><p class="eyebrow">${r.partial ? 'YOUR WEEK SO FAR' : 'A WEEK TO REMEMBER'}</p><h2>Little wins, added up.</h2></div>${face}</div><div class="recap-picker"><button id="recap-prev" class="text-button" aria-label="Previous recap week">←</button><span>${fmt(r.start)} – ${fmt(r.end)} · ${localDate(r.end).getFullYear()}</span><button id="recap-next" class="text-button" aria-label="Next recap week" ${r.end >= dateKey() ? 'disabled' : ''}>→</button></div><div class="recap-days">${r.days.map((d, i) => `<div class="${d.future || d.beforeStart ? 'recap-future' : ''}"><small>${weekdays[i].slice(0, 1)}</small><span aria-label="${weekdays[i]}: ${d.future ? 'upcoming' : d.beforeStart ? 'before tracking started' : d.complete ? 'training complete' : d.rest ? 'rest day' : 'not completed'}">${d.future || d.beforeStart ? '·' : d.complete ? '✓' : d.rest ? '—' : '○'}</span></div>`).join('')}</div><p class="recap-legend">✓ Training complete · — Rest day</p><div class="recap-numbers"><div><strong>${r.lifts}</strong><span>Lifting sessions</span></div><div><strong>${r.runs}</strong><span>Runs completed</span></div><div><strong>${r.tasksDone}<small> / ${r.tasksTotal}</small></strong><span>Tasks completed</span></div></div><p class="subtle recap-scope">${r.partial ? 'Through today' : 'For this week'} · ${r.trainingDone} of ${r.trainingTotal} scheduled activities completed. Rest days stay safe.</p><p class="recap-message">“${esc(r.message)}” <span>— Shavit</span></p></section>`;
}
function progressView(stats) {
  const w = weekSummary(state, dateKey()),
    gains = biggestGains(exerciseOverview(state));
  return `<div class="headline-stats"><div><strong>${w.done}/${w.total}</strong><small>this week</small></div><div><strong class="accent">${stats.current}</strong><small>day streak</small></div><div><strong>${stats.best}</strong><small>best streak</small></div></div><details class="recap-strip" id="recap-strip" ${recapOpen ? 'open' : ''}><summary><span>This week's recap</span><span class="recap-more" aria-hidden="true">→</span></summary>${recapView()}<div class="stats">${[
    [stats.current, 'Training-day streak'],
    [stats.best, 'Best streak'],
    [stats.total, 'Workouts logged'],
    [stats.missed, 'Scheduled days missed'],
  ]
    .map(
      ([n, l]) =>
        `<section class="card"><strong>${n}</strong><small class="muted">${l}</small></section>`,
    )
    .join(
      '',
    )}</div><p class="muted">The fire counts days in a row with a workout done, from ${fmt(state.start)}. One finished workout is enough on a day with two. Rest days never break it, and today isn’t missed until the day ends.</p></details>${
    gains.length
      ? `<div class="roomy-head"><h2>Biggest gains</h2></div><div class="gains" role="list">${gains
          .map(
            (g) =>
              `<button class="gain-card" role="listitem" data-progress-gain="${esc(g.name)}" aria-label="${esc(g.name)}: ${g.from} to ${g.to} kg. Open graph."><small>+${Math.round(g.gain * 10) / 10} KG</small><b>${esc(g.name)}</b><span>${g.from} → <strong>${g.to} kg</strong></span>${sparkline(g.trend)}</button>`,
          )
          .join('')}</div>`
      : ''
  }`;
}
const ago = (iso) => {
  const days = Math.round((localDate(dateKey()) - localDate(dateKey(new Date(iso)))) / 864e5);
  return days <= 0 ? 'today' : days === 1 ? 'yesterday' : `${days} days ago`;
};
const spaceRow = (id, label, side) =>
  `<button class="list-row space-row" ${id === 'schedule' ? 'id="edit-schedule"' : `data-space="${id}"`}><span class="grow"><strong>${label}</strong></span><span class="row-side">${side}</span><span class="chev" aria-hidden="true">›</span></button>`;
function settingsView() {
  if (spaceScreen) return spaceDetailView(spaceScreen);
  const days = weekdays.filter((_, i) => state.schedule[i].length).map((d) => d.slice(0, 3));
  const reminders = [
    state.activityReminders !== false,
    !!state.reminder,
    !!state.fitReminder,
  ].filter(Boolean).length;
  return `<p class="list-label">LOOK</p><div class="theme-swatches" role="group" aria-label="Theme">${THEMES.map(
    (t) =>
      `<button class="theme-pick theme-chip" data-theme-pick="${t.id}" aria-pressed="${themeOf(state) === t.id}" aria-label="${t.name}"><span class="theme-swatch theme-swatch-${t.id}" aria-hidden="true"></span><span aria-hidden="true">${t.name.split(' ')[0]}</span></button>`,
  ).join('')}</div><div class="list space-list">${spaceRow(
    'schedule',
    'Weekly schedule',
    days.length ? days.join(' · ') : 'Not set',
  )}${
    isIPhone()
      ? spaceRow(
          'calendar',
          healthEnabled ? 'Calendar & Health' : 'Calendar',
          state.calendar?.enabled
            ? state.calendar.lastSync
              ? `Synced ${new Date(state.calendar.lastSync).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`
              : 'Connected'
            : 'Off',
        )
      : ''
  }${
    isIPhone() && brain
      ? `<div class="list-row space-row" id="brain-row"><span class="grow"><strong>Shavit’s brain</strong></span><span class="row-side">${brainLabel(brain)}</span></div>`
      : ''
  }${isNative ? spaceRow('reminders', 'Reminders', reminders ? `${reminders} on` : 'Off') : ''}<button class="list-row space-row" id="fit-toggle" role="switch" aria-checked="${!!state.showFit}"><span class="grow"><strong>Today’s fit</strong></span><span class="row-side">${state.showFit ? 'On' : 'Off'}</span><span class="switch-dot ${state.showFit ? 'on' : ''}" aria-hidden="true"></span></button><button class="list-row space-row" id="rate-toggle" role="switch" aria-checked="${state.rateAsk !== false}"><span class="grow"><strong>Ask how my day was</strong></span><span class="row-side">${state.rateAsk !== false ? '20:00' : 'Off'}</span><span class="switch-dot ${state.rateAsk !== false ? 'on' : ''}" aria-hidden="true"></span></button>${spaceRow(
    'backup',
    'Backup',
    state.lastBackup ? `Exported ${ago(state.lastBackup)}` : 'Never exported',
  )}</div><div class="list space-list">${spaceRow('help', 'Help & tour', '')}</div><p class="muted space-foot">${isNative ? 'Everything stays on this phone. No account.' : 'Calendar sync and reminders are in the iPhone app. Everything stays in this browser. No account.'}</p>`;
}
function spaceDetailView(screen) {
  const back = '<button class="back" id="back-space">← Your space</button>';
  if (screen === 'calendar') return back + connectionsView();
  if (screen === 'reminders')
    return `${back}<section class="card"><h2>Reminders</h2><button class="secondary" id="activity-reminders">${state.activityReminders === false ? 'Enable' : 'Turn off'} task & gym reminders</button><p class="muted">Tasks: 45 minutes before, or about 2 minutes after adding a last-minute task. Gym: 19:00 on lifting days if no training is completed.</p><button class="secondary" id="reminder">${state.reminder ? 'Turn off' : 'Enable'} 9:00 AM reminder</button><p class="muted">A daily nudge, scheduled on your phone. Open Shavit regularly to refresh reminders.</p><button class="secondary" id="fit-reminder">${state.fitReminder ? 'Turn off' : 'Enable'} 8:30 fit check reminder</button><p class="muted">A gentle morning nudge to snap what you’re wearing. Skip any day you like.</p></section>`;
  if (screen === 'backup')
    return `${back}<section class="card"><h2>Backup</h2><p class="muted">Shavit has no account and no cloud, so a backup file is how you keep your plans and workouts safe, for example before changing phones.${state.lastBackup ? ` Last exported ${ago(state.lastBackup)}.` : ''}</p><button class="secondary" id="export">Export backup</button><button class="secondary" id="import">Import backup / workout file</button></section>`;
  return `${back}<section class="card"><h2>Help & tour</h2><button id="tutorial" class="secondary">Show me the basics</button><details class="patch-notes"><summary>What’s new · 29 December</summary><ul><li>A new look, everywhere: Shavit’s face up top, a tab bar with names, tidier days and lists.</li><li>Talk to Shavit: tap his face. He adds, moves and clears things, and always asks Yes or No first. Undo if you change your mind.</li><li>Tap the mic to talk to him. He answers in text.</li><li>Plans: tap an exercise to change its weights and reps, set by set.</li><li>The fire counts up once a day, even after two workouts.</li><li>Today’s fit is off until you turn it on in You.</li></ul></details><details class="patch-notes"><summary>What’s new · 12 December</summary><ul><li>Month: a new tab with your whole month. Your fit sits on each day as a little photo, a tick marks a finished workout and a dot one that’s coming up.</li><li>Tap a day to see its fit big, flip to other fits, and see that day’s plans. Go to this day takes you there.</li><li>Events that run past midnight carry on into the next day.</li></ul></details><details class="patch-notes"><summary>7 December</summary><ul><li>Gym + running plans (2+2, 3+2, 3+3, 4+3) with easy runs, intervals and a long run, each with a treadmill or StairMaster swap.</li><li>Every starter plan fits the days you can train and the time you like. Hard days are kept apart, with rest in between.</li><li>Press and hold a workout on your day, then drag it to a new time or onto another day in the week strip. Let go without dragging to remove it. Each time: just that day, or every week.</li><li>This week counts two workouts on one day as one mark (like 1/2).</li></ul></details><details class="patch-notes"><summary>5 December</summary><ul><li>How to: tap How to on any exercise for steps, photos, the muscles it works and a starting-weight guide.</li><li>Gym basics, right below.</li><li>Start with a beginner plan for 2 to 5 days a week, with a suggested swap for every exercise.</li><li>Cardio on the treadmill or StairMaster.</li><li>Fit check: a photo of your outfit each day and your week in fits.</li></ul></details><details class="patch-notes"><summary>Earlier · 29 November</summary><ul><li>Log a run from a Strava screenshot: your iPhone reads it, you check and save.</li><li>Run results: distance, time and pace, extra runs and run goals.</li><li>Workouts: This week card, a plan screen with drag and swipe, and an exercise progress list.</li><li>Calendar sync is one-way: Shavit only reads your calendar.</li><li>A streak fire next to Shavit’s face.</li><li>A calmer Your space.</li></ul></details><p><a href="/privacy.html">Privacy</a> · <a href="/support.html">Help</a></p></section>${gymBasicsView()}<p class="muted space-foot">Exercise how-tos and photos come from free-exercise-db, a public-domain library that ships inside Shavit.</p>`;
}
function suggestedTime() {
  if (day !== dateKey()) return '09:00';
  const n = new Date(),
    m = Math.min(Math.ceil((n.getHours() * 60 + n.getMinutes() + 1) / 30) * 30, 23 * 60 + 30);
  return fromMinutes(m);
}
function addChooser() {
  openEditor(
    'What are you adding?',
    `<div class="add-choice"><button type="button" class="secondary" id="add-kind-task"><strong>Task</strong><small>A to-do at a time. Read 10 pages, groceries.</small></button><button type="button" class="secondary" id="add-kind-event"><strong>Event</strong><small>Something with a start and an end. Meeting friends, a class.</small></button><button type="button" class="secondary" id="add-kind-workout"><strong>Workout</strong><small>A lift or a run, like a second session today.</small></button></div>`,
    () => {},
    null,
  );
  $('add-kind-task').onclick = () => taskEditor(null, 'task');
  $('add-kind-event').onclick = () => taskEditor(null, 'event');
  $('add-kind-workout').onclick = () => addDayWorkout();
}
function calendarEventView(t) {
  const length = eventDuration(t),
    when =
      t.calendarAllDay && !t.time
        ? 'All day'
        : `${t.time} – ${fromMinutes((toMinutes(t.time) + length) % 1440)}`;
  openEditor(
    t.name,
    `<p class="calendar-origin"><span aria-hidden="true">◷</span> From your calendar</p><p><strong>${fmt(t.date)} · ${when}</strong></p><p class="muted">Shavit only reads your calendar. To change or delete this event, edit it in the Calendar app. Shavit follows on the next sync.</p>`,
    null,
    null,
  );
}
// Minutes from start to end; an end earlier than the start is on the next day. Same time: 0.
const eventLength = (start, end) => {
  const a = toMinutes(start),
    b = toMinutes(end);
  if (a === null || b === null) return 0;
  return (b - a + 24 * 60) % (24 * 60);
};
function taskEditor(id, newKind = 'task', p = null) {
  const t = state.tasks.find((t) => t.id === id);
  if (t?.calendarOrigin) return calendarEventView(t);
  const kind = t ? taskKind(t) : newKind,
    isEvent = kind === 'event',
    word = isEvent ? 'event' : 'task',
    startTime = t?.time || p?.time || suggestedTime(),
    endTime =
      !t && p?.end
        ? p.end
        : fromMinutes((toMinutes(startTime) + (t ? eventDuration(t) : 60)) % (24 * 60));
  openEditor(
    t ? `Edit ${word}` : isEvent ? 'Add an event' : 'Make room for something',
    `<label for="task-name">${isEvent ? 'Event' : 'Task'}</label><input id="task-name" name="name" required maxlength="100" value="${esc(t?.name ?? p?.name)}" placeholder="${isEvent ? 'Dinner with Eitan' : 'Read 10 pages'}"><div class="fieldgrid"><div><label for="task-time">${isEvent ? 'Starts' : 'Time'}</label><input id="task-time" name="time" type="time" required value="${esc(startTime)}"></div>${isEvent ? `<div><label for="task-end">Ends</label><input id="task-end" name="end" type="time" required value="${esc(endTime)}"></div></div><p class="muted end-note" id="task-end-note" aria-live="polite"></p><div class="fieldgrid">` : ''}<div><label for="task-date">One-time date</label><input id="task-date" name="date" type="date" value="${t?.date ?? (p?.days?.length ? day : p?.date) ?? day}"></div></div><p class="muted">For a repeating task, choose days below. Otherwise it’s just for the date above.</p><div class="days-pick">${weekdays.map((d, i) => `<label><input type="checkbox" name="days" value="${i}" ${(t && !t.date && t.days.includes(i)) || (!t && p?.days?.includes(i)) ? 'checked' : ''}>${d.slice(0, 3)}</label>`).join('')}</div><label class="repeat-workout"><input type="checkbox" name="notify" ${t?.notify === false ? '' : 'checked'}> Remind me</label><label for="task-lead">First reminder</label><select id="task-lead" name="lead">${LEAD_CHOICES.map((l) => `<option value="${l}" ${l === leadFor(t ?? { kind, lead: p?.lead }) ? 'selected' : ''}>${leadLabel(l)}</option>`).join('')}</select><p class="muted">${isEvent ? 'Then 10 minutes before, at the start, and “did you make it?” after.' : 'Then at the time, and Shavit keeps nagging until you tick it off.'}</p>${t ? '<button type="button" id="share-task" class="secondary">Share via Messages / WhatsApp ↗</button><button type="button" id="delete-task" class="text-button">Remove task</button>' : ''}`,
    (form) => {
      const days = form.getAll('days').map(Number),
        task = {
          ...t,
          id: t?.id ?? uid(),
          kind,
          ...(isEvent ? { duration: eventLength(form.get('time'), form.get('end')) } : {}),
          name: form.get('name').trim(),
          time: form.get('time'),
          days,
          date: days.length ? '' : form.get('date'),
          start: t?.start ?? day,
          done: t?.done ?? [],
          notify: form.has('notify'),
          lead: Number(form.get('lead') ?? leadFor({ kind })),
          calendarAllDay: t?.calendarAllDay && !form.get('time'),
          reminderAddedAt:
            !t ||
            t.time !== form.get('time') ||
            t.date !== (days.length ? '' : form.get('date')) ||
            (t.notify === false && form.has('notify')) ||
            leadFor(t) !== Number(form.get('lead'))
              ? Date.now()
              : (t.reminderAddedAt ?? 0),
        };
      if (!task.name || (!days.length && !task.date))
        throw new Error(`Give your ${word} a name and a date or repeat days.`);
      if (isEvent && !(task.duration > 0)) throw new Error('The event has to end after it starts.');
      state.tasks = t ? state.tasks.map((x) => (x.id === t.id ? task : x)) : [...state.tasks, task];
    },
  );
  // An end time earlier than the start: the event ends the next day. Say so as it's typed.
  if (isEvent) {
    const note = () => {
      const start = $('task-time').value,
        end = $('task-end').value,
        next =
          toMinutes(end) !== null && toMinutes(start) !== null && toMinutes(end) < toMinutes(start);
      $('task-end-note').textContent = next ? `Ends ${end} the next day.` : '';
    };
    $('task-time').addEventListener('input', note);
    $('task-end').addEventListener('input', note);
    $('task-time').addEventListener('change', note);
    $('task-end').addEventListener('change', note);
    note();
  }
  if (t)
    $('share-task').onclick = async () => {
      try {
        const form = new FormData($('editor-form')),
          name = String(form.get('name')).trim(),
          time = String(form.get('time'));
        if (!name) {
          toast('Add a task name before sharing.');
          return;
        }
        const chosenDate = form.getAll('days').length ? day : String(form.get('date'));
        if (!chosenDate) {
          toast('Choose a date before sharing.');
          return;
        }
        await Share.share({
          title: 'Do this together?',
          text: taskInvitation({ ...t, name, time }, chosenDate),
          dialogTitle: 'Invite someone',
        });
      } catch {
        toast('Sharing closed or unavailable.');
      }
    };
  if (t)
    $('delete-task').onclick = async () => {
      const removed = structuredClone(t);
      state.tasks = state.tasks.filter((x) => x.id !== t.id);
      await persist();
      $('editor').close();
      render();
      toast(isEvent ? 'Event removed.' : 'Task removed.', async () => {
        if (!state.tasks.some((x) => x.id === removed.id)) state.tasks.push(removed);
        await persist();
        keepScroll();
      });
    };
}
// Plan screen: Start now, add, reorder (drag ≡ or arrow keys), swipe left to remove.
function bindPlanDetail() {
  // Always edit the plan in the current state: a calendar refresh can swap `state` for a fresh copy.
  const plan = () => state.templates.find((x) => x.id === openPlanId);
  if (!plan() || !$('back-plans')) return;
  const save = async (focusIndex) => {
    await persist();
    render();
    if (focusIndex !== undefined) document.querySelector(`[data-drag="${focusIndex}"]`)?.focus();
  };
  $('back-plans').onclick = () => {
    openPlanId = null;
    render();
  };
  $('done-plan').onclick = async () => {
    await persist();
    openPlanId = null;
    render();
    window.scrollTo(0, 0);
    toast('Plan saved.');
  };
  $('edit-plan-text').onclick = () => planEditor(plan().id);
  $('start-plan').onclick = async () => {
    const activity = startPlanToday(state, plan(), dateKey());
    day = dateKey();
    activeId = activity.id;
    if (!activeSession()) state.sessions[activeKey()] = createSession(state, day, activity);
    view = 'today';
    sessionMode = true;
    await persist();
    render();
    window.scrollTo(0, 0);
  };
  $('add-exercise').onclick = () => {
    openEditor(
      `Add to ${plan().name}`,
      `<label for="new-ex-name">Exercise</label><input id="new-ex-name" name="name" required maxlength="80" placeholder="Start typing, like bench" autocomplete="off"><label for="new-ex-sets">Sets (kg x reps)</label><input id="new-ex-sets" name="sets" required placeholder="40x8 60x6 60x6" inputmode="text" autocomplete="off"><p class="muted" id="new-ex-hint">Done it before? Your last sets fill in.</p>`,
      async (form) => {
        const name = form.get('name').trim().replace(/\d.*$/, '').trim();
        if (!name) throw new Error('Name the exercise.');
        if (plan().exercises.some((e) => e.name.toLowerCase() === name.toLowerCase()))
          throw new Error('That exercise is already in this plan.');
        const [exercise] = parseWorkout(`${name} ${form.get('sets')}`, plan().name).exercises;
        plan().exercises.push(exercise);
      },
      'Add exercise',
    );
    // Fill the sets from the last time this exercise was logged, unless you typed your own.
    let autoFilled = '';
    const fillLast = () => {
      const sets = $('new-ex-sets');
      if (sets.value && sets.value !== autoFilled) return;
      autoFilled = lastSetsText(state, $('new-ex-name').value);
      sets.value = autoFilled;
      $('new-ex-hint').textContent = autoFilled
        ? 'From last time. Change it if you like.'
        : 'Done it before? Your last sets fill in.';
    };
    $('new-ex-name').addEventListener('input', fillLast);
    $('new-ex-name').addEventListener('change', fillLast);
    attachPicker($('new-ex-name'), { saved: () => progressExerciseNames(state), onPick: fillLast });
  };
  document.querySelectorAll('[data-edit-ex]').forEach((b) => {
    b.onclick = () => {
      const item = b.closest('.ex-item');
      // A tap that ends a swipe, or closes an open Remove, doesn't open the editor.
      if (item.dataset.swiped) return delete item.dataset.swiped;
      if (item.classList.contains('open')) {
        item.classList.remove('open');
        item.querySelector('.ex-row').style.transform = '';
        return;
      }
      setsEditor(Number(b.dataset.editEx));
    };
  });
  // Change the weights and reps of one exercise in the plan, set by set.
  const setsEditor = (i) => {
    const exercise = plan().exercises[i],
      last = lastSets(state, exercise.name);
    openEditor(
      exercise.name,
      `<p class="muted">One row per set. The first set is your warm-up. Leave kg empty for bodyweight.</p><div class="plan-set-rows" id="set-rows"></div><div class="quick-add"><button type="button" class="secondary" id="add-set">＋ Set</button>${last ? '<button type="button" class="secondary" id="use-last">Use last time</button>' : ''}</div>${last ? `<p class="muted" id="last-sets">Last time: ${setsLabel(last)}</p>` : ''}`,
      (form) => {
        exercise.sets = planSetsFrom(form.getAll('kg'), form.getAll('reps'), exercise.sets);
        toast(`${exercise.name} saved.`);
      },
      'Save',
    );
    const rows = $('set-rows');
    const draw = (sets) => {
      rows.innerHTML = sets
        .map(
          (set, n) =>
            `<div class="plan-set-row"><span class="set-n" aria-hidden="true">${n + 1}</span><label>kg<input name="kg" inputmode="decimal" autocomplete="off" value="${set.kg || ''}" placeholder="0" aria-label="Set ${n + 1} kg"></label><label>reps<input name="reps" inputmode="decimal" autocomplete="off" value="${set.reps ?? ''}" aria-label="Set ${n + 1} reps"></label><button type="button" class="icon" data-del-set="${n}" aria-label="Remove set ${n + 1}">✕</button></div>`,
        )
        .join('');
    };
    // The boxes as they are now, so adding or removing a set keeps what you typed.
    const current = () =>
      [...rows.querySelectorAll('.plan-set-row')].map((r) => ({
        kg: r.querySelector('[name=kg]').value,
        reps: r.querySelector('[name=reps]').value,
      }));
    draw(exercise.sets.length ? exercise.sets : [{ kg: '', reps: '' }]);
    $('add-set').onclick = () => {
      const sets = current();
      draw([...sets, { ...(sets.at(-1) ?? { kg: '', reps: '' }) }]);
      rows.querySelector('.plan-set-row:last-child [name=kg]').focus();
    };
    rows.onclick = (e) => {
      const del = e.target.closest('[data-del-set]');
      if (!del) return;
      const sets = current();
      sets.splice(Number(del.dataset.delSet), 1);
      draw(sets.length ? sets : [{ kg: '', reps: '' }]);
    };
    if (last) $('use-last').onclick = () => draw(last);
  };
  const remove = async (i) => {
    const [removed] = plan().exercises.splice(i, 1);
    await save();
    toast(`Removed ${removed.name}.`, async () => {
      plan().exercises.splice(i, 0, removed);
      await save();
    });
  };
  document
    .querySelectorAll('[data-remove-ex]')
    .forEach((b) => (b.onclick = () => remove(Number(b.dataset.removeEx))));
  document.querySelectorAll('[data-drag]').forEach((handle) => {
    const from = Number(handle.dataset.drag);
    handle.onkeydown = (e) => {
      const to = e.key === 'ArrowUp' ? from - 1 : e.key === 'ArrowDown' ? from + 1 : null;
      if (to === null || to < 0 || to >= plan().exercises.length) return;
      e.preventDefault();
      moveExercise(plan(), from, to);
      selectFeel();
      save(to);
    };
    handle.onpointerdown = (e) => {
      e.preventDefault();
      const items = [...document.querySelectorAll('.ex-item')],
        item = items[from],
        height = item.getBoundingClientRect().height,
        startY = e.clientY;
      let to = from;
      handle.setPointerCapture(e.pointerId);
      item.classList.add('dragging');
      handle.onpointermove = (m) => {
        const dy = m.clientY - startY,
          next = Math.max(0, Math.min(items.length - 1, from + Math.round(dy / height)));
        item.style.transform = `translateY(${dy}px)`;
        if (next !== to) selectFeel();
        to = next;
        items.forEach((other, k) => {
          if (k === from) return;
          const shift =
            from < to && k > from && k <= to
              ? -height
              : from > to && k < from && k >= to
                ? height
                : 0;
          other.style.transform = shift ? `translateY(${shift}px)` : '';
        });
      };
      handle.onpointerup = handle.onpointercancel = () => {
        handle.onpointermove = handle.onpointerup = handle.onpointercancel = null;
        if (to === from) {
          items.forEach((other) => (other.style.transform = ''));
          item.classList.remove('dragging');
          return;
        }
        moveExercise(plan(), from, to);
        save();
      };
    };
  });
  document.querySelectorAll('.ex-item').forEach((item) => {
    const row = item.querySelector('.ex-row'),
      i = Number(item.dataset.exIndex),
      OPEN = 88;
    let startX = null,
      startY = 0,
      base = 0,
      dx = 0,
      swiping = false;
    row.onpointerdown = (e) => {
      if (e.target.closest('[data-drag]')) return;
      document.querySelectorAll('.ex-item.open').forEach((other) => {
        if (other !== item) {
          other.classList.remove('open');
          other.querySelector('.ex-row').style.transform = '';
        }
      });
      startX = e.clientX;
      startY = e.clientY;
      base = item.classList.contains('open') ? -OPEN : 0;
      dx = 0;
      swiping = false;
    };
    row.onpointermove = (e) => {
      if (startX === null) return;
      const mx = e.clientX - startX,
        my = e.clientY - startY;
      if (!swiping) {
        if (Math.abs(my) > 10 && Math.abs(my) > Math.abs(mx)) return (startX = null); // scrolling
        if (Math.abs(mx) < 10) return;
        swiping = true;
        row.setPointerCapture(e.pointerId);
        row.classList.add('swiping');
      }
      dx = Math.min(0, base + mx);
      row.style.transform = `translateX(${dx}px)`;
    };
    row.onpointerup = row.onpointercancel = () => {
      if (startX === null) return;
      startX = null;
      row.classList.remove('swiping');
      if (!swiping) return;
      item.dataset.swiped = '1';
      setTimeout(() => delete item.dataset.swiped, 400);
      const width = row.getBoundingClientRect().width;
      if (dx < -width * 0.55) {
        row.style.transform = `translateX(${-width}px)`;
        tapFeel();
        setTimeout(() => remove(i), 160);
      } else if (dx < -OPEN / 2) {
        item.classList.add('open');
        row.style.transform = `translateX(${-OPEN}px)`;
      } else {
        item.classList.remove('open');
        row.style.transform = '';
      }
    };
  });
}
function planEditor(id, text = '') {
  const t = state.templates.find((t) => t.id === id),
    note =
      text ||
      (t
        ? t.exercises
            .map(
              (e) =>
                `${e.name} ${e.sets.map((s) => `${s.kg}x${s.reps}`).join(' ')}${e.note ? '\n' + e.note : ''}`,
            )
            .join('\n')
        : '');
  openEditor(
    t ? 'Edit workout plan' : 'Your workout plan',
    `<label for="plan-name">Plan name</label><input id="plan-name" name="name" required maxlength="80" value="${esc(t?.name)}" placeholder="Push"><details class="paste-plan"><summary>Paste a workout note (optional)</summary><label for="plan-note">Workout note</label><textarea id="plan-note" name="note" placeholder="Bench press 40x8 60x6 60x6">${esc(note)}</textarea><p class="muted">One exercise per line. First set is warm-up; the others are working sets. Leave this blank to build the plan exercise by exercise.</p></details><label for="plan-date">Also save as completed history (optional date)</label><input id="plan-date" type="date" name="date" max="${dateKey()}"><p class="muted">Review the names, weights and reps before saving.</p>`,
    (form) => {
      const parsed = form.get('note').trim()
        ? parseWorkout(form.get('note'), form.get('name'))
        : { id: uid(), name: form.get('name').trim(), exercises: [] };
      if (t)
        for (const e of parsed.exercises) {
          const old = t.exercises.find((x) => x.name === e.name);
          e.sets.forEach((set, index) => {
            if (old?.sets[index]) set.kind = old.sets[index].kind;
          });
        }
      if (!parsed.name) throw new Error('Name your plan.');
      if (
        state.templates.some(
          (x) => x.id !== t?.id && x.name.toLowerCase() === parsed.name.toLowerCase(),
        )
      )
        throw new Error('A plan with that name already exists. Edit it or choose another name.');
      if (t && t.name !== parsed.name) {
        for (const list of [
          ...state.schedule,
          ...Object.entries(state.dayPlans)
            .filter(([date]) => date >= dateKey())
            .map(([, items]) => items),
        ])
          for (const activity of list)
            if (activity.type === 'lift' && activity.name === t.name) activity.name = parsed.name;
        for (const session of Object.values(state.sessions))
          if (!session.completed && session.date >= dateKey() && session.plan === t.name)
            session.plan = parsed.name;
      }
      parsed.id = t?.id ?? parsed.id;
      state.templates = t
        ? state.templates.map((x) => (x.id === t.id ? parsed : x))
        : [...state.templates.filter((x) => x.name !== parsed.name), parsed];
      const date = form.get('date');
      if (date) {
        if (!parsed.exercises.length)
          throw new Error('Add exercises before saving completed history.');
        if (date > dateKey()) throw new Error('History must be today or earlier.');
        const activity = activitiesOn(state, date).find(
          (a) => a.name === parsed.name && a.type === 'lift',
        ) ?? { id: 'import-' + parsed.id, name: parsed.name, type: 'lift' };
        if (Object.values(state.sessions).some((s) => s.date === date && s.plan === parsed.name))
          throw new Error('That workout is already logged on this date.');
        state.sessions[sessionKey(date, activity.id)] = {
          date,
          activityId: activity.id,
          type: 'lift',
          plan: parsed.name,
          completed: true,
          exercises: structuredClone(parsed.exercises).map((e) => ({
            ...e,
            sets: e.sets.map((s) => ({ ...s, done: true })),
          })),
        };
      }
    },
  );
}
function moveWorkoutEditor(id) {
  const source = day,
    activity = activitiesOn(state, source).find((a) => a.id === id);
  if (!activity) return;
  openEditor(
    'Move this workout',
    `<p class="muted">${esc(activity.name)} · ${fmt(source)}. This changes only these dates, not your weekly routine. Any sets you’ve started come with you.</p><label for="move-date">Move to</label><input type="date" id="move-date" name="date" min="${dateKey()}" value="${shiftDate(source >= dateKey() ? source : dateKey(), 1)}" required><div id="move-choice"></div>`,
    (form) => {
      moveWorkout(
        state,
        source,
        form.get('date'),
        id,
        form.get('mode') || 'alongside',
        form.get('swap'),
      );
      day = form.get('date');
      sessionMode = false;
    },
    'Move workout',
  );
  const choices = () => {
    const target = $('move-date').value,
      items = target && target !== source ? activitiesOn(state, target) : [];
    $('move-choice').innerHTML = items.length
      ? `<p class="muted">That day already has ${items.map((a) => esc(a.name)).join(', ')}. What would you like to do?</p><label for="move-mode">Your choice</label><select id="move-mode" name="mode"><option value="alongside">Keep both on the new day</option><option value="swap">Swap with a workout on that day</option></select><div id="swap-target"><label for="move-swap">Swap with</label><select id="move-swap" name="swap">${items.map((a) => `<option value="${esc(a.id)}">${esc(a.name)}${state.sessions[sessionKey(target, a.id)]?.completed ? ' (completed — cannot swap)' : ''}</option>`).join('')}</select></div>`
      : '<p class="muted">A clear day. Your workout will move there once.</p>';
    if ($('move-mode')) {
      const update = () => ($('swap-target').hidden = $('move-mode').value !== 'swap');
      $('move-mode').onchange = update;
      update();
    }
  };
  $('move-date').onchange = choices;
  choices();
}
function addDayWorkout() {
  const plans = state.templates.map((t) => t.name),
    dayName = weekdays[localDate(day).getDay()];
  openEditor(
    'Add a workout',
    `<p class="muted">${dayName} · ${fmt(day)}</p><label for="new-workout-type">Activity</label><select id="new-workout-type" name="type"><option value="lift">Lift</option><option value="run">Run</option><option value="cardio">Cardio</option></select><div id="cardio-field" hidden><label for="new-workout-machine">Machine</label><select id="new-workout-machine" name="machine">${CARDIO_MACHINES.map((m) => `<option>${m}</option>`).join('')}</select></div><div id="new-workout-name-field">${
      plans.length
        ? `<label for="new-workout-plan">Plan</label><select id="new-workout-plan" name="plan">${plans.map((n) => `<option>${esc(n)}</option>`).join('')}<option value="">＋ New plan…</option></select>`
        : ''
    }<div id="new-plan-field" ${plans.length ? 'hidden' : ''}><label for="new-workout-name">New plan name</label><input id="new-workout-name" name="name" maxlength="80" placeholder="Upper, Lower, Full body…" ${plans.length ? '' : 'required'}></div></div><div class="fieldgrid"><div><label for="new-workout-time">Start time</label><input id="new-workout-time" name="time" type="time" required value="${defaultTime('lift')}"></div><div><label for="new-workout-duration">Minutes</label><input id="new-workout-duration" name="duration" type="number" min="5" max="600" required value="60"></div></div><label class="repeat-workout"><input type="checkbox" name="repeat"> Repeat every ${dayName}</label>${
      canReadScreenshots()
        ? '<p class="muted" id="ran-already" hidden>Already ran? <button type="button" class="text-button" id="workout-from-strava">Log it from a Strava screenshot</button></p>'
        : ''
    }`,
    (form) => {
      const type = form.get('type'),
        name =
          type === 'run'
            ? 'Run'
            : type === 'cardio'
              ? form.get('machine')
              : (form.get('plan') || form.get('name') || '').trim();
      if (!name) throw new Error('Pick a plan or name a new one.');
      const activity = {
        id: uid(),
        name,
        type,
        time: form.get('time'),
        duration: Number(form.get('duration')),
      };
      addWorkoutToDay(state, day, activity, form.has('repeat'));
      setTimeout(() => toast(`${name} added to ${fmt(day)}.`), 0);
    },
    'Add workout',
  );
  const sync = (typeChanged) => {
    const type = $('new-workout-type').value,
      run = type === 'run',
      cardio = type === 'cardio',
      fresh = !$('new-workout-plan') || $('new-workout-plan').value === '';
    $('new-workout-name-field').hidden = run || cardio;
    $('cardio-field').hidden = !cardio;
    $('new-plan-field').hidden = run || cardio || !fresh;
    $('new-workout-name').required = !run && !cardio && fresh;
    if ($('ran-already')) $('ran-already').hidden = !run;
    if (typeChanged === true) {
      $('new-workout-time').value = defaultTime(run ? 'run' : 'lift');
      $('new-workout-duration').value = run ? 45 : cardio ? 30 : 60;
    }
  };
  $('new-workout-type').onchange = () => sync(true);
  if ($('new-workout-plan')) $('new-workout-plan').onchange = () => sync(false);
  if ($('workout-from-strava')) $('workout-from-strava').onclick = () => logRunEditor();
}
// Change the order of today's exercises: drag ≡ or use ↑ ↓. Applied on Done.
function reorderEditor() {
  captureSetInputs();
  const session = activeSession(),
    order = session.exercises.map((_, i) => i);
  const list = () =>
    order
      .map((i, pos) => {
        const e = session.exercises[i];
        return `<li class="reorder-item" data-pos="${pos}"><button type="button" class="drag" data-reorder-drag="${pos}" aria-hidden="true" tabindex="-1">≡</button><span class="grow">${esc(e.name)}<small>${e.sets.filter((x) => x.done).length}/${e.sets.length} sets</small></span><button type="button" class="icon" data-up="${pos}" aria-label="Move ${esc(e.name)} up" ${pos === 0 ? 'disabled' : ''}>↑</button><button type="button" class="icon" data-down="${pos}" aria-label="Move ${esc(e.name)} down" ${pos === order.length - 1 ? 'disabled' : ''}>↓</button></li>`;
      })
      .join('');
  openEditor(
    'Change the order',
    `<p class="muted">Drag ≡ or use the arrows. This changes today’s workout; when you finish, Shavit asks if your plan should keep it.</p><ol class="reorder-list" id="reorder-list">${list()}</ol>`,
    () => {
      session.exercises = order.map((i) => session.exercises[i]);
      setTimeout(() => window.scrollTo(0, 0), 0);
    },
    'Done',
  );
  const move = (from, to) => {
    if (to < 0 || to >= order.length || from === to) return;
    const [x] = order.splice(from, 1);
    order.splice(to, 0, x);
    selectFeel();
    draw();
  };
  function draw() {
    $('reorder-list').innerHTML = list();
    document
      .querySelectorAll('[data-up]')
      .forEach((b) => (b.onclick = () => move(+b.dataset.up, +b.dataset.up - 1)));
    document
      .querySelectorAll('[data-down]')
      .forEach((b) => (b.onclick = () => move(+b.dataset.down, +b.dataset.down + 1)));
    document.querySelectorAll('[data-reorder-drag]').forEach((handle) => {
      handle.onpointerdown = (e) => {
        e.preventDefault();
        const from = +handle.dataset.reorderDrag,
          items = [...document.querySelectorAll('.reorder-item')],
          item = items[from],
          height = item.getBoundingClientRect().height,
          startY = e.clientY;
        let to = from;
        handle.setPointerCapture(e.pointerId);
        item.classList.add('dragging');
        handle.onpointermove = (m) => {
          const dy = m.clientY - startY;
          to = Math.max(0, Math.min(items.length - 1, from + Math.round(dy / height)));
          item.style.transform = `translateY(${dy}px)`;
        };
        handle.onpointerup = handle.onpointercancel = () => {
          handle.onpointermove = handle.onpointerup = handle.onpointercancel = null;
          item.classList.remove('dragging');
          item.style.transform = '';
          move(from, to);
        };
      };
    });
  }
  draw();
}
function syncNewPlan(session) {
  if (!session.syncPlan) return;
  const plan = state.templates.find((t) => t.name === session.plan);
  if (plan)
    plan.exercises = structuredClone(session.exercises).map((e) => {
      const source = e.routineOriginal ?? e;
      return { ...source, sets: source.sets.map((set) => ({ ...set, done: false })) };
    });
}
function swapEditor(index) {
  captureSetInputs();
  const session = activeSession(),
    exercise = session.exercises[index];
  const names = [
    ...new Set([
      ...state.templates.flatMap((t) => t.exercises.map((e) => e.name)),
      ...Object.values(state.sessions).flatMap((s) => (s.exercises ?? []).map((e) => e.name)),
    ]),
  ]
    .filter(
      (n) =>
        ![exercise.name, exercise.alt ?? '']
          .map((x) => x.trim().toLowerCase())
          .includes(n.trim().toLowerCase()),
    )
    .sort((a, b) => a.localeCompare(b));
  openEditor(
    'Swap exercise',
    `<p class="muted">Instead of ${esc(exercise.name)} · ${fmt(day)}</p>${exercise.alt ? `<p class="list-label swap-suggested-label">SUGGESTED SWAP</p><button type="button" class="swap-suggested" data-swap-choice="${esc(exercise.alt)}" aria-pressed="false"><b>${esc(exercise.alt)}</b><small>Works the same muscles</small></button>` : ''}<label for="swap-name">${exercise.alt ? 'Or pick another exercise' : 'Swap to'}</label><input id="swap-name" name="name" required maxlength="150" placeholder="Start typing, like press" autocomplete="off"><p class="muted">Previous results fill in automatically. New exercises start fresh.</p>${exercise.sets.some((s) => s.done) ? '<p class="muted">This replaces the sets already checked for this exercise.</p>' : ''}<label class="repeat-workout"><input type="checkbox" name="permanent"> Also replace it in my saved routine</label><p class="muted">Leave unchecked for this day only. Other workouts and past results stay as they are.</p>`,
    (form) => {
      swapExercise(state, session, index, form.get('name'), form.has('permanent'));
      syncNewPlan(session);
    },
    'Swap exercise',
  );
  attachPicker($('swap-name'), { saved: () => names });
  document.querySelectorAll('[data-swap-choice]').forEach(
    (b) =>
      (b.onclick = () => {
        $('swap-name').value = b.dataset.swapChoice;
        document
          .querySelectorAll('[data-swap-choice]')
          .forEach((c) => c.setAttribute('aria-pressed', String(c === b)));
      }),
  );
}
async function removeCurrentExercise(index) {
  captureSetInputs();
  const session = activeSession();
  if (!session || session.completed || !session.exercises[index]) return;
  const removed = structuredClone(session.exercises[index]);
  session.exercises.splice(index, 1);
  session.syncPlan = false;
  await persist();
  if ($('editor').open) $('editor').close();
  keepScroll();
  toast(removed.name + ' removed from this workout.', async () => {
    if (!session.exercises.some((e) => e.id === removed.id))
      session.exercises.splice(Math.min(index, session.exercises.length), 0, removed);
    await persist();
    keepScroll();
  });
}
function exerciseEditor(index, templateId = null) {
  const s = templateId ? state.templates.find((t) => t.id === templateId) : activeSession(),
    e = s.exercises[index];
  openEditor(
    e ? 'Edit exercise' : 'Add exercise',
    `<label for="exercise-name">Exercise name</label><input id="exercise-name" name="name" required maxlength="150" value="${esc(e?.name)}" placeholder="Start typing, like curl" autocomplete="off"><div class="fieldgrid"><div><label for="set-count">Total sets</label><input id="set-count" name="count" type="number" min="1" max="30" value="${e?.sets.length ?? 3}" required></div><div><label for="warm-count">Warm-up sets</label><input id="warm-count" name="warm" type="number" min="0" max="30" value="${e?.sets.filter((s) => s.kind === 'warmup').length ?? 1}" required></div></div><p id="working-count" class="muted"></p><label class="repeat-workout"><input type="checkbox" name="oneArm" id="exercise-one-arm" ${e?.oneArm ? 'checked' : ''}> One arm at a time (log left and right reps)</label><label for="exercise-note">Note (optional)</label><input id="exercise-note" name="note" maxlength="300" value="${esc(e?.note)}">${e ? `<button type="button" id="remove-exercise" class="text-button danger">${templateId ? 'Remove exercise from routine' : 'Remove from this workout'}</button>` : ''}`,
    (form) => {
      const count = Number(form.get('count')),
        warm = Number(form.get('warm'));
      if (warm > count) throw new Error('Warm-up sets cannot exceed total sets.');
      const next = {
        id: e?.id ?? uid(),
        name: form.get('name').trim(),
        note: form.get('note'),
        ...(form.has('oneArm') ? { oneArm: true } : {}),
        sets: Array.from({ length: count }, (_, j) => ({
          ...e?.sets[j],
          kind: j < warm ? 'warmup' : 'working',
          kg: e?.sets[j]?.kg ?? 0,
          reps: e?.sets[j]?.reps ?? 0,
          done: e?.sets[j]?.done ?? false,
        })),
      };
      if (!next.name) throw new Error('Name the exercise.');
      if (e) s.exercises[index] = next;
      else s.exercises.push(next);
      syncNewPlan(s);
    },
  );
  attachPicker($('exercise-name'), { saved: () => progressExerciseNames(state) });
  const countText = () =>
    ($('working-count').textContent =
      `${Math.max(0, Number($('set-count').value) - Number($('warm-count').value))} working sets`);
  $('set-count').oninput = countText;
  $('warm-count').oninput = countText;
  countText();
  if (e)
    $('remove-exercise').onclick = async () => {
      if (!templateId) return removeCurrentExercise(index);
      const removed = structuredClone(e);
      s.exercises.splice(index, 1);
      syncNewPlan(s);
      await persist();
      $('editor').close();
      keepScroll();
      toast('Exercise removed.', async () => {
        if (!s.exercises.some((x) => x.id === removed.id)) s.exercises.splice(index, 0, removed);
        syncNewPlan(s);
        await persist();
        keepScroll();
      });
    };
}
function captureSetInputs() {
  let invalid = null;
  if (activeSession()?.type !== 'lift') return null;
  document.querySelectorAll('[data-set]').forEach((input) => {
    if (!input.checkValidity() || input.value === '') {
      invalid ??= input;
      return;
    }
    const [i, j, key] = input.dataset.set.split(',');
    activeSession().exercises[i].sets[j][key] = Number(input.value);
  });
  document.querySelectorAll('[data-side]').forEach((input) => {
    if (!input.checkValidity() || input.value === '') {
      invalid ??= input;
      return;
    }
    const [i, j, side] = input.dataset.side.split(',');
    setSideReps(activeSession().exercises[i].sets[j], side, Number(input.value));
  });
  return invalid;
}
function scheduleDeviceRefresh() {
  if (!isIPhone() || !state?.onboarded) return;
  clearTimeout(deviceTimer);
  deviceTimer = setTimeout(() => refreshDeviceConnections(), 900);
}
async function refreshDeviceConnections(force = false) {
  if (!force && !deviceDirty && Date.now() - deviceLastRefresh < 30000) return;
  if (deviceBusy || !isIPhone() || !state || sessionMode || $('editor').open) return;
  deviceBusy = true;
  deviceDirty = false;
  deviceLastRefresh = Date.now();
  try {
    if (state.calendar?.enabled) {
      const original = state,
        baseline = JSON.stringify(state),
        copy = structuredClone(state);
      await reconcileCalendar(copy);
      if (
        state === original &&
        JSON.stringify(state) === baseline &&
        !sessionMode &&
        !$('editor').open
      ) {
        state = copy;
        await saveState(state);
        syncActivityReminders(state).catch(() => {});
        deviceError = '';
        if (!sessionMode && !$('editor').open) keepScroll();
      }
    }
    if (healthEnabled && state.healthConnected) {
      const result = await Device.readSteps();
      stepCount = Number.isFinite(result.steps) ? result.steps : null;
      stepUpdated = result.updated ?? '';
      if (view === 'today' && !sessionMode && !$('editor').open) keepScroll();
    }
  } catch (e) {
    deviceError = e.message || 'Could not refresh your phone connection.';
    if (force) toast(deviceError);
  } finally {
    deviceBusy = false;
  }
}
async function connectMainCalendar() {
  if (!isIPhone()) {
    toast('Calendar sync works in the iPhone app.');
    return;
  }
  try {
    const result = await Device.connectCalendar();
    state.calendar = {
      enabled: true,
      id: result.id,
      name: result.name,
      links: {},
      pending: [],
      ignored: [],
      ignoredLocal: [],
    };
    deviceError = '';
    await persist();
    render();
    await refreshDeviceConnections(true);
  } catch (e) {
    toast(e.message);
  }
}
function workoutTimeEditor(id) {
  const activity = activitiesOn(state, day).find((a) => a.id === id),
    timing = state.workoutTimes?.[activity.calendarUid];
  openEditor(
    'Workout calendar time',
    `<p class="muted">${esc(activity.name)} · ${fmt(day)}. This time applies to this date only.</p><label for="calendar-time">Start time</label><input id="calendar-time" name="time" type="time" required value="${timing?.time ?? '17:00'}"><label for="calendar-duration">Duration (minutes)</label><input id="calendar-duration" name="duration" type="number" min="1" max="1440" required value="${timing?.duration ?? 60}">`,
    (form) => {
      const items = structuredClone(activitiesOn(state, day)),
        a = items.find((a) => a.id === id);
      a.calendarUid ??= uid();
      state.dayPlans[day] = items;
      state.workoutTimes ??= {};
      state.workoutTimes[a.calendarUid] = {
        time: form.get('time'),
        duration: Number(form.get('duration')),
      };
    },
  );
}
async function connectHealth() {
  if (!isIPhone()) {
    toast('Apple Health works in the iPhone app.');
    return;
  }
  try {
    const status = await Device.healthStatus();
    healthEnabled = status.enabled;
    if (!healthEnabled) {
      toast(
        'Apple Health is ready in the code. HealthKit signing needs the Apple Developer Program before this test app can connect.',
      );
      return;
    }
    await Device.connectHealth();
    state.healthConnected = true;
    await persist();
    await refreshDeviceConnections(true);
    render();
  } catch (e) {
    toast(e.message);
  }
}
// ---- Talk to Shavit (tap his face) ----
// The log lives in memory only: it is gone when the app closes, and it never leaves the phone.
let chatLog = [],
  chatBusy = false;
const brainReady = () => !!globalThis.__shavitTestBrain || brain?.status === 'ready';
// Voice mode (iPhone): ShavitDevice speaks his replies and listens on the phone. Browser tests
// can provide window.__shavitTestVoice with the same methods instead.
const voiceApi = () => globalThis.__shavitTestVoice ?? (isIPhone() ? Device : null);
let listening = false;
function setListening(on) {
  listening = on;
  $('chat-mic')?.setAttribute('aria-pressed', String(on));
  if (!$('chat-listen')) return;
  // While he listens, the chat makes way for his face and what he hears.
  $('chat-listen').hidden = !on;
  $('chat-log').hidden = on;
  $('chat-form').hidden = on;
  if (on) $('chat-heard').textContent = '';
}
async function listen() {
  const v = voiceApi();
  if (!v || listening) return;
  try {
    setListening(true);
    await v.listenStart();
  } catch (e) {
    setListening(false);
    toast(
      String(e?.message ?? e).includes('NotAllowed')
        ? 'Allow the microphone and speech recognition for Shavit in Settings.'
        : 'Voice isn’t available on this phone right now.',
    );
  }
}
// Shavit never changes anything on his own: he asks one Yes/No question with the list of changes.
function chatAskView(m, i) {
  const ask = m.ask;
  return `<ul class="chat-list">${ask.lines.map((l) => `<li><strong>${esc(l.name)}</strong><span>${esc(l.when)}</span></li>`).join('')}</ul>${
    ask.state === 'open'
      ? `<div class="chat-yesno"><button type="button" class="primary" data-chat-yes="${i}">Yes</button><button type="button" class="secondary" data-chat-no="${i}">No</button></div>`
      : ''
  }`;
}
function drawChat() {
  const log = $('chat-log');
  if (!log) return;
  log.innerHTML =
    chatLog
      .map(
        (m, i) =>
          `<div class="chat-msg ${m.from}">${m.text ? `<p>${esc(m.text)}</p>` : ''}${m.by ? `<span class="says-by">${esc(m.by)}</span>` : ''}${m.ask ? chatAskView(m, i) : ''}${m.undo ? `<button type="button" class="chat-undo" data-chat-undo="${i}">Undo</button>` : ''}</div>`,
      )
      .join('') +
    (chatBusy
      ? '<div class="chat-msg shavit typing" aria-label="Shavit is thinking"><p><span></span><span></span><span></span></p></div>'
      : '');
  log
    .querySelectorAll('[data-chat-yes]')
    .forEach((b) => (b.onclick = () => answerAsk(Number(b.dataset.chatYes), true)));
  log
    .querySelectorAll('[data-chat-no]')
    .forEach((b) => (b.onclick = () => answerAsk(Number(b.dataset.chatNo), false)));
  log.querySelectorAll('[data-chat-undo]').forEach(
    (b) =>
      (b.onclick = async () => {
        const m = chatLog[Number(b.dataset.chatUndo)];
        Object.assign(state, m.undo);
        m.undo = null;
        chatLog.push({ from: 'shavit', text: 'Undone. Everything is back.' });
        await persist();
        render();
        drawChat();
      }),
  );
  log.scrollTop = log.scrollHeight;
}
async function answerAsk(i, yes) {
  const ask = chatLog[i]?.ask;
  if (!ask || ask.state !== 'open') return;
  ask.state = yes ? 'yes' : 'no';
  if (!yes) {
    chatLog.push({ from: 'shavit', text: 'Okay, I left everything as it is.' });
    drawChat();
    return;
  }
  const before = {
    tasks: structuredClone(state.tasks),
    schedule: structuredClone(state.schedule),
    dayPlans: structuredClone(state.dayPlans),
    sessions: structuredClone(state.sessions),
  };
  for (const act of ask.actions) {
    if (act.type === 'add') addTold(act.p);
    else if (act.type === 'move') applyMove(state, act.item, act.dest, false, dateKey());
    else if (act.type === 'remove') applyRemove(state, act.items);
  }
  await persist();
  render();
  chatLog.push({ from: 'shavit', text: ask.done, undo: before });
  drawChat();
}
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
// Turn what was said into actions: removals first (read straight from the sentence), then the
// model's commands (or the sentence itself without the model). Returns { actions, missed }.
function chatActions(text, commands) {
  const today = dateKey(),
    actions = [],
    missed = [];
  const own = parseRemove(state, text, today);
  if (own) {
    if (own.items.length) actions.push({ type: 'remove', items: own.items, what: own.what });
    else missed.push(`You don’t have any ${own.what}s coming up then.`);
    return { actions, missed };
  }
  // "make sure my workout tomorrow is at 2": a new time for something already there.
  const retime = findRetime(state, text, today, day);
  if (retime) return { actions: [{ type: 'move', ...retime }], missed };
  const saidDay = saysADay(text, today);
  for (const c of commands) {
    // The model's own ideas (moving Legs, a Run already in the plan) are not what was asked:
    // keep only commands about something the person's message names.
    const fromModel = c !== text;
    const r = parseRemove(state, c, today);
    if (r) {
      if (fromModel && !/\b(remove|delete|cancel|clear|drop|skip|get rid|take off)\b/i.test(text))
        continue;
      if (r.items.length) actions.push({ type: 'remove', items: r.items, what: r.what });
      continue;
    }
    const [card] = cardsFrom([c], today, day);
    if (!card || card.type === 'unclear') continue;
    if (fromModel && !mentions(text, card.type === 'add' ? card.p.name : card.m.query)) continue;
    if (card.type === 'add') {
      // No day in the message: the day on screen (today, unless you moved), never the model's guess.
      if (fromModel && !saidDay && card.p.date && !card.p.days?.length) {
        card.p.date = day;
        delete card.p.weekday;
      }
      if (alreadyThere(card.p)) {
        missed.push(`${card.p.name} is already on ${whenLabel(card.p.date, card.p.time)}.`);
        continue;
      }
      // Never a second "Legs" next to the real one: a known name with a new time is a move.
      const again = findRetime(state, c, today, day, { loose: false });
      actions.push(again ? { type: 'move', ...again } : { type: 'add', p: card.p });
    } else if (card.type === 'move') {
      const found = findMatches(state, card.m, today);
      if (!found.length) missed.push(`I couldn’t find “${card.m.query}” coming up.`);
      else
        actions.push({
          type: 'move',
          item: found[0],
          dest: destination(found[0], card.m.to, today),
        });
    }
  }
  return { actions, missed };
}
// Does the message itself say a day or date ("tomorrow", "Friday", "the 31st", "every Monday")?
function saysADay(text, today) {
  const p = parseTell(text, today, '0000-00-00');
  return (!!p.date && p.date !== '0000-00-00') || !!p.days?.length;
}
// The same name already on that day (a model echo of the plan), so never a second one.
function alreadyThere(p) {
  if (!p.date || p.days?.length) return false;
  const name = p.name.trim().toLowerCase();
  return [...tasksOn(state, p.date), ...activitiesOn(state, p.date)].some(
    (x) => x.name.trim().toLowerCase() === name,
  );
}
// "I meant the 31st" / "actually at 14:00" changes Shavit's open question instead of starting over.
function correctAsk(i, text) {
  if (
    !/^\s*(i meant|i mean|actually|sorry|no[,.]?\s+(i meant|i mean|on|at|the|it['’]?s|make it)|not\b.+\b(but|on|at)\b|make it|change it to)/i.test(
      text,
    )
  )
    return false;
  const fix = parseTell(text, dateKey(), '0000-00-00');
  const date = fix.date && fix.date !== '0000-00-00' ? fix.date : '',
    time = fix.time || '';
  if (!date && !time) return false;
  const old = chatLog[i].ask;
  if (!old.actions.every((a) => a.type === 'add' || a.type === 'move')) return false;
  const actions = old.actions.map((a) => {
    if (a.type === 'add') {
      const p = { ...a.p, ...(date ? { date, days: [] } : {}), ...(time ? { time } : {}) };
      delete p.weekday;
      return { ...a, p };
    }
    return { ...a, dest: { ...a.dest, ...(date ? { date } : {}), ...(time ? { time } : {}) } };
  });
  old.state = 'replaced';
  const { question, ask } = askFor(actions);
  chatLog.push({ from: 'shavit', text: `Got it, changed. ${question}`, ask });
  drawChat();
  return true;
}
function askFor(actions) {
  const lines = [];
  for (const a of actions) {
    if (a.type === 'add') lines.push({ name: a.p.name, when: describeTell(a.p) });
    else if (a.type === 'move')
      lines.push({
        name: a.item.name,
        when: `${whenLabel(a.item.date, a.item.time)} → ${whenLabel(a.dest.date, a.dest.time)}`,
      });
    else for (const it of a.items) lines.push({ name: it.name, when: whenLabel(it.date, it.time) });
  }
  const only = actions.every((a) => a.type === actions[0].type) ? actions[0] : null,
    n = lines.length;
  const question = !only
      ? `Make these ${n} changes?`
      : only.type === 'add'
        ? n === 1
          ? 'Add this?'
          : `Add these ${n}?`
        : only.type === 'move'
          ? 'Move it?'
          : `Remove ${n === 1 ? 'this' : `these ${plural(n, only.what)}`}?`,
    done = !only
      ? 'Done. All changed.'
      : only.type === 'add'
        ? n === 1
          ? `Done. ${lines[0].name} is in.`
          : `Done. Added ${n}.`
        : only.type === 'move'
          ? `Done. ${lines[0].name} moved.`
          : `Done. Removed ${plural(n, only.what)}.`;
  return { question, ask: { lines, actions, done, state: 'open' } };
}
function openChat() {
  const dialog = $('chat');
  if (!chatLog.length)
    chatLog.push({
      from: 'shavit',
      text: brainReady()
        ? 'Hey. Tell me what’s coming up, what to clear, or ask me about your week.'
        : 'Hey. Tell me what’s coming up, like “dentist Tuesday at 15:30”.',
    });
  if (!state.says?.tapped) {
    state.says = { ...state.says, tapped: true };
    document.querySelector('.says-hint')?.remove();
    saveState(state).catch(() => {});
  }
  drawChat();
  if (!dialog.open) dialog.showModal();
  $('chat-input').focus();
}
async function chatSend(text) {
  text = text.trim();
  if (!text || chatBusy) return;
  chatLog.push({ from: 'me', text });
  // Saying yes or no answers Shavit's open question.
  const open = chatLog.findLastIndex((m) => m.ask?.state === 'open');
  if (open >= 0 && /^(yes|yeah|yep|yup|sure|do it|go ahead|ok|okay|please do)\b/i.test(text))
    return answerAsk(open, true);
  if (open >= 0 && correctAsk(open, text)) return;
  if (open >= 0 && /^(no|nope|nah|cancel|don['’]?t|never ?mind|leave it)\b/i.test(text))
    return answerAsk(open, false);
  if (wantsALine(text)) {
    const [line, says] = nextLine(state.says);
    state.says = { ...says, tapped: true };
    chatLog.push({ from: 'shavit', text: line.text, by: line.by });
    drawChat();
    await persist();
    return;
  }
  let turn;
  // A remove request is read straight from the sentence; no need to wait for the model.
  if (parseRemove(state, text, dateKey()) || findRetime(state, text, dateKey(), day))
    turn = { reply: '', commands: [] };
  else if (brainReady()) {
    chatBusy = true;
    drawChat();
    const ask = { message: text, context: scheduleContext(state, dateKey(), 7, nowHM()) };
    try {
      turn = cleanTurn(
        await (globalThis.__shavitTestBrain ? globalThis.__shavitTestBrain(ask) : Device.ask(ask)),
      );
    } catch {
      turn = fallbackTurn(text);
    }
    chatBusy = false;
  } else turn = fallbackTurn(text);
  if (!turn.fallback && isQuestion(text)) turn.commands = []; // a question gets an answer
  let { actions, missed } = chatActions(text, turn.commands);
  // Safety net: the model sometimes treats "I have a birthday Tuesday at 8" as small talk. If the
  // message itself reads as a plan with a name and a time, offer it anyway.
  if (!actions.length && !missed.length && !turn.fallback && !isQuestion(text))
    ({ actions } = chatActions(text, [text]));
  if (actions.length) {
    const { question, ask } = askFor(actions);
    // Keep his friendly words ("Happy early birthday!"), never a claim that it's already done.
    const claims =
      /\b(i['’]?ll|i will|i['’]?ve|i have|done|added|removed|moved|cancel+ed|take care|taken care|on it|updated|scheduled|booked|saved|changed|set|is in|are in|all set)\b/i;
    const lead = turn.reply && !claims.test(turn.reply) ? turn.reply : '';
    const text2 = [lead, ...missed, question].filter(Boolean).join(' ');
    chatLog.push({ from: 'shavit', text: text2, ask });
    drawChat();
    return;
  }
  let reply = missed.join(' ') || turn.reply;
  if (!reply)
    reply = turn.fallback
      ? 'I didn’t catch that. Try “dentist Tuesday at 15:30” or “remove my runs next week”.'
      : 'I didn’t get that one. Say it another way?';
  chatLog.push({ from: 'shavit', text: reply });
  drawChat();
}
const nowHM = () => new Date().toTimeString().slice(0, 5);
function bindChat() {
  if (!$('chat') || $('chat').dataset.bound) return;
  $('chat').dataset.bound = '1';
  $('close-chat').onclick = () => $('chat').close();
  $('chat').addEventListener('close', () => {
    const v = voiceApi();
    if (listening) v?.listenStop?.().catch(() => {});
    setListening(false);
  });
  const v = voiceApi();
  if (v) {
    $('chat-mic').hidden = false;
    const stopAndSend = async () => {
      const r = await v.listenStop().catch(() => ({ text: '' }));
      setListening(false);
      chatSend(r?.text || $('chat-heard').textContent || '');
    };
    $('chat-mic').onclick = () => (listening ? stopAndSend() : listen());
    $('chat-stop').onclick = stopAndSend;
    v.addListener?.('speechPartial', (e) => {
      if (listening) $('chat-heard').textContent = e.text ?? '';
    });
    v.addListener?.('speechFinal', (e) => {
      if (!listening) return;
      setListening(false);
      chatSend(e.text ?? '');
    });
  }
  $('chat-form').onsubmit = (e) => {
    e.preventDefault();
    const text = $('chat-input').value;
    $('chat-input').value = '';
    chatSend(text);
  };
}
function bind() {
  bindChat();
  if ($('face-says')) $('face-says').onclick = openChat;
  if ($('tell-form'))
    $('tell-form').onsubmit = (e) => {
      e.preventDefault();
      const text = $('tell-input').value;
      $('tell-input').blur();
      tellShavit(text);
    };
  if ($('tutorial')) $('tutorial').onclick = startTutorial;
  if ($('connect-calendar')) $('connect-calendar').onclick = connectMainCalendar;
  if ($('sync-calendar')) $('sync-calendar').onclick = () => refreshDeviceConnections(true);
  if ($('disconnect-calendar'))
    $('disconnect-calendar').onclick = async () => {
      state.calendar.enabled = false;
      await persist();
      render();
      toast('Disconnected. Calendar events and Shavit records were kept.');
    };
  document
    .querySelectorAll('[data-workout-time]')
    .forEach((b) => (b.onclick = () => workoutTimeEditor(b.dataset.workoutTime)));
  if ($('connect-health')) $('connect-health').onclick = connectHealth;
  if ($('step-goal'))
    $('step-goal').onclick = () =>
      openEditor(
        'Your daily step goal',
        `<label for="daily-step-goal">Steps per day</label><input id="daily-step-goal" name="goal" type="number" inputmode="numeric" min="1" max="100000" required value="${state.stepGoal ?? 10000}"><p class="muted">Steps stay separate from your daily schedule.</p>`,
        (form) => {
          state.stepGoal = Number(form.get('goal'));
        },
      );

  document.querySelectorAll('[data-workout-tab]').forEach(
    (b) =>
      (b.onclick = () => {
        workoutTab = b.dataset.workoutTab;
        graphOpen = false;
        render();
      }),
  );
  document.querySelectorAll('[data-graph-range]').forEach(
    (b) =>
      (b.onclick = () => {
        graphRange = b.dataset.graphRange;
        keepScroll();
      }),
  );
  document.querySelectorAll('[data-graph-metric]').forEach(
    (b) =>
      (b.onclick = () => {
        graphMetric = b.dataset.graphMetric;
        keepScroll();
      }),
  );
  if ($('graph-exercise'))
    $('graph-exercise').onchange = () => {
      graphExercise = $('graph-exercise').value;
      keepScroll();
    };
  if ($('workout-graph'))
    disposeGraph = mountWorkoutGraph(
      $('workout-graph'),
      exerciseProgress(state, graphExercise, graphRange),
      graphMetric,
    );

  document
    .querySelectorAll('[data-move-workout]')
    .forEach((b) => (b.onclick = () => moveWorkoutEditor(b.dataset.moveWorkout)));
  if ($('activity-reminders'))
    $('activity-reminders').onclick = async () => {
      try {
        const enabled = state.activityReminders === false;
        if (enabled) await enableActivityReminders();
        state.activityReminders = enabled;
        state.activityRemindersSince = Date.now();
        await persist();
        render();
        toast(enabled ? 'Task and gym reminders enabled.' : 'Task and gym reminders turned off.');
      } catch (e) {
        toast(e.message);
      }
    };
  if ($('add-run-goal')) $('add-run-goal').onclick = () => runGoalEditor();
  document
    .querySelectorAll('[data-edit-run-goal]')
    .forEach((b) => (b.onclick = () => runGoalEditor(b.dataset.editRunGoal)));
  if ($('export-workout-photo')) $('export-workout-photo').onclick = exportWorkoutPhoto;
  if ($('recap-prev'))
    $('recap-prev').onclick = () => {
      recapAnchor = shiftDate(recapAnchor, -7);
      keepScroll();
    };
  if ($('recap-next'))
    $('recap-next').onclick = () => {
      recapAnchor = shiftDate(recapAnchor, 7);
      keepScroll();
    };
  document.querySelectorAll('[data-view]').forEach(
    (b) =>
      (b.onclick = () => {
        if (view === 'plans' && b.dataset.view === 'plans') openPlanId = null; // tap again: back to the list
        if (b.dataset.view === 'settings') spaceScreen = null;
        view = b.dataset.view;
        sessionMode = false;
        render();
        window.scrollTo(0, 0);
      }),
  );
  document.querySelectorAll('[data-day]').forEach(
    (b) =>
      (b.onclick = () => {
        day = b.dataset.day;
        sessionMode = false;
        render();
      }),
  );
  document
    .querySelectorAll('[data-template-add]')
    .forEach((b) => (b.onclick = () => exerciseEditor(-1, b.dataset.templateAdd)));
  document
    .querySelectorAll('[data-template-exercise]')
    .forEach(
      (b) =>
        (b.onclick = () => exerciseEditor(Number(b.dataset.index), b.dataset.templateExercise)),
    );
  document.querySelectorAll('[data-history-filter]').forEach(
    (b) =>
      (b.onclick = () => {
        historyFilter = b.dataset.historyFilter;
        render();
      }),
  );
  if ($('plan-search')) {
    attachPicker($('plan-search'), {
      saved: () => progressExerciseNames(state),
      fill: false,
      onPick: (name) => openHowTo(name),
    });
    $('plan-search').oninput = (e) => {
      let count = 0;
      document.querySelectorAll('[data-plan-card]').forEach((card) => {
        card.hidden = !card.dataset.search.includes(e.target.value.trim().toLowerCase());
        if (!card.hidden) count++;
      });
      $('no-plans-found').hidden = count > 0;
    };
  }
  const on = (id, fn) => {
    if ($(id)) $(id).onclick = fn;
  };
  on('choose-date', () =>
    openEditor(
      'Jump to a day',
      `<label for="jump-date">Date</label><input id="jump-date" name="date" type="date" required value="${day}">`,
      (form) => {
        day = form.get('date');
        sessionMode = false;
        view = 'today';
      },
      'Show day',
    ),
  );
  const moveWeek = (dir) => {
    day = shiftDate(day, 7 * dir);
    sessionMode = false;
    weekSlide = dir;
    render();
  };
  on('prev-week', () => moveWeek(-1));
  on('next-week', () => moveWeek(1));
  // Swipe the week row: left for next week, right for the week before (like iPhone Calendar).
  const weekRow = document.querySelector('.planner-bar + .week');
  if (weekRow) {
    if (weekSlide) {
      weekRow.classList.add(weekSlide > 0 ? 'slide-next' : 'slide-prev');
      weekSlide = 0;
    }
    let start = null;
    let swiped = false;
    weekRow.addEventListener('pointerdown', (e) => {
      start = { x: e.clientX, y: e.clientY };
      swiped = false;
    });
    weekRow.addEventListener('pointerup', (e) => {
      if (!start) return;
      const dx = e.clientX - start.x,
        dy = e.clientY - start.y;
      start = null;
      if (Math.abs(dx) >= 50 && Math.abs(dx) > Math.abs(dy) * 1.5) {
        swiped = true;
        moveWeek(dx < 0 ? 1 : -1);
      }
    });
    weekRow.addEventListener('pointercancel', () => (start = null));
    // A swipe that ends on a day must not also pick that day.
    weekRow.addEventListener(
      'click',
      (e) => {
        if (swiped) {
          e.stopPropagation();
          e.preventDefault();
          swiped = false;
        }
      },
      true,
    );
  }
  on('today', () => {
    day = dateKey();
    sessionMode = false;
    render();
  });
  document.querySelectorAll('[data-open-activity]').forEach((button) => {
    button.onclick = async () => {
      // The tap that ends a press-and-hold doesn't open the workout.
      if (longPressFired) {
        longPressFired = false;
        return;
      }
      activeId = button.dataset.openActivity;
      const activity = activitiesOn(state, day).find((a) => a.id === activeId);
      if (!activity) return;
      if (!activeSession()) {
        state.sessions[activeKey()] = createSession(state, day, activity);
        await persist();
      }
      sessionMode = true;
      render();
    };
  });
  on('save-session-plan', async () => {
    const s = state.sessions[activeKey()];
    if (!s.exercises.length) {
      toast('Add an exercise first.');
      return;
    }
    const t = {
      id: state.templates.find((t) => t.name === s.plan)?.id ?? uid(),
      name: s.plan,
      exercises: structuredClone(s.exercises).map((e) => {
        delete e.routineOriginal;
        return { ...e, sets: e.sets.map((set) => ({ ...set, done: false })) };
      }),
    };
    state.templates = [...state.templates.filter((t) => t.name !== s.plan), t];
    await persist();
    toast('Workout plan updated for next time.');
  });
  on('back-workout', () => {
    sessionMode = false;
    editingRun = false;
    render();
  });
  on('add-exercise', () => exerciseEditor(-1));
  document
    .querySelectorAll('[data-exercise-swap]')
    .forEach((b) => (b.onclick = () => swapEditor(Number(b.dataset.exerciseSwap))));
  document
    .querySelectorAll('[data-exercise-remove]')
    .forEach((b) => (b.onclick = () => removeCurrentExercise(Number(b.dataset.exerciseRemove))));
  document
    .querySelectorAll('[data-exercise-edit]')
    .forEach((b) => (b.onclick = () => exerciseEditor(Number(b.dataset.exerciseEdit))));
  document.querySelectorAll('[data-set]').forEach((input) => {
    input.oninput = () => {
      if (input.checkValidity() && input.value !== '') {
        const [i, j, key] = input.dataset.set.split(',');
        activeSession().exercises[i].sets[j][key] = Number(input.value);
      }
    };
    input.onchange = async () => {
      if (!input.checkValidity() || input.value === '') {
        input.reportValidity();
        return;
      }
      const [i, j, key] = input.dataset.set.split(',');
      state.sessions[activeKey()].exercises[i].sets[j][key] = Number(input.value);
      await persist();
    };
  });
  document.querySelectorAll('[data-side]').forEach((input) => {
    const apply = () => {
      if (!input.checkValidity() || input.value === '') return false;
      const [i, j, side] = input.dataset.side.split(',');
      setSideReps(activeSession().exercises[i].sets[j], side, Number(input.value));
      return true;
    };
    input.oninput = apply;
    input.onchange = async () => {
      if (!apply()) return input.reportValidity();
      await persist();
    };
  });
  document.querySelectorAll('[data-kind]').forEach(
    (input) =>
      (input.onchange = async () => {
        const [i, j] = input.dataset.kind.split(',');
        state.sessions[activeKey()].exercises[i].sets[j].kind = input.value;
        const exercise = activeSession().exercises[i],
          previous = previousExercise(state, exercise.name, day);
        input
          .closest('.exercise')
          .querySelectorAll('.set-last')
          .forEach((cell, index) => {
            const last = previousSet(exercise, index, previous);
            cell.innerHTML = last ? `${last.kg} kg <span>× ${last.reps}</span>` : '—';
          });
        await persist();
      }),
  );
  document.querySelectorAll('[data-done]').forEach(
    (input) =>
      (input.onchange = async () => {
        const [i, j] = input.dataset.done.split(',');
        if (input.checked) tapFeel();
        captureSetInputs();
        const set = activeSession().exercises[i].sets[j];
        const row = input.closest('.set-row'),
          invalid = [...row.querySelectorAll('input[type=number]')].find(
            (field) => !field.checkValidity() || field.value === '',
          );
        if (input.checked && invalid) {
          input.checked = false;
          toast('Add a valid weight and rep count first.');
          invalid.reportValidity();
          invalid.focus();
          return;
        }
        if (input.checked && set.reps <= 0) {
          input.checked = false;
          toast('Add the reps before completing this set.');
          document.querySelector(`[data-set="${i},${j},reps"]`)?.focus();
          return;
        }
        set.done = input.checked;
        if (input.checked) {
          const next = nextSetLabel(activeSession(), { i, j });
          if (next) {
            restOwner = { key: activeKey(), day, activityId: activeId };
            const owner = restOwner;
            startRest(
              state.restSeconds ?? 120,
              next,
              async (seconds) => {
                state.restSeconds = seconds;
                await persist();
              },
              () => {
                // Tap the bar anywhere: back to that workout.
                day = owner.day;
                activeId = owner.activityId;
                view = 'today';
                sessionMode = true;
                render();
                window.scrollTo(0, 0);
              },
            );
          } else stopRest(); // that was the last set
        }
        await persist();
        const scroll = window.scrollY;
        render();
        window.scrollTo(0, scroll);
      }),
  );
  document.querySelectorAll('[data-run-field]').forEach(
    (input) =>
      (input.onchange = async () => {
        if (!input.checkValidity() || (input.type === 'number' && !input.value)) {
          $('run-error').textContent = 'Enter a distance greater than zero.';
          return;
        }
        activeSession()[input.dataset.runField] =
          input.type === 'number' ? Number(input.value) : input.value;
        await persist();
        refreshRun();
      }),
  );
  if ($('run-km'))
    $('run-km').oninput = () => {
      if ($('run-km').value && $('run-km').checkValidity()) {
        activeSession().km = Number($('run-km').value);
        refreshRun();
      }
    };
  const readRunTime = () => {
    const minutes = $('run-minutes'),
      seconds = $('run-seconds');
    if (!minutes.checkValidity() || !seconds.checkValidity())
      throw new Error('Use whole minutes and 0–59 seconds.');
    return parseRunTime(`${minutes.value || 0}:${String(seconds.value || 0).padStart(2, '0')}`);
  };
  const saveRunTime = async () => {
    const seconds = readRunTime();
    activeSession().durationSeconds = seconds;
    activeSession().minutes = seconds / 60;
    $('run-error').textContent = '';
    await persist();
    refreshRun();
  };
  for (const id of ['run-minutes', 'run-seconds'])
    if ($(id)) {
      $(id).oninput = () => {
        try {
          activeSession().durationSeconds = readRunTime();
          refreshRun();
        } catch {}
      };
      $(id).onchange = async () => {
        try {
          await saveRunTime();
        } catch (e) {
          $('run-error').textContent = e.message;
        }
      };
    }
  on('finish-run', async () => {
    const run = activeSession();
    try {
      const seconds = readRunTime();
      const km = Number($('run-km').value);
      if (!$('run-km').checkValidity() || !(km > 0)) throw new Error('Enter a distance in km.');
      if (!(seconds > 0)) throw new Error('Enter your running time.');
      if (day > dateKey()) throw new Error('Future runs can’t be saved yet.');
      Object.assign(run, { km, durationSeconds: seconds, minutes: seconds / 60, completed: true });
      editingRun = false;
    } catch (e) {
      $('run-error').textContent = e.message;
      return;
    }
    successFeel();
    await persist();
    sessionMode = false;
    render();
    toast('Run saved. Nice one.');
  });
  on('remove-extra-run', async () => {
    const key = activeKey(),
      run = state.sessions[key];
    delete state.sessions[key];
    await persist();
    sessionMode = false;
    view = 'plans';
    workoutTab = 'progress';
    render();
    toast('Run removed.', async () => {
      state.sessions[key] = run;
      await persist();
      render();
    });
  });
  on('finish-cardio', async () => {
    const input = $('cardio-minutes'),
      minutes = Number(input.value);
    if (!input.checkValidity() || !(minutes >= 1)) {
      $('cardio-error').textContent = 'Enter the minutes, from 1 to 600.';
      return;
    }
    const note = ($('cardio-note')?.value ?? '').trim().slice(0, 300),
      session = activeSession();
    Object.assign(session, { minutes, completed: true });
    if (note) session.note = note;
    else delete session.note;
    editingCardio = false;
    successFeel();
    await persist();
    sessionMode = false;
    render();
    toast('Cardio saved. Heart says thanks.');
  });
  on('edit-cardio', () => {
    editingCardio = true;
    render();
  });
  on('log-run', () => logRunEditor());
  on('run-from-strava', () => logRunEditor());
  on('finish-workout', async () => {
    successFeel();
    const invalid = captureSetInputs();
    if (invalid) {
      invalid.reportValidity();
      invalid.focus();
      return;
    }
    if (activeSession().exercises.some((e) => e.sets.some((set) => !set.done || set.reps <= 0))) {
      toast('Add reps and check every set before finishing.');
      return;
    }
    const session = activeSession(),
      plan = state.templates.find((t) => t.name === session.plan);
    const finish = async (keepOrder) => {
      if (keepOrder) applyOrderToPlan(plan, session);
      syncNewPlan(session);
      finishLiftingWorkout(state, session);
      await persist();
      sessionMode = false;
      render();
      toast('Workout saved. A promise kept. ✦');
    };
    if (!plan || !planOrderDiffers(plan, session)) return finish(false);
    // The order was changed today: ask once whether the plan should keep it.
    openEditor(
      `Keep this order in ${plan.name}?`,
      `<p class="muted">You did your exercises in a different order today. Should your ${esc(plan.name)} plan use it next time?</p><button type="button" class="secondary" id="order-keep-no">No, just today</button>`,
      () => setTimeout(() => finish(true), 0),
      'Yes, keep this order',
    );
    $('order-keep-no').onclick = () => {
      $('editor').close();
      finish(false);
    };
  });
  on('reopen-workout', async () => {
    if (activeSession().extra) {
      editingRun = true; // an extra run stays saved while you fix it
      render();
      return;
    }
    state.sessions[activeKey()].completed = false;
    await persist();
    render();
  });
  on('add-day-workout', addDayWorkout);
  on('reorder-exercises', reorderEditor);
  on('add-task', () => addChooser());
  on('rest-add', () => addChooser());
  document
    .querySelectorAll('[data-howto]')
    .forEach((b) => (b.onclick = () => openHowTo(b.dataset.howto)));
  document
    .querySelectorAll('[data-edit-task]')
    .forEach((b) => (b.onclick = () => taskEditor(b.dataset.editTask)));
  document.querySelectorAll('[data-task]').forEach(
    (input) =>
      (input.onchange = async () => {
        const t = state.tasks.find((t) => t.id === input.dataset.task);
        if (input.checked) tapFeel();
        t.done = input.checked ? [...new Set([...t.done, day])] : t.done.filter((k) => k !== day);
        await persist();
        keepScroll();
      }),
  );
  on('streak-fire', () => {
    view = 'plans';
    workoutTab = 'progress';
    graphOpen = false;
    openPlanId = null;
    sessionMode = false;
    render();
    window.scrollTo(0, 0);
  });
  on('add-plan', () => planEditor());
  on('notes-plan', () => $('import-notes').click());
  // One New plan button; the three ways to start a plan sit behind it.
  on('new-plan', () => {
    openEditor(
      'New plan',
      `<div class="new-plan-choices"><button type="button" class="secondary" id="choose-starter"><b>Start with a beginner plan</b><small>Pick the days you're free and the week fills itself</small></button><button type="button" class="secondary" id="choose-build"><b>＋ Build a plan</b><small>Name it, add exercises, or paste a workout note</small></button><button type="button" class="secondary" id="choose-import"><b>Import a note file</b><small>A .txt workout from Notes</small></button></div>`,
      () => {},
      null,
    );
    const pick = (fn) => () => {
      $('editor').close();
      fn();
    };
    $('choose-starter').onclick = pick(starterFromWorkouts);
    $('choose-build').onclick = pick(() => planEditor());
    $('choose-import').onclick = pick(() => $('import-notes').click());
  });
  document.querySelectorAll('[data-plan]').forEach(
    (b) =>
      (b.onclick = () => {
        openPlanId = b.dataset.plan;
        render();
        window.scrollTo(0, 0);
      }),
  );
  bindPlanDetail();
  document.querySelectorAll('[data-progress-exercise], [data-progress-gain]').forEach(
    (b) =>
      (b.onclick = () => {
        graphExercise = b.dataset.progressExercise ?? b.dataset.progressGain;
        graphOpen = true;
        render();
        window.scrollTo(0, 0);
      }),
  );
  document.querySelectorAll('[data-progress-filter]').forEach(
    (b) =>
      (b.onclick = () => {
        progressFilter = b.dataset.progressFilter;
        render();
      }),
  );
  if ($('recap-strip')) $('recap-strip').ontoggle = () => (recapOpen = $('recap-strip').open);
  if ($('back-progress'))
    $('back-progress').onclick = () => {
      graphOpen = false;
      render();
    };
  document.querySelectorAll('[data-week-day]').forEach(
    (b) =>
      (b.onclick = () => {
        day = b.dataset.weekDay;
        view = 'today';
        sessionMode = false;
        render();
        window.scrollTo(0, 0);
      }),
  );
  document.querySelectorAll('[data-history]').forEach(
    (b) =>
      (b.onclick = () => {
        const session = state.sessions[b.dataset.history];
        day = session.date;
        activeId = session.activityId;
        view = 'today';
        sessionMode = true;
        render();
        window.scrollTo(0, 0);
      }),
  );
  on('starter-plan', starterFromWorkouts);
  on('edit-schedule', () => {
    openEditor(
      'Your weekly schedule',
      scheduleFields() +
        `<p class="muted">Past days keep their original schedule. Changes affect today and future days.</p>`,
      () => {
        const next = readSchedule();
        if (next.flat().some((a) => !a.name))
          throw new Error('Name each activity or remove its row.');
        changeWeeklySchedule(state, next);
      },
    );
    bindSchedule();
  });
  on('reminder', async () => {
    try {
      await setReminder(!state.reminder);
      state.reminder = !state.reminder;
      await persist();
      render();
      toast(state.reminder ? 'Daily reminder set for 9:00 AM.' : 'Reminder turned off.');
    } catch (e) {
      toast(e.message);
    }
  });
  on('fit-reminder', async () => {
    try {
      await setFitReminder(!state.fitReminder);
      state.fitReminder = !state.fitReminder;
      await persist();
      render();
      toast(
        state.fitReminder ? 'Fit check reminder set for 8:30.' : 'Fit check reminder turned off.',
      );
    } catch (e) {
      toast(e.message);
    }
  });
  if ($('place-times')) $('place-times').onclick = placeTimesEditor;
  document
    .querySelectorAll('[data-time-activity]')
    .forEach((b) => (b.onclick = () => activityTimeEditor(b.dataset.timeActivity)));
  scrollTimeline();
  document.querySelectorAll('[data-theme-pick]').forEach(
    (b) =>
      (b.onclick = async () => {
        selectFeel();
        state.theme = b.dataset.themePick;
        await persist();
        fadeTheme(render);
      }),
  );
  on('meet-helper', () => {
    const params = new URLSearchParams(location.search);
    params.set('welcome', '1');
    history.pushState(null, '', '?' + params);
    sessionMode = false;
    render();
    window.scrollTo(0, 0);
  });
  on('export', exportBackup);
  on('backup-save', exportBackup);
  on('backup-later', async () => {
    state.backupSnoozeUntil = shiftDate(dateKey(), 7);
    await persist();
    render();
  });
  if ($('rate-toggle'))
    $('rate-toggle').onclick = async () => {
      state.rateAsk = state.rateAsk === false;
      await persist();
      render();
      toast(
        state.rateAsk
          ? 'Shavit will ask how your day was, from 20:00.'
          : 'No evening question. You can still rate days in Month → Days.',
      );
    };
  if ($('fit-toggle'))
    $('fit-toggle').onclick = async () => {
      state.showFit = !state.showFit;
      await persist();
      render();
      toast(
        state.showFit
          ? 'Today’s fit is back on your day.'
          : 'Today’s fit is off. Turn it on here any time.',
      );
    };
  document.querySelectorAll('[data-space]').forEach(
    (b) =>
      (b.onclick = () => {
        spaceScreen = b.dataset.space;
        render();
        window.scrollTo(0, 0);
      }),
  );
  on('back-space', () => {
    spaceScreen = null;
    render();
  });
  on('import', () => $('import-backup').click());
}
async function exportWorkoutPhoto() {
  if (activeSession()?.type === 'lift') captureSetInputs();
  try {
    const session = activeSession();
    if (!session) return;
    const photos = renderWorkoutPhotos(structuredClone(session), themeOf(state));
    const dialog = document.createElement('dialog');
    dialog.className = 'photo-export';
    dialog.innerHTML = `<div class="dialog-head"><h2>Your workout photo</h2><button type="button" aria-label="Close image preview" class="icon">×</button></div><p class="muted">${photos.length > 1 ? `${photos.length} images keep all your sets readable.` : 'Ready to keep or share.'} ${session.completed ? '' : 'Unfinished sets are labelled.'}</p><div class="photo-pages">${photos.map((src, i) => `<img src="${src}" alt="Workout sets, image ${i + 1}">`).join('')}</div><button type="button" class="primary" data-photo-share>${isNative ? 'Save / share image' : 'Download image'}${photos.length > 1 ? 's' : ''} ↗</button><p class="error" role="alert"></p>`;
    document.body.append(dialog);
    dialog.querySelector('.icon').onclick = () => dialog.close();
    dialog.addEventListener('close', () => dialog.remove());
    dialog.showModal();
    dialog.querySelector('[data-photo-share]').onclick = async () => {
      const button = dialog.querySelector('[data-photo-share]');
      button.disabled = true;
      try {
        if (isNative) {
          const files = [];
          for (let i = 0; i < photos.length; i++) {
            const file = await Filesystem.writeFile({
              path: `shavit-workout-${session.date}-${Date.now()}-${i + 1}.png`,
              data: photos[i].split(',')[1],
              directory: Directory.Cache,
            });
            files.push(file.uri);
          }
          await Share.share({ title: 'My workout with Shavit', files });
        } else {
          photos.forEach((src, i) => {
            const a = document.createElement('a');
            a.href = src;
            a.download = `shavit-workout-${session.date}-${i + 1}.png`;
            a.click();
          });
        }
      } catch (e) {
        dialog.querySelector('.error').textContent =
          'Sharing was closed or unavailable. You can try again.';
      } finally {
        button.disabled = false;
      }
    };
  } catch {
    toast('Could not create the image. Please try again.');
  }
}
async function exportBackup() {
  // Fit photos live outside state; a backup carries them so nothing is lost on a new phone.
  const fitPhotos = {};
  for (const date of Object.keys(state.fits ?? {})) {
    const photo = await getFit(date);
    if (photo) fitPhotos[date] = photo;
  }
  const data = JSON.stringify(
      Object.keys(fitPhotos).length ? { ...state, fitPhotos } : state,
      null,
      2,
    ),
    name = `shavit-helper-${dateKey()}.json`;
  try {
    if (isNative) {
      const file = await Filesystem.writeFile({
        path: name,
        data,
        directory: Directory.Cache,
        encoding: Encoding.UTF8,
      });
      await Share.share({ title: 'Shavit backup', url: file.uri });
    } else {
      const url = URL.createObjectURL(new Blob([data], { type: 'application/json' })),
        a = document.createElement('a');
      a.href = url;
      a.download = name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
    state.lastBackup = new Date().toISOString(); // shown as "Last exported" in Your space
    await persist();
    if (view === 'settings' || view === 'today') render(); // update the Backup row / remove the card
  } catch (e) {
    toast('Could not export. Please try again.');
  }
}
$('import-notes').onchange = async (e) => {
  try {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 1e6) throw new Error('Choose a text note under 1 MB.');
    planEditor(null, await file.text());
  } catch (e) {
    toast(e.message);
  } finally {
    $('import-notes').value = '';
  }
};
$('import-backup').onchange = async (e) => {
  try {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 250e6) throw new Error('Choose a backup under 250 MB.');
    const imported = validateBackup(JSON.parse(await file.text()));
    const fitPhotos = imported.fitPhotos ?? {};
    delete imported.fitPhotos; // photos are stored on their own, never inside the saved state
    openEditor(
      'Review your import',
      `<p>${imported.templates.length} workout plans · ${Object.values(imported.sessions).filter((s) => s.completed).length} completed sessions · ${imported.tasks.length} tasks${Object.keys(fitPhotos).length ? ` · ${Object.keys(fitPhotos).length} fit photos` : ''}</p><p class="muted">${imported.templates.map((t) => esc(t.name) + ' · ' + t.exercises.length + ' exercises').join('<br>')}</p><p class="muted">Merge adds new plans and history, keeping existing dates and tasks. Replace restores the complete file.</p><label for="import-mode">Import mode</label><select id="import-mode" name="mode"><option value="merge">Merge with this device</option><option value="replace">Replace helper data</option></select>`,
      async (form) => {
        if (form.get('mode') === 'replace') {
          const reminder = state.reminder;
          state = imported;
          state.reminder = reminder;
          state.calendar = null;
          state.healthConnected = false;
        } else {
          for (const t of imported.templates)
            if (!state.templates.some((x) => x.name === t.name)) state.templates.push(t);
          for (const [key, s] of Object.entries(imported.sessions))
            if (
              !Object.values(state.sessions).some(
                (x) => x.date === s.date && x.plan === s.plan && x.type === s.type,
              )
            )
              state.sessions[key] = s;
          for (const t of imported.tasks)
            if (!state.tasks.some((x) => x.id === t.id)) state.tasks.push(t);
          state.runGoals ??= [];
          for (const g of imported.runGoals ?? [])
            if (!state.runGoals.some((x) => x.id === g.id)) state.runGoals.push(g);
          // Day ratings: this phone's rating wins on a day both have.
          state.ratings = { ...(imported.ratings ?? {}), ...(state.ratings ?? {}) };
        }
        // Fit photos: replace takes the file's; merge only fills days this phone doesn't have.
        const keep = form.get('mode') === 'replace' ? {} : { ...(state.fits ?? {}) };
        for (const [date, photo] of Object.entries(fitPhotos)) {
          if (keep[date]) continue;
          await putFit(date, photo);
          fitCache.set(date, photo);
          keep[date] = imported.fits?.[date] ?? { at: new Date().toISOString() };
        }
        state.fits = keep;
        state.onboarded = true;
      },
      'Import to this device',
    );
  } catch (error) {
    toast(error.message || 'Could not read this file.');
  } finally {
    e.target.value = '';
  }
};
try {
  state = migrateState(await loadState()) ?? emptyState();
  render();
  if (isIPhone()) {
    Device.healthStatus()
      .then((s) => {
        healthEnabled = s.enabled;
      })
      .catch(() => {});
    Device.brainStatus()
      .then((s) => {
        brain = s;
        if (view === 'settings') render();
      })
      .catch(() => {
        brain = { status: 'unavailable', reason: 'notBuilt' };
      });
    Device.addListener('calendarChanged', () => {
      deviceDirty = true;
      scheduleDeviceRefresh();
    }).catch(() => {});
  }
  if (isNative) {
    listenForReminderActions(async (actionId, extra) => {
      const line = applyReminderAction(state, actionId, extra);
      if (!line) return;
      await persist();
      if (actionId === 'done' && view === 'today') day = extra.date;
      render();
      toast(line);
    }).catch(() => {});
  }
  if (isNative && state.onboarded) {
    await maybeEnableReminders();
    syncActivityReminders(state).catch(() => {});
  }
} catch (error) {
  dismissLaunch();
  $('app').innerHTML =
    '<main><h1>Let’s keep your data safe.</h1><p>Shavit could not open your saved data. Close and reopen the app. Nothing has been reset.</p></main>';
}
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && state) {
    deviceDirty = true;
    scheduleDeviceRefresh();
  }
  if (!document.hidden && state) syncActivityReminders(state).catch(() => {});
  if (!document.hidden && view === 'today' && !sessionMode) {
    day = dateKey();
    render();
  }
});

enableEdgeSwipeBack();

window.addEventListener('popstate', () => {
  sessionMode = false;
  render();
});
