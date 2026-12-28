import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  cardsFrom,
  scheduleContext,
  wantsALine,
  cleanTurn,
  fallbackTurn,
  isQuestion,
} from '../shavit-chat.js';
import { emptyState } from '../helper-model.js';

test('chat: model commands become add / move cards; unclear ones are kept apart', () => {
  const cards = cardsFrom(
    [
      'dentist on tuesday at 15:30',
      'gym every monday at 19:00',
      'move dentist to wednesday at 10:00',
      'lunch with dad',
      '',
    ],
    '2026-11-29',
  );
  assert.deepEqual(
    cards.map((c) => c.type),
    ['add', 'add', 'move', 'unclear'],
  );
  assert.equal(cards[0].p.date, '2026-12-01');
  assert.equal(cards[0].p.time, '15:30');
  assert.deepEqual(cards[1].p.days, [1]);
  assert.equal(cards[2].m.query, 'dentist');
  assert.equal(cardsFrom(null, '2026-11-29').length, 0);
  assert.equal(cardsFrom(Array(10).fill('gym today at 18:00'), '2026-11-29').length, 6);
});

test('chat: odd model output is cleaned up', () => {
  assert.deepEqual(cleanTurn({ reply: ' hi ', commands: ['a', 3, '  ', 'b'] }), {
    reply: 'hi',
    commands: ['a', 'b'],
  });
  assert.deepEqual(cleanTurn(null), { reply: '', commands: [] });
  assert.deepEqual(cleanTurn({ reply: 5, commands: 'x' }), { reply: '', commands: [] });
  assert.deepEqual(fallbackTurn('gym at 7'), { reply: '', commands: ['gym at 7'], fallback: true });
});

test('chat: jokes and pep talks stay with Shavit’s own lines', () => {
  assert.ok(wantsALine('tell me a joke'));
  assert.ok(wantsALine('I need a pep talk'));
  assert.ok(!wantsALine('dentist tuesday at 3'));
});

test('chat: the schedule summary lists the next days for the model', () => {
  const state = emptyState();
  state.tasks = [
    {
      id: 't',
      kind: 'event',
      name: 'Dentist',
      time: '15:30',
      date: '2026-12-01',
      days: [],
      start: '2026-11-29',
      done: [],
    },
  ];
  const text = scheduleContext(state, '2026-11-29', 3, '10:00');
  assert.match(text, /^Today is Sunday 2026-11-29, 10:00\./);
  assert.match(text, /Today 2026-11-29: nothing planned/);
  assert.match(text, /Tuesday 2026-12-01: 15:30 Dentist \(event\)/);
});

test('chat: echoed templates are dropped, and questions are told apart', () => {
  assert.equal(
    cardsFrom(['<what> today at <HH:MM>', 'move <what> to <weekday>'], '2026-11-29').length,
    0,
  );
  assert.ok(isQuestion('In what days do I have back days'));
  assert.ok(isQuestion('am I free tomorrow?'));
  assert.ok(isQuestion('what do I have this week'));
  assert.ok(!isQuestion('gym at 7 and call mom tomorrow at 9'));
  assert.ok(!isQuestion('can you add gym tomorrow at 7?'));
});

test('chat: the summary includes the weekly workouts and what is in each plan', () => {
  const state = emptyState();
  state.schedule = [[], [{ id: 'a', name: 'Pull', type: 'lift' }], [], [], [], [], []];
  state.templates = [
    { name: 'Pull', exercises: [{ name: 'Lat pulldown' }, { name: 'Seated row' }] },
  ];
  const text = scheduleContext(state, '2026-11-29', 1);
  assert.match(text, /Weekly workouts: Monday: Pull\./);
  assert.match(text, /Plan Pull: Lat pulldown, Seated row\./);
});

test('voice list: at most five, best first, no novelty voices, the chosen one kept', async () => {
  const { pickVoices } = await import('../shavit-chat.js');
  const v = (id, name, quality = 'default', language = 'en-US') => ({
    id,
    name,
    quality,
    language,
  });
  const all = [
    v('1', 'Zarvox'),
    v('2', 'Samantha'),
    v('3', 'Ava (Premium)', 'premium'),
    v('4', 'Ava'),
    v('5', 'Daniel', 'default', 'en-GB'),
    v('6', 'Karen', 'default', 'en-AU'),
    v('7', 'Grandma'),
    v('8', 'Zoe (Enhanced)', 'enhanced'),
    v('9', 'Moira', 'default', 'en-IE'),
    v('10', 'Rishi', 'default', 'en-IN'),
  ];
  assert.deepEqual(
    pickVoices(all).map((x) => x.name),
    ['Ava (Premium)', 'Zoe (Enhanced)', 'Daniel', 'Samantha', 'Karen'],
  );
  assert.equal(pickVoices(all, '10').at(-1).name, 'Rishi');
  assert.deepEqual(pickVoices([]), []);
});
