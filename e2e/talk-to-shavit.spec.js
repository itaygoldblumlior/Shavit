// Talk to Shavit: tapping his face opens a chat. With the on-device model (faked here through
// window.__shavitTestBrain) a message becomes a reply plus cards; without it, the message is
// read like the Tell box. Nothing changes until a card is confirmed.
import { test, expect } from '@playwright/test';
import { freezeTime, onboard, toast } from './helpers.js';

const face = (page) => page.getByRole('button', { name: 'Talk to Shavit' });
async function say(page, text) {
  await page.locator('#chat-input').fill(text);
  await page.locator('#chat-input').press('Enter');
}

test('no model: the hint goes away, a message becomes a card, Add puts it in', async ({ page }) => {
  await freezeTime(page); // Sunday 29 Nov 2026
  await onboard(page);
  await expect(page.locator('#says-bubble.says-hint')).toHaveText('psst. tap me.');
  await face(page).click();
  await expect(page.locator('#chat')).toBeVisible();
  await expect(page.locator('.chat-msg.shavit').first()).toContainText('dentist Tuesday at 15:30');
  await say(page, 'dentist on tuesday at 15:30');
  const card = page.locator('.chat-card').last();
  await expect(card).toContainText('Dentist');
  await expect(card).toContainText('Tue 1 Dec · 15:30');
  await card.getByRole('button', { name: 'Add' }).click();
  await expect(card).toContainText('Added ✓');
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

test('with the model: several cards from one message, answers, and Move opens the move sheet', async ({
  page,
}) => {
  await page.addInitScript(() => {
    window.__shavitTestBrain = async ({ message, context }) => {
      if (/free/.test(message)) return { reply: context.split('\n')[1], commands: [] };
      if (/move/.test(message))
        return { reply: 'Sure.', commands: ['move dentist to wednesday at 10:00'] };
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
  await expect(last).toContainText('On it.');
  await expect(last.locator('.chat-card')).toHaveCount(2); // "lunch" has no time: left out
  await say(page, 'am I free today?');
  await expect(page.locator('.chat-msg.shavit').last()).toContainText('Today 2026-11-29: ');
  // Nothing was added without a tap.
  await page.locator('#close-chat').click();
  await expect(page.locator('main')).not.toContainText('Gym');
  // Add a dentist through the chat, then ask to move it.
  await face(page).click();
  await say(page, 'move the dentist');
  await page.getByRole('button', { name: 'Move…' }).click();
  await expect(page.locator('#chat')).not.toBeVisible();
  await expect(toast(page)).toContainText('Nothing called'); // no dentist yet: the normal move flow answers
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
  await expect(page.locator('.chat-card').last()).toContainText('Stretch');
  await expect.poll(() => page.evaluate(() => window.__spoken.at(-1))).toBe('Got it:');
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
});

test('no voice on the website: no Voice button and no mic', async ({ page }) => {
  await freezeTime(page);
  await onboard(page);
  await face(page).click();
  await expect(page.locator('#voice-mode')).toBeHidden();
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

test('with the model: a plan said as small talk still gets a card', async ({ page }) => {
  await page.addInitScript(() => {
    window.__shavitTestBrain = async () => ({ reply: 'Happy early birthday!', commands: [] });
  });
  await freezeTime(page); // Sunday 29 Nov 2026: "next week" is 6–12 Dec
  await onboard(page);
  await face(page).click();
  await say(page, "Hey Savid I have a birthday next week on Tuesday at 8 o'clock");
  const last = page.locator('.chat-msg.shavit').last();
  await expect(last).toContainText('Happy early birthday!');
  await expect(last.locator('.chat-card')).toContainText('Birthday');
  await expect(last.locator('.chat-card')).toContainText('Tue 8 Dec · 20:00');
});
