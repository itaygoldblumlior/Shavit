import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cardsFrom, scheduleContext, wantsALine, cleanTurn, fallbackTurn } from '../shavit-chat.js';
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
