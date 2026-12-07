// The first-time tour. `native` picks the right words about where data lives; `hasPlan` is true
// when the week already has workouts with exercises (a starter plan).
export function showTutorial(onDone, { native = false, hasPlan = false } = {}) {
  if (document.getElementById('shavit-tutorial')) return;
  const steps = [
    [
      'A little plan. A little more together.',
      'Today is your home. Tap any day in the week, then ＋ to add a task, an event or a workout. Tick things off as you go.',
      'Today → ＋',
      'Work, reading, errands: make room for your whole day.',
    ],
    [
      'Your week, your way.',
      'Your weekly schedule holds your lifts, runs and cardio. Change it any time, or press and hold a workout to drag it to another time or day.',
      'More → Weekly schedule',
      'Rest days are part of the plan. They never break your streak.',
    ],
    hasPlan
      ? [
          'Your plan is ready.',
          'Your workouts already have exercises, sets and rep ranges. Open one to see it, or change anything you like.',
          'Workouts → Plans',
          'Not feeling an exercise? Tap Swap: the suggested swap is right at the top.',
        ]
      : [
          'Make your first plan.',
          'Build a plan, paste one from Notes, or start with a beginner plan for 2 to 5 days a week. Give it the same name as the lift in your week.',
          'Workouts → Plans',
          'For example: schedule “Upper” on Sundays and build a plan called “Upper”.',
        ],
    [
      'Log it. Make it yours.',
      'Open a workout, enter kg and reps, and tick each set. Last time’s numbers show beside every set. Runs take distance and time; cardio takes minutes.',
      'Today → Open workout',
      'Tick every set, then Finish workout. Next time remembers your numbers.',
    ],
    [
      'Little wins, safely kept.',
      'Workouts → Progress shows your week, your streak and your graphs. Snap today’s fit each morning and get your week in fits on Sunday.',
      'More → Backup',
      native
        ? 'Everything stays on this phone. No account, no sync. Export a backup now and then, so a lost phone never means lost records.'
        : 'Everything stays in this browser. No account, no sync. Export backups regularly: private browsing or clearing site data can lose your records.',
    ],
  ];
  const dialog = document.createElement('dialog');
  dialog.id = 'shavit-tutorial';
  dialog.className = 'tutorial';
  dialog.setAttribute('aria-labelledby', 'tour-title');
  document.body.append(dialog);
  let index = 0;
  const finish = async () => {
    try {
      await onDone();
      dialog.close();
      dialog.remove();
    } catch {
      dialog.querySelector('[role=alert]').textContent =
        'Could not save your preference. Please try again.';
    }
  };
  const draw = () => {
    const [title, body, path, note] = steps[index];
    dialog.innerHTML = `<div class="tour-top"><img src="/helper-icon.svg" alt="Shavit’s smiling face"><span>${index + 1} / ${steps.length}</span><button type="button" id="tour-skip">Skip tour</button></div><h2 id="tour-title">${title}</h2><p>${body}</p><div class="tour-path">${path}</div><p class="muted">${note}</p><p role="alert"></p><div class="tour-actions"><button type="button" id="tour-back" ${index === 0 ? 'disabled' : ''}>Back</button><button type="button" class="primary" id="tour-next">${index === steps.length - 1 ? 'Let’s go →' : 'Next →'}</button></div>`;
    dialog.querySelector('#tour-skip').onclick = finish;
    dialog.querySelector('#tour-back').onclick = () => {
      index--;
      draw();
    };
    dialog.querySelector('#tour-next').onclick = () => {
      if (index === steps.length - 1) finish();
      else {
        index++;
        draw();
      }
    };
    dialog.querySelector('#tour-next').focus();
  };
  dialog.addEventListener('cancel', (e) => {
    e.preventDefault();
    finish();
  });
  dialog.showModal();
  draw();
}
