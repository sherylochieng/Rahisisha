/**
 * FILE: apps/web/tests/textTidy.test.mjs
 * RELATED FILES: apps/web/src/lib/textTidy.js (code under test), apps/web/docs/tests/textTidy.test.md (guide)
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { tidyName, tidyDescription, tidySku } from '../src/lib/textTidy.js';

// REAL LIFE: an owner types a name in capitals; the shop page must not shout.
test('tidyName makes sentence case and squashes spaces', () => {
  assert.equal(tidyName('  LADIES   handbag '), 'Ladies handbag');
});
// REAL LIFE: empty or missing input must never crash the form.
test('tidyName handles empty and missing input', () => {
  assert.equal(tidyName(''), '');
  assert.equal(tidyName(undefined), '');
  assert.equal(tidyName(null), '');
});
// REAL LIFE: a description typed fast in lower case reads properly on the shop page.
test('tidyDescription capitalises each sentence and the word I', () => {
  assert.equal(tidyDescription('nice bag. i love it! really? yes'), 'Nice bag. I love it! Really? Yes');
});
// REAL LIFE: owners press Enter between lines of a description; those lines must stay.
test('tidyDescription keeps new lines', () => {
  assert.equal(tidyDescription('first line\nsecond line'), 'First line\nSecond line');
});
// REAL LIFE: codes on stickers are uppercase, so searches match.
test('tidySku uppercases and trims', () => {
  assert.equal(tidySku(' sku-a1 '), 'SKU-A1');
  assert.equal(tidySku(''), '');
});
