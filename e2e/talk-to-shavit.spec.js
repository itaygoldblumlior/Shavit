// Talk to Shavit: tapping his face opens a chat. With the on-device model (faked here through
// window.__shavitTestBrain) a message becomes a reply, or a Yes/No question about changes;
// without it, the message is read like the Tell box. Nothing changes until Yes.
import { test, expect } from '@playwright/test';
import { freezeTime, onboard, toast } from './helpers.js';

const face = (page) => page.getByRole('button', { name: 'Talk to Shavit' });
async function say(page, text) {
  await page.locator('#chat-input').fill(text);
  await page.locator('#chat-input').press('Enter');
}

test('no model: the hint goes away, a message becomes a Yes/No question, Yes puts it in', async ({
  page,
}) => {
  await freezeTime(page); // Sunday 29 Nov 2026
  await onboard(page);
  await expect(page.locator('#says-bubble.says-hint')).toHaveText('psst. tap me.');
  await face(page).click();
  await expect(page.locator('#chat')).toBeVisible();
  await expect(page.locator('.chat-msg.shavit').first()).toContainText('dentist Tuesday at 15:30');
  await say(page, 'dentist on tuesday at 15:30');
  const ask = page.locator('.chat-msg.shavit').last();
  await expect(ask).toContainText('Add this?');
  await expect(ask.locator('.chat-list')).toContainText('Dentist');
  await expect(ask.locator('.chat-list')).toContainText('Tue 1 Dec · 15:30');
  await ask.getByRole('button', { name: 'Yes' }).click();
  await expect(page.locator('.chat-msg.shavit').last()).toContainText('Done. Dentist is in.');
  await expect(ask.getByRole('button', { name: 'Yes' })).toHaveCount(0);
  await say(page, 'blah');
  await expect(page.locator('.chat-msg.shavit').last()).toContainText('I didn’t catch that');
  await say(page, 'tell me a joke');
  await expect(page.locator('.chat-msg.shavit').last()).not.toBeEmpty();
  await page.locator('#close-chat').click();
  await page.locator('.week .day[data-day="2026-12-01"]').click();
  await expect(page.locator('main')).toContainText('Dentist');
  await page.reload();
  await expect(page.locator('#says-bubble')).toHaveCount(0); // the hint is gone for good
});

test('No leaves everything; "no" typed answers the question too', async ({ page }) => {
  await freezeTime(page);
  await onboard(page);
  await face(page).click();
  await say(page, 'dentist on tuesday at 15:30');
  await page.locator('.chat-msg.shavit').last().getByRole('button', { name: 'No' }).click();
  await expect(page.locator('.chat-msg.shavit').last()).toContainText('left everything');
  await say(page, 'call mom tomorrow at 9');
  await say(page, 'no');
  await expect(page.locator('.chat-msg.shavit').last()).toContainText('left everything');
  await page.locator('#close-chat').click();
  await expect(page.locator('main')).not.toContainText('Dentist');
});

test('remove all my runs for the next two weeks: one question, Yes, then Undo', async ({
  page,
}) => {
  await page.addInitScript(() => {
    // The model would get this wrong; the sentence is read without it.
    window.__shavitTestBrain = async () => ({ reply: 'Sure.', commands: ['run tuesday at 15:30'] });
  });
  await freezeTime(page); // Sunday 29 Nov 2026
  // First visit with a run on Tuesdays and Fridays.
  await page.goto('/');
  await page.getByRole('button', { name: /Build my day/ }).click();
  for (const [i, day] of [
    [2, 'Tuesday'],
    [5, 'Friday'],
  ]) {
    await page.locator(`[data-add-activity="${i}"]`).click();
    await page.getByLabel(`${day} activity type`).selectOption('run');
  }
  await page.getByRole('button', { name: 'Let’s go' }).click();
  await page.locator('#shavit-tutorial').getByRole('button', { name: 'Skip tour' }).click();
  await face(page).click();
  await say(page, "I'm asking you to remove all of my runs for the next two weeks");
  const ask = page.locator('.chat-msg.shavit').last();
  await expect(ask).toContainText('Remove these 4 runs?');
  await expect(ask.locator('.chat-list li')).toHaveCount(4);
  await expect(ask.locator('.chat-list li').first()).toContainText('Tue 1 Dec · 07:00');
  await ask.getByRole('button', { name: 'Yes' }).click();
  await expect(page.locator('.chat-msg.shavit').last()).toContainText('Done. Removed 4 runs.');
  await page.locator('#close-chat').click();
  await page.locator('.week .day[data-day="2026-12-01"]').click();
  await expect(page.locator('main')).not.toContainText('Run');
  await face(page).click();
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.locator('.chat-msg.shavit').last()).toContainText('Undone');
  await page.locator('#close-chat').click();
  await expect(page.locator('main')).toContainText('Run');
});

