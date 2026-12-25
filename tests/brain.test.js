import { test } from 'node:test';
import assert from 'node:assert/strict';
import { brainLabel } from '../brain.js';

test('brain status labels', () => {
  assert.equal(brainLabel(null), '');
  assert.equal(brainLabel({ status: 'ready' }), 'Ready');
  assert.equal(
    brainLabel({ status: 'unavailable', reason: 'appleIntelligenceNotEnabled' }),
    'Off: turn on Apple Intelligence',
  );
  assert.equal(brainLabel({ status: 'unavailable', reason: 'modelNotReady' }), 'Downloading…');
  assert.equal(
    brainLabel({ status: 'unavailable', reason: 'deviceNotEligible' }),
    'Not on this iPhone',
  );
  assert.equal(brainLabel({ status: 'unavailable', reason: 'osTooOld' }), 'Needs iOS 26 or later');
  assert.equal(brainLabel({ status: 'unavailable', reason: 'something new' }), 'Not available');
});
