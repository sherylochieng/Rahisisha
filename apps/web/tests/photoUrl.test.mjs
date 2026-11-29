// =============================================================================
// FILE: apps/web/tests/photoUrl.test.mjs   (Week 30 Day 3, Feature 3: product photos)
// =============================================================================
//
// WHY THIS FILE EXISTS
//   Locks src/lib/photoUrl.js, the helper that asks Cloudinary for a smaller copy of a photo
//   (so cards do not download a 4 MB picture).
//
// WHY IMPORTANT
//   If this helper breaks, either every photo downloads at full size (slow pages, wasted
//   mobile data) or, worse, an address gets damaged and photos stop showing.
//
// DANGER
//   The expected addresses below are the exact Cloudinary shape. If Cloudinary changes its
//   address format, these tests (and the helper) must be updated together.
//
// WHAT IT SOLVES
//   Proof that: the instruction goes in the right place, other addresses are untouched, nothing
//   is added twice, and "no photo" stays "no photo".
//
// SYSTEM DESIGN PRINCIPLE
//   Small pure function, small exact tests.
//
// RULES
//   1. No network. 2. One idea per test.
//
// PRACTICAL EXAMPLE
//   Test 2: the original address of Mama Njeri's dress becomes the same address with
//   "c_limit,w_600,q_auto,f_auto/" after "/image/upload/".
//
// WHERE USED
//   cd apps/web && npm test
//
// HOW TO USE
//   cd apps/web && npm test        Expect: all tests pass (57 in total: 32 old + 17 photoRules + 8 here)
// =============================================================================

import test from 'node:test';
import assert from 'node:assert/strict';
import { photoUrl, PHOTO_SIZES } from '../src/lib/photoUrl.js';

const ORIGINAL =
  'https://res.cloudinary.com/demo/image/upload/v1/rahisisha/abc/dress.jpg';

// 1. The three agreed sizes exist and none of them crops.
test('there are three sizes and none of them crops', () => {
  assert.deepEqual(Object.keys(PHOTO_SIZES).sort(), ['card', 'medium', 'thumb']);
  for (const value of Object.values(PHOTO_SIZES)) {
    assert.match(value, /^c_limit,w_\d+,q_auto,f_auto$/);
  }
});

// 2. The instruction goes right after /image/upload/ and the rest of the address is untouched.
test('card size is added after /image/upload/', () => {
  assert.equal(
    photoUrl(ORIGINAL, 'card'),
    'https://res.cloudinary.com/demo/image/upload/c_limit,w_600,q_auto,f_auto/v1/rahisisha/abc/dress.jpg'
  );
});

// 3. Each size asks for a different width.
test('thumb is smaller than card and card is smaller than medium', () => {
  const width = (u) => Number(u.match(/w_(\d+)/)[1]);
  assert.ok(width(photoUrl(ORIGINAL, 'thumb')) < width(photoUrl(ORIGINAL, 'card')));
  assert.ok(width(photoUrl(ORIGINAL, 'card')) < width(photoUrl(ORIGINAL, 'medium')));
});

// 4. Card is the default.
test('the default size is card', () => {
  assert.equal(photoUrl(ORIGINAL), photoUrl(ORIGINAL, 'card'));
});

// 5. Asking twice for the same size does not stack the instruction.
test('asking twice for the same size changes nothing the second time', () => {
  const once = photoUrl(ORIGINAL, 'card');
  assert.equal(photoUrl(once, 'card'), once);
});

// 6. Not a Cloudinary-style address: returned exactly as given.
test('other addresses are left alone', () => {
  assert.equal(photoUrl('https://example.com/a.jpg', 'card'), 'https://example.com/a.jpg');
});

// 7. No photo stays no photo (a screen can call it blindly).
test('null, empty and non-text values come back unchanged', () => {
  assert.equal(photoUrl(null), null);
  assert.equal(photoUrl(undefined), undefined);
  assert.equal(photoUrl(''), '');
  assert.equal(photoUrl(42), 42);
});

// 8. An unknown size name never damages the address.
test('an unknown size returns the original address', () => {
  assert.equal(photoUrl(ORIGINAL, 'huge'), ORIGINAL);
});
