# **orderSteps.test.mjs**

**FILE:** `apps/web/tests/orderSteps.test.mjs`

## RELATED FILES

- [tests/orderSteps.test.mjs](../../tests/orderSteps.test.mjs) : the code itself
- [src/lib/orderSteps.js](../../src/lib/orderSteps.js) : the file under test

## IF YOU ONLY READ THIS PART

Plain `node --test` tests for the steps rules. Run: `cd apps/web && npm test`.

## THE HEADER, EXPLAINED

Everything below is the header comment of the file, in the same words, so this guide can be used alone.

FILE: apps/web/tests/orderSteps.test.mjs

### RELATED FILES

src/lib/orderSteps.js (tested here); docs/tests/orderSteps.test.md (guide)

### WHY THIS FILE EXISTS

pins the four delivery steps, their words and the owner's allowed moves.

### DANGER

a wrong step order shows shoppers the wrong progress or gives owners buttons the API refuses.

## LINE BY LINE

Each block is a piece of the file, followed by what it does, why it is there and a real-life picture.

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { STEPS, stepIndex, stepLabel, stepWords, progressSegments, isDelivered, isAwaitingDelivery, nextStepsFor } from '../src/lib/orderSteps.js';
```

In plain words: Part of the piece above: it continues the same job, line by line as written.

```js
test('there are four steps in order', () => {
  assert.deepEqual(STEPS.map((s) => s.status), ['paid', 'packed', 'sent', 'delivered']);
});
test('stepIndex maps each status and falls back to Paid', () => {
  assert.equal(stepIndex('paid'), 0);
  assert.equal(stepIndex('packed'), 1);
  assert.equal(stepIndex('sent'), 2);
  assert.equal(stepIndex(' Delivered '), 3);
  assert.equal(stepIndex('cancelled'), 0);
  assert.equal(stepIndex(undefined), 0);
});
test('stepWords and stepLabel give the caption', () => {
  assert.equal(stepLabel('sent'), 'Sent');
  assert.equal(stepWords('packed'), 'Step 2 of 4: Packed');
  assert.equal(stepWords('junk'), 'Step 1 of 4: Paid');
});
test('progressSegments fills up to the current step', () => {
  assert.deepEqual(progressSegments('paid'), [true, false, false, false]);
  assert.deepEqual(progressSegments('sent'), [true, true, true, false]);
  assert.deepEqual(progressSegments('delivered'), [true, true, true, true]);
});
test('awaiting and delivered sections are exclusive', () => {
  for (const s of ['paid', 'packed', 'sent']) {
    assert.equal(isAwaitingDelivery(s), true);
    assert.equal(isDelivered(s), false);
  }
  assert.equal(isAwaitingDelivery('delivered'), false);
  assert.equal(isDelivered('delivered'), true);
  assert.equal(isAwaitingDelivery('cancelled'), false);
});
test('nextStepsFor mirrors the API rules', () => {
  assert.deepEqual(nextStepsFor('paid').map((m) => m.status), ['packed']);
  assert.deepEqual(nextStepsFor('packed').map((m) => m.status), ['sent', 'delivered']);
  assert.deepEqual(nextStepsFor('sent').map((m) => m.status), ['delivered']);
  assert.deepEqual(nextStepsFor('delivered'), []);
  assert.deepEqual(nextStepsFor('nonsense'), []);
});
test('nextStepsFor returns a copy', () => {
  nextStepsFor('paid')[0].label = 'hacked';
  assert.equal(nextStepsFor('paid')[0].label, 'Mark as packed');
});
```

In plain words: REAL LIFE: the tracker always has the same four boxes in the same order on every screen. REAL LIFE: Wanjiru's packed order shows step 2, never step 1. REAL LIFE: the caption under the tracker reads the same everywhere. REAL LIFE: the little bar fills up to the current step and no further. REAL LIFE: an order sits in "Awaiting delivery" until it is delivered. REAL LIFE: the owner only sees buttons the API will accept (paid -> delivered is refused). REAL LIFE: changing a returned list must not corrupt the shared table.

## HOW TO USE THIS WHEN A TEST FAILS

1. Read the failing test name as a sentence.
2. Find its block above and read the REAL LIFE line: that is who is hurt.
3. Decide urgency: money or wrong delivery status = fix now; wording = fix soon.
4. Open the code file named in RELATED FILES and fix the rule, never the test, unless the rule was changed on purpose.

## WHEN SOMETHING GOES WRONG

- A red test means the rule in src/lib/orderSteps.js changed. Read the test name, then the REAL LIFE line above it.
