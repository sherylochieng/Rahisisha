// FILE: apps/web/tests/orderSteps.test.mjs
// RELATED FILES: src/lib/orderSteps.js (tested here); docs/tests/orderSteps.test.md (guide)
// WHY THIS FILE EXISTS: pins the four delivery steps, their words and the owner's allowed moves.
// DANGER: a wrong step order shows shoppers the wrong progress or gives owners buttons the API refuses.
import test from 'node:test';
import assert from 'node:assert/strict';
import { STEPS, stepIndex, stepLabel, stepWords, progressSegments, isDelivered, isAwaitingDelivery, nextStepsFor } from '../src/lib/orderSteps.js';

// REAL LIFE: the tracker always has the same four boxes in the same order on every screen.
test('there are four steps in order', () => {
  assert.deepEqual(STEPS.map((s) => s.status), ['paid', 'packed', 'sent', 'delivered']);
});
// REAL LIFE: Wanjiru's packed order shows step 2, never step 1.
test('stepIndex maps each status and falls back to Paid', () => {
  assert.equal(stepIndex('paid'), 0);
  assert.equal(stepIndex('packed'), 1);
  assert.equal(stepIndex('sent'), 2);
  assert.equal(stepIndex(' Delivered '), 3);
  assert.equal(stepIndex('cancelled'), 0);
  assert.equal(stepIndex(undefined), 0);
});
// REAL LIFE: the caption under the tracker reads the same everywhere.
test('stepWords and stepLabel give the caption', () => {
  assert.equal(stepLabel('sent'), 'Sent');
  assert.equal(stepWords('packed'), 'Step 2 of 4: Packed');
  assert.equal(stepWords('junk'), 'Step 1 of 4: Paid');
});
// REAL LIFE: the little bar fills up to the current step and no further.
test('progressSegments fills up to the current step', () => {
  assert.deepEqual(progressSegments('paid'), [true, false, false, false]);
  assert.deepEqual(progressSegments('sent'), [true, true, true, false]);
  assert.deepEqual(progressSegments('delivered'), [true, true, true, true]);
});
// REAL LIFE: an order sits in "Awaiting delivery" until it is delivered.
test('awaiting and delivered sections are exclusive', () => {
  for (const s of ['paid', 'packed', 'sent']) {
    assert.equal(isAwaitingDelivery(s), true);
    assert.equal(isDelivered(s), false);
  }
  assert.equal(isAwaitingDelivery('delivered'), false);
  assert.equal(isDelivered('delivered'), true);
  assert.equal(isAwaitingDelivery('cancelled'), false);
});
// REAL LIFE: the owner only sees buttons the API will accept (paid -> delivered is refused).
test('nextStepsFor mirrors the API rules', () => {
  assert.deepEqual(nextStepsFor('paid').map((m) => m.status), ['packed']);
  assert.deepEqual(nextStepsFor('packed').map((m) => m.status), ['sent', 'delivered']);
  assert.deepEqual(nextStepsFor('sent').map((m) => m.status), ['delivered']);
  assert.deepEqual(nextStepsFor('delivered'), []);
  assert.deepEqual(nextStepsFor('nonsense'), []);
});
// REAL LIFE: changing a returned list must not corrupt the shared table.
test('nextStepsFor returns a copy', () => {
  nextStepsFor('paid')[0].label = 'hacked';
  assert.equal(nextStepsFor('paid')[0].label, 'Mark as packed');
});
