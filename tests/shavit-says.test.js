import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FACTS, JOKES, PEP, allLines, nextLine } from '../shavit-says.js';

test('there are enough lines, all short and unique', () => {
  const lines = allLines();
  assert.ok(FACTS.length >= 25 && JOKES.length >= 15 && PEP.length >= 4);
  assert.ok(lines.some((l) => l.kind === 'Pep talk'));
  assert.equal(new Set(lines.map((l) => l.text)).size, lines.length);
  for (const l of lines) assert.ok(l.text.length <= 140, l.text);
});

test('every line once before any repeats, never the same twice in a row', () => {
  const lines = allLines();
  let says = {};
  let prev = null;
  for (let round = 0; round < 3; round++) {
    const seen = new Set();
    for (let i = 0; i < lines.length; i++) {
      const [line, next] = nextLine(says);
      assert.notEqual(line.id, prev);
      assert.ok(!seen.has(line.id));
      seen.add(line.id);
      prev = line.id;
      says = next;
    }
    assert.equal(seen.size, lines.length);
  }
});

test('a new bag never starts with the line just shown', () => {
  const lines = [
    { id: 'a', kind: 'Fun fact', text: 'A' },
    { id: 'b', kind: 'Fun fact', text: 'B' },
  ];
  for (let k = 0; k < 20; k++) {
    const [line] = nextLine({ bag: [], last: 'a' }, () => 0.99, lines);
    assert.equal(line.id, 'b');
  }
});

test('lines that were removed are skipped', () => {
  const lines = [{ id: 'a', kind: 'Dad joke', text: 'A' }];
  const [line, says] = nextLine({ bag: ['gone', 'a'] }, Math.random, lines);
  assert.equal(line.id, 'a');
  assert.deepEqual(says.bag, []);
});
