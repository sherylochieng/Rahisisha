# **deliveryPlace.test.mjs**

**FILE:** `apps/web/tests/deliveryPlace.test.mjs`

## RELATED FILES

- [tests/deliveryPlace.test.mjs](../../tests/deliveryPlace.test.mjs) : the code itself
- [src/lib/deliveryPlace.js](../../src/lib/deliveryPlace.js) : the file under test

## IF YOU ONLY READ THIS PART

Plain `node --test` tests. Run: `cd apps/web && npm test`.

## THE HEADER, EXPLAINED

Everything below is the header comment of the file, in the same words, so this guide can be used alone.

FILE: apps/web/tests/deliveryPlace.test.mjs

### RELATED FILES

src/lib/deliveryPlace.js (tested here); docs/tests/deliveryPlace.test.md (guide)

### WHY THIS FILE EXISTS

pins how the last delivery place is remembered on the phone and when the shortcut is offered.

### DANGER

showing the shortcut to a first-time shopper, or a stale place, would confuse people and cost orders.

## LINE BY LINE

Each block is a piece of the file, followed by what it does, why it is there and a real-life picture.

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanPlace, shortPlace, saveLastPlace, loadLastPlace, lastPlaceOffer, LAST_PLACE_KEY, PLACE_MAX } from '../src/lib/deliveryPlace.js';
```

In plain words: Part of the piece above: it continues the same job, line by line as written.

```js
function fakeStore(initial = {}) {
  const data = { ...initial };
  return { getItem: (k) => (k in data ? data[k] : null), setItem: (k, v) => { data[k] = String(v); }, data };
}
```

In plain words: WHAT THIS IS: a tiny fake of the phone's notebook.

```js
test('cleanPlace tidies and cuts', () => {
  assert.equal(cleanPlace('  Umoja,   gate 3 '), 'Umoja, gate 3');
  assert.equal(cleanPlace('x'.repeat(500)).length, PLACE_MAX);
  assert.equal(cleanPlace(null), '');
});
test('shortPlace is the first part', () => {
  assert.equal(shortPlace('Umoja, near the market, blue gate'), 'Umoja');
  assert.equal(shortPlace('A'.repeat(60)).length <= 30, true);
  assert.equal(shortPlace(''), '');
});
test('no offer before anything is saved', () => {
  assert.equal(lastPlaceOffer(fakeStore()), null);
  assert.equal(lastPlaceOffer(null), null);
});
test('saving then offering works', () => {
  const s = fakeStore();
  assert.equal(saveLastPlace(s, 'Umoja, near the market'), true);
  assert.equal(s.data[LAST_PLACE_KEY], 'Umoja, near the market');
  assert.deepEqual(lastPlaceOffer(s), { place: 'Umoja, near the market', short: 'Umoja' });
});
test('empty text saves nothing', () => {
  const s = fakeStore({ [LAST_PLACE_KEY]: 'Umoja' });
  assert.equal(saveLastPlace(s, '   '), false);
  assert.equal(loadLastPlace(s), 'Umoja');
});
test('a broken store fails soft', () => {
  const broken = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); } };
  assert.equal(saveLastPlace(broken, 'Umoja'), false);
  assert.equal(loadLastPlace(broken), '');
  assert.equal(lastPlaceOffer(broken), null);
});
```

In plain words: REAL LIFE: messy typing is tidied and cut to the API limit. REAL LIFE: the button reads "Use my last place: Umoja", not the whole address. REAL LIFE: a first-time shopper has nothing saved, so no shortcut. REAL LIFE: after one delivery, the next order offers the same place. REAL LIFE: an empty box must not wipe a good remembered place. REAL LIFE: private mode blocks storage; the page must still work.

## HOW TO USE THIS WHEN A TEST FAILS

1. Read the failing test name as a sentence.
2. Find its block above and read the REAL LIFE line: that is who is hurt.
3. Decide urgency: money or wrong delivery status = fix now; wording = fix soon.
4. Open the code file named in RELATED FILES and fix the rule, never the test, unless the rule was changed on purpose.

## WHEN SOMETHING GOES WRONG

- A red test means the rule in src/lib/deliveryPlace.js changed. Read the test name, then its REAL LIFE line.
