import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { pickerResults, savedMatches } from '../exercise-picker.js';

const library = JSON.parse(
  await readFile(new URL('../public/exercises/exercises.json', import.meta.url), 'utf8'),
);

test('your own exercises come first, then the library', () => {
  const r = pickerResults('curl', ['DB curls', 'Bench press', 'Hammer curls'], library);
  assert.deepEqual(
    r.slice(0, 2).map((x) => [x.name, x.saved]),
    [
      ['DB curls', true],
      ['Hammer curls', true],
    ],
  );
  assert.ok(r.slice(2).length > 3, 'library curls follow');
  assert.ok(r.slice(2).every((x) => x.entry && /curl/i.test(x.name)));
  assert.ok(r.length <= 8);
});

test('a library name you already have is not listed twice', () => {
  const r = pickerResults('barbell curl', ['Barbell Curl'], library);
  assert.equal(r.filter((x) => x.name.toLowerCase() === 'barbell curl').length, 1);
  assert.equal(r[0].saved, true);
});

test('empty query shows nothing; no library still shows your own', () => {
  assert.deepEqual(pickerResults('  ', ['DB curls'], library), []);
  assert.deepEqual(pickerResults('db', ['DB curls'], null), [{ name: 'DB curls', saved: true }]);
});

test('typed words must start words in the name', () => {
  assert.equal(savedMatches('ben', 'Bench press'), true);
  assert.equal(savedMatches('press ben', 'Bench press'), true);
  assert.equal(savedMatches('ench', 'Bench press'), false);
});
