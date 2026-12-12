import { test } from 'node:test';
import assert from 'node:assert/strict';
import { emptyState, lastCardioNote } from '../helper-model.js';

test('last cardio note: same machine, finished, before the day, newest first', () => {
  const state = emptyState();
  state.sessions = {
    a: { type: 'cardio', plan: 'Treadmill', date: '2026-11-22', completed: true, note: 'old' },
    b: { type: 'cardio', plan: 'treadmill ', date: '2026-11-29', completed: true, note: 'newer' },
    c: { type: 'cardio', plan: 'Treadmill', date: '2026-12-06', completed: true, note: 'today' },
    d: { type: 'cardio', plan: 'StairMaster', date: '2026-12-01', completed: true, note: 'other' },
    e: { type: 'cardio', plan: 'Treadmill', date: '2026-12-02', completed: false, note: 'unsaved' },
    f: { type: 'cardio', plan: 'Treadmill', date: '2026-12-03', completed: true },
  };
  assert.deepEqual(lastCardioNote(state, 'Treadmill', '2026-12-06'), {
    date: '2026-11-29',
    note: 'newer',
  });
  assert.equal(lastCardioNote(state, 'Rower', '2026-12-06'), null);
});
