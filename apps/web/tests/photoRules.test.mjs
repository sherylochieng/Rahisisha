// =============================================================================
// FILE: apps/web/tests/photoRules.test.mjs   (Week 30 Day 3, Feature 3: product photos)
// =============================================================================
//
// WHY THIS FILE EXISTS
//   Locks the rules in src/lib/photoRules.js: at most 3 photos, the first is the cover, how a
//   photo is added, removed and made the cover, the sentence "2 of 3 photos added", and the
//   plain words shown when a save fails.
//
// WHY IMPORTANT
//   The owner's photo box depends on these rules. If someone changes one by accident (for
//   example the limit, or which photo becomes the cover), the shop window would show the wrong
//   picture. These tests fail first.
//
// DANGER
//   MAX_PHOTOS here must match the API (PRODUCT_PHOTO_MAX = 3). Test 1 fails the moment one
//   side is changed without the other being noticed.
//
// WHAT IT SOLVES
//   Proof, in about a second and with no browser, that the photo list logic is right.
//
// SYSTEM DESIGN PRINCIPLE
//   Functional core: pure functions are the cheapest thing to test. The screen that uses them
//   is thin and is checked by looking at it.
//
// RULES
//   1. No network, no React, no timers. Plain Node (node:test).
//   2. One idea per test.
//   3. A function must never change the list it was given (test 12).
//
// PRACTICAL EXAMPLE
//   Test 6: Mama Njeri has [front, back, side] and taps "Make cover" on "side". The list becomes
//   [side, front, back].
//
// WHERE USED
//   cd apps/web && npm test
//
// TRADEOFFS
//   + Instant and exact. - Does not prove how the box looks (that is checked on screen).
//
// HOW TO USE
//   cd apps/web && npm test        Expect: all tests pass (32 old + 17 here + 8 in photoUrl = 57 in total)
// =============================================================================

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_PHOTOS,
  slotsLeft,
  canAddMore,
  addPhotos,
  removePhoto,
  makeCover,
  countText,
  samePhotos,
  photosFromApi,
  photosToBody,
  photoErrorText,
} from '../src/lib/photoRules.js';

// 1. The limit. (Must equal PRODUCT_PHOTO_MAX in the API.)
test('the limit is 3 photos', () => {
  assert.equal(MAX_PHOTOS, 3);
});

// 2. How many hooks are free.
test('slotsLeft and canAddMore follow the number of photos', () => {
  assert.equal(slotsLeft([]), 3);
  assert.equal(slotsLeft(['a']), 2);
  assert.equal(slotsLeft(['a', 'b', 'c']), 0);
  assert.equal(canAddMore(['a', 'b']), true);
  assert.equal(canAddMore(['a', 'b', 'c']), false);
});

// 3. Photos are added to the end, in order.
test('addPhotos puts new photos at the end', () => {
  const r = addPhotos(['a'], ['b', 'c']);
  assert.deepEqual(r.photos, ['a', 'b', 'c']);
  assert.equal(r.added, 2);
  assert.equal(r.skipped, 0);
});

// 4. The board is full: extra photos are dropped and counted, never added.
test('addPhotos stops at 3 and reports what did not fit', () => {
  const r = addPhotos(['a', 'b'], ['c', 'd', 'e']);
  assert.deepEqual(r.photos, ['a', 'b', 'c']);
  assert.equal(r.added, 1);
  assert.equal(r.skipped, 2);
});

// 5. The same photo is never in the list twice.
test('addPhotos skips an address that is already there', () => {
  const r = addPhotos(['a', 'b'], ['b', 'c']);
  assert.deepEqual(r.photos, ['a', 'b', 'c']);
  assert.equal(r.skipped, 1);
});

// 6. Make cover moves one photo to the front, the others keep their order.
test('makeCover moves the chosen photo to the front', () => {
  assert.deepEqual(makeCover(['front', 'back', 'side'], 2), ['side', 'front', 'back']);
  assert.deepEqual(makeCover(['front', 'back', 'side'], 1), ['back', 'front', 'side']);
});

