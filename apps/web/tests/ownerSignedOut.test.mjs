// FILE: apps/web/tests/ownerSignedOut.test.mjs
// RELATED FILES: src/lib/ownerSignedOut.js (tested here); docs/tests/ownerSignedOut.test.md (guide)
// WHY THIS FILE EXISTS: pins the one rule that decides when the owner is sent to the login page.
// DANGER: treating a server error as "signed out" would log owners out whenever the API hiccups.
// HOW TO USE: cd apps/web && node --test tests/ownerSignedOut.test.mjs
// WHEN SOMETHING GOES WRONG: read the test name as a sentence and fix src/lib/ownerSignedOut.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import { isSignedOutError } from '../src/lib/ownerSignedOut.js';

// REAL LIFE: an expired login (401) sends Amina to the login page.
test('a 401 error means signed out', () => {
  assert.equal(isSignedOutError({ status: 401, message: 'x' }), true);
  const err = new Error('Unauthorized');
  err.status = 401;
  assert.equal(isSignedOutError(err), true);
});

// REAL LIFE: a server hiccup or a lost connection must never log the owner out.
test('other errors are not signed out', () => {
  for (const status of [0, 400, 403, 404, 429, 500, 502]) assert.equal(isSignedOutError({ status }), false, String(status));
  assert.equal(isSignedOutError(new Error('boom')), false);
});

// REAL LIFE: a broken catch block must not crash on null.
test('null, text and numbers are not signed out', () => {
  for (const v of [null, undefined, 'x', 401, true]) assert.equal(isSignedOutError(v), false);
});
