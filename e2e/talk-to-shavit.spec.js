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

test('voice mode: he speaks his replies and listens again; the mic sends what you said', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const on = {};
    window.__spoken = [];
    window.__heard = ['remind me to stretch today at 18:00', ''];
    window.__shavitTestVoice = {
      addListener: (name, fn) => (on[name] = fn),
      speak: async ({ text }) => window.__spoken.push(text),
      stopSpeaking: async () => {},
      listenStart: async () => {
        const text = window.__heard.shift() ?? '';
        setTimeout(() => {
          on.speechPartial?.({ text });
          on.speechFinal?.({ text });
        }, 50);
      },
      listenStop: async () => ({ text: '' }),
    };
  });
  await freezeTime(page);
  await onboard(page);
  await face(page).click();
  const toggle = page.locator('#voice-mode');
  await expect(toggle).toBeVisible();
  await expect(page.locator('#chat-mic')).toBeVisible();
  await toggle.click(); // Voice mode on: he starts listening
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.chat-msg.me').last()).toHaveText(
    'remind me to stretch today at 18:00',
  );
  await expect(page.locator('.chat-msg.shavit').last().locator('.chat-list')).toContainText(
    'Stretch',
  );
  await expect.poll(() => page.evaluate(() => window.__spoken.at(-1))).toBe('Add this?');
  await page.locator('#chat-type').click();
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
});

test('no voice on the website: no Voice button and no mic', async ({ page }) => {
  await freezeTime(page);
  await onboard(page);
  await face(page).click();
  await expect(page.locator('#chat-mode')).toBeHidden();
  await expect(page.locator('#chat-mic')).toBeHidden();
});

test('Shavit’s voice: pick one in Your space and he uses it', async ({ page }) => {
  await page.addInitScript(() => {
    window.__spoken = [];
    window.__shavitTestVoice = {
      addListener: () => {},
      speak: async ({ text, voiceId }) => window.__spoken.push([voiceId, text]),
      stopSpeaking: async () => {},
      listenStart: async () => {},
      listenStop: async () => ({ text: '' }),
      listVoices: async () => ({
        voices: [
          { id: 'v-basic', name: 'Daniel', language: 'en-GB', quality: 'default' },
          { id: 'v-premium', name: 'Evan', language: 'en-US', quality: 'premium' },
        ],
      }),
    };
  });
  await freezeTime(page);
  await onboard(page);
  await page.locator('nav [data-view="settings"]').click();
  await page.locator('[data-space="voice"]').click();
  await expect(page.locator('.voice-row').first()).toContainText('Evan'); // best quality first
  await page.getByRole('button', { name: 'Hear Daniel' }).click();
  await expect.poll(() => page.evaluate(() => window.__spoken.at(-1)?.[0])).toBe('v-basic');
  await page.locator('input[value="v-premium"]').check();
  await expect(toast(page)).toContainText('Shavit now sounds like Evan.');
  await page.locator('#back-space').click();
  await expect(page.locator('[data-space="voice"]')).toContainText('Evan');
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