test('with the model: several changes in one question, and answers stay answers', async ({
  page,
}) => {
  await page.addInitScript(() => {
    window.__shavitTestBrain = async ({ message, context }) => {
      if (/free/.test(message)) return { reply: context.split('\n')[1], commands: [] };
      return {
        reply: 'On it.',
        commands: ['gym today at 18:00', 'remind me to call mom tomorrow at 09:00', 'lunch'],
      };
    };
  });
  await freezeTime(page);
  await onboard(page);
  await face(page).click();
  await expect(page.locator('.chat-msg.shavit').first()).toContainText('ask me about your week');
  await say(page, 'gym at 6 and call mom tomorrow morning at 9');
  const last = page.locator('.chat-msg.shavit').last();
  await expect(last).toContainText('Add these 2?'); // "lunch" has no time: left out
  await expect(last.locator('.chat-list li')).toHaveCount(2);
  await say(page, 'am I free today?');
  await expect(page.locator('.chat-msg.shavit').last()).toContainText('Today 2026-11-29: ');
  // Nothing was added without a Yes.
  await page.locator('#close-chat').click();
  await expect(page.locator('main')).not.toContainText('Gym');
});

test('the hint bubble is drawn above the planner bar after switching tabs', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.setViewportSize({ width: 390, height: 844 });
  await freezeTime(page);
  await onboard(page);
  await page.locator('nav [data-view="plans"]').click();
  await page.locator('nav [data-view="today"]').click();
  await page.waitForTimeout(600);
  const hint = page.locator('#says-bubble');
  await hint.evaluate((b) => (b.style.pointerEvents = 'auto'));
  const onTop = await hint.evaluate((b) => {
    const r = b.getBoundingClientRect();
    return b.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2));
  });
  expect(onTop).toBe(true);
});

test('the mic: he listens on a big screen, sends what you said, and answers in text', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const on = {};
    window.__shavitTestVoice = {
      addListener: (name, fn) => (on[name] = fn),
      listenStart: async () =>
        setTimeout(() => on.speechPartial?.({ text: 'remind me to stretch today at 18:00' }), 50),
      listenStop: async () => ({ text: 'remind me to stretch today at 18:00' }),
    };
  });
  await freezeTime(page);
  await onboard(page);
  await face(page).click();
  await page.locator('#chat-mic').click();
  await expect(page.locator('#chat-listen')).toBeVisible();
  await expect(page.locator('#chat-heard')).toHaveText('remind me to stretch today at 18:00');
  await page.getByRole('button', { name: 'Stop and send' }).click();
  await expect(page.locator('#chat-listen')).toBeHidden();
  await expect(page.locator('.chat-msg.me').last()).toHaveText(
    'remind me to stretch today at 18:00',
  );
  await expect(page.locator('.chat-msg.shavit').last()).toContainText('Add this?');
});

test('no voice on the website: no mic', async ({ page }) => {
  await freezeTime(page);
  await onboard(page);
  await face(page).click();
  await expect(page.locator('#chat-mic')).toBeHidden();
});

