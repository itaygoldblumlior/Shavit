import { test } from 'node:test';
import assert from 'node:assert/strict';
import { biggestGains } from '../workout-progress.js';

test('biggest gains: first to latest top weight, biggest first, only real gains', () => {
  const o = [
    { name: 'Squat', trend: [60, 70, 80] },
    { name: 'Bench', trend: [40, 42.5] },
    { name: 'Row', trend: [50, 45] },
    { name: 'Curl', trend: [12] },
    { name: 'Press', trend: [30, 30] },
    { name: 'Deadlift', trend: [100, 105] },
  ];
  assert.deepEqual(
    biggestGains(o).map((g) => [g.name, g.from, g.to, g.gain]),
    [
      ['Squat', 60, 80, 20],
      ['Deadlift', 100, 105, 5],
      ['Bench', 40, 42.5, 2.5],
    ],
  );
  assert.deepEqual(biggestGains([]), []);
});
