// FILE: apps/web/tests/deliveryPlace.test.mjs
// RELATED FILES: src/lib/deliveryPlace.js (tested here); docs/tests/deliveryPlace.test.md (guide)
// WHY THIS FILE EXISTS: pins how the last delivery place is remembered on the phone and when the shortcut is offered.
// DANGER: showing the shortcut to a first-time shopper, or a stale place, would confuse people and cost orders.
import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanPlace, shortPlace, saveLastPlace, loadLastPlace, lastPlaceOffer, LAST_PLACE_KEY, PLACE_MAX } from '../src/lib/deliveryPlace.js';

// WHAT THIS IS: a tiny fake of the phone's notebook.
function fakeStore(initial = {}) {
  const data = { ...initial };
  return { getItem: (k) => (k in data ? data[k] : null), setItem: (k, v) => { data[k] = String(v); }, data };
}

// REAL LIFE: messy typing is tidied and cut to the API limit.
test('cleanPlace tidies and cuts', () => {
  assert.equal(cleanPlace('  Umoja,   gate 3 '), 'Umoja, gate 3');
  assert.equal(cleanPlace('x'.repeat(500)).length, PLACE_MAX);
  assert.equal(cleanPlace(null), '');
});
// REAL LIFE: the button reads "Use my last place: Umoja", not the whole address.
test('shortPlace is the first part', () => {
  assert.equal(shortPlace('Umoja, near the market, blue gate'), 'Umoja');
  assert.equal(shortPlace('A'.repeat(60)).length <= 30, true);
  assert.equal(shortPlace(''), '');
});
// REAL LIFE: a first-time shopper has nothing saved, so no shortcut.
test('no offer before anything is saved', () => {
  assert.equal(lastPlaceOffer(fakeStore()), null);
  assert.equal(lastPlaceOffer(null), null);
});
// REAL LIFE: after one delivery, the next order offers the same place.
test('saving then offering works', () => {
  const s = fakeStore();
  assert.equal(saveLastPlace(s, 'Umoja, near the market'), true);
  assert.equal(s.data[LAST_PLACE_KEY], 'Umoja, near the market');
  assert.deepEqual(lastPlaceOffer(s), { place: 'Umoja, near the market', short: 'Umoja' });
});
// REAL LIFE: an empty box must not wipe a good remembered place.
test('empty text saves nothing', () => {
  const s = fakeStore({ [LAST_PLACE_KEY]: 'Umoja' });
  assert.equal(saveLastPlace(s, '   '), false);
  assert.equal(loadLastPlace(s), 'Umoja');
});
// REAL LIFE: private mode blocks storage; the page must still work.
test('a broken store fails soft', () => {
  const broken = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); } };
  assert.equal(saveLastPlace(broken, 'Umoja'), false);
  assert.equal(loadLastPlace(broken), '');
  assert.equal(lastPlaceOffer(broken), null);
});