// 7. Making the cover photo the cover (or a place that does not exist) changes nothing.
test('makeCover on the first photo or a bad place changes nothing', () => {
  assert.deepEqual(makeCover(['a', 'b'], 0), ['a', 'b']);
  assert.deepEqual(makeCover(['a', 'b'], 5), ['a', 'b']);
  assert.deepEqual(makeCover(['a', 'b'], -1), ['a', 'b']);
});

// 8. Removing the cover makes the next photo the cover (it moves to the front).
test('removePhoto takes one out and the next one becomes the cover', () => {
  assert.deepEqual(removePhoto(['a', 'b', 'c'], 0), ['b', 'c']);
  assert.deepEqual(removePhoto(['a', 'b', 'c'], 2), ['a', 'b']);
});

// 9. A place that does not exist is ignored.
test('removePhoto with a bad place changes nothing', () => {
  assert.deepEqual(removePhoto(['a'], 3), ['a']);
  assert.deepEqual(removePhoto(['a'], -1), ['a']);
});

// 10. The sentence under the photo box.
test('countText says how many photos are added', () => {
  assert.equal(countText([]), '0 of 3 photos added');
  assert.equal(countText(['a', 'b']), '2 of 3 photos added');
  assert.equal(countText(['a', 'b', 'c']), '3 of 3 photos added');
});

// 11. Same list in the same order = nothing to save.
test('samePhotos compares the order too', () => {
  assert.equal(samePhotos(['a', 'b'], ['a', 'b']), true);
  assert.equal(samePhotos(['a', 'b'], ['b', 'a']), false);
  assert.equal(samePhotos(['a'], ['a', 'b']), false);
  assert.equal(samePhotos([], []), true);
});

// 12. No function changes the list it was given.
test('no function changes the list it receives', () => {
  const list = ['a', 'b', 'c'];
  addPhotos(list, ['d']);
  removePhoto(list, 0);
  makeCover(list, 2);
  assert.deepEqual(list, ['a', 'b', 'c']);
});

// 13. The API answer becomes a plain list of addresses, sorted by position.
test('photosFromApi returns the addresses in position order', () => {
  const data = { photos: [
    { id: '2', url: 'back', position: 1 },
    { id: '1', url: 'front', position: 0 },
  ] };
  assert.deepEqual(photosFromApi(data), ['front', 'back']);
});

// 14. Odd answers never crash the page.
test('photosFromApi copes with odd answers', () => {
  assert.deepEqual(photosFromApi(null), []);
  assert.deepEqual(photosFromApi({}), []);
  assert.deepEqual(photosFromApi({ photos: 'x' }), []);
  assert.deepEqual(photosFromApi({ photos: [{ url: 5, position: 0 }] }), []);
});

// 15. What is sent to the API.
test('photosToBody wraps the list for the API', () => {
  const list = ['a', 'b'];
  const body = photosToBody(list);
  assert.deepEqual(body, { photos: ['a', 'b'] });
  assert.notEqual(body.photos, list); // a copy, not the same array
});

// 16. Known API reasons become friendly sentences.
test('photoErrorText turns the API reasons into plain words', () => {
  assert.match(photoErrorText({ details: { photos: 'You can add up to 3 photos' } }), /up to 3 photos/);
  assert.match(photoErrorText({ details: { photos: 'Not a photo uploaded by this shop' } }), /could not be used/);
  assert.match(photoErrorText({ details: { photos: 'The same photo is in the list twice' } }), /twice/);
});

// 17. Anything else keeps the server's message, or a safe default.
test('photoErrorText falls back to the message, then to a default', () => {
  assert.equal(photoErrorText({ message: 'Server is busy' }), 'Server is busy');
  assert.equal(photoErrorText(null), 'We could not save the photos. Please try again.');
});