test('with the model: a plan said as small talk still gets a Yes/No question', async ({ page }) => {
  await page.addInitScript(() => {
    window.__shavitTestBrain = async () => ({ reply: 'Happy early birthday!', commands: [] });
  });
  await freezeTime(page); // Sunday 29 Nov 2026: "next week" is 6–12 Dec
  await onboard(page);
  await face(page).click();
  await say(page, "Hey Savid I have a birthday next week on Tuesday at 8 o'clock");
  const last = page.locator('.chat-msg.shavit').last();
  await expect(last).toContainText('Happy early birthday!');
  await expect(last).toContainText('Add this?');
  await expect(last.locator('.chat-list')).toContainText('Birthday');
  await expect(last.locator('.chat-list')).toContainText('Tue 8 Dec · 20:00');
});

test('a new time for my workout moves it instead of adding a second one', async ({ page }) => {
  await page.addInitScript(() => {
    // The model gets this wrong and says "add"; Shavit moves the real workout anyway.
    window.__shavitTestBrain = async () => ({ reply: 'Sure.', commands: ['upper today at 14:00'] });
  });
  await freezeTime(page); // Sunday 29 Nov 2026, Upper on Sundays
  await onboard(page);
  await face(page).click();
  await say(page, 'Can you please make sure my workout today is at 2 PM');
  const ask = page.locator('.chat-msg.shavit').last();
  await expect(ask).toContainText('Move it?');
  await expect(ask.locator('.chat-list')).toContainText('Upper');
  await expect(ask.locator('.chat-list')).toContainText('Sun 29 Nov · 14:00');
  await ask.getByRole('button', { name: 'Yes' }).click();
  await expect(page.locator('.chat-msg.shavit').last()).toContainText('Done. Upper moved.');
  await page.locator('#close-chat').click();
  await expect(page.locator('.slot-workout')).toHaveCount(1);
  await expect(page.locator('.slot-workout')).toContainText('14:00');
});

// Itay's chat at 02:27 on 31 Dec: "therapist at 13:00" came back as three changes on the wrong
// day, and "I meant the 31st" became a task called "Gym at 14:20 on 2026-".
test('only what was said, on the day on screen; "I meant…" fixes the open question', async ({
  page,
}) => {
  await page.addInitScript(() => {
    window.__shavitTestBrain = async ({ message }) =>
      /therapist/i.test(message)
        ? {
            reply: 'Your schedule is updated.',
            commands: [
              'therapist tomorrow at 13:00',
              'move Upper to tomorrow at 14:00',
              'Upper today at 10:00',
            ],
          }
        : { reply: 'Got it.', commands: ['Gym at 14:20 on 2026-11-29'] };
  });
  await freezeTime(page, '2026-11-29T02:27:00'); // Sunday, after midnight
  await onboard(page); // "Upper" on Sundays
  await face(page).click();
  await say(page, 'I have a therapist appointment at 13:00');
  const ask = page.locator('.chat-msg.shavit').nth(1); // after his hello
  await expect(ask).toContainText('Add this?');
  await expect(ask).not.toContainText('updated'); // no "done" before Yes
  await expect(ask.locator('.chat-list li')).toHaveCount(1);
  await expect(ask.locator('.chat-list')).toContainText('Therapist');
  await expect(ask.locator('.chat-list')).toContainText('Sun 29 Nov · 13:00');

  await say(page, 'I meant on Tuesday');
  const fixed = page.locator('.chat-msg.shavit').last();
  await expect(fixed).toContainText('Got it, changed. Add this?');
  await expect(fixed.locator('.chat-list')).toContainText('Tue 1 Dec · 13:00');
  await expect(ask.getByRole('button', { name: 'Yes' })).toHaveCount(0); // the old one is closed
  await fixed.getByRole('button', { name: 'Yes' }).click();
  await expect(page.locator('.chat-msg.shavit').last()).toContainText('Done. Therapist');
  await expect(page.locator('.chat-msg')).not.toContainText(['Gym at']);
});
