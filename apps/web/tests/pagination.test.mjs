// =============================================================================
// FILE: apps/web/tests/pagination.test.mjs   (Week 30 Day 5, Batch C1b)
// RELATED FILES: apps/web/src/lib/pagination.js (what it tests), apps/web/docs/tests/pagination.test.md (guide),
//                apps/web/src/components/shared/Pagination.js (the user)
// WHY THIS FILE EXISTS: the page strip and the "Showing" words are plain functions; these tests pin them without a browser.
// WHERE USED: cd apps/web && node --test tests/pagination.test.mjs   Expect: 5 passed.
// WHEN SOMETHING GOES WRONG: read the REAL LIFE line above the failing test.
// =============================================================================

import test from 'node:test';
import assert from 'node:assert/strict';
import { pageWindow, showingText } from '../src/lib/pagination.js';

// REAL LIFE: a shop with one page of products shows just "1", with no strip to confuse her.
test('1. a single page is just [1]', () => {
  assert.deepEqual(pageWindow(1, 1), [1]);
  assert.deepEqual(pageWindow(1, 0), [1]);
});

// REAL LIFE: three pages show every number: "1 2 3".
test('2. a few pages show every number', () => {
  assert.deepEqual(pageWindow(2, 3), [1, 2, 3]);
  assert.deepEqual(pageWindow(1, 4), [1, 2, 3, 4]);
});

// REAL LIFE: on page 8 of 15 the strip reads 1 ... 7 8 9 ... 15, so she can still jump to the ends.
test('3. many pages show the ends, the current page and its neighbours with one gap each side', () => {
  assert.deepEqual(pageWindow(8, 15), [1, 'gap', 7, 8, 9, 'gap', 15]);
  assert.deepEqual(pageWindow(1, 15), [1, 2, 'gap', 15]);
  assert.deepEqual(pageWindow(15, 15), [1, 'gap', 14, 15]);
});

// REAL LIFE: "1 gap 3" looks silly when 2 could simply be shown, so a single skipped number is drawn.
test('4. a gap of exactly one number shows that number instead', () => {
  assert.deepEqual(pageWindow(4, 8), [1, 2, 3, 4, 5, 'gap', 8]);
  assert.deepEqual(pageWindow(5, 7), [1, 'gap', 4, 5, 6, 7]);
});

// REAL LIFE: the small grey line under the list, including an empty shop and a short last page.
test('5. showingText says the range, and "No products" for an empty list', () => {
  assert.equal(showingText(1, 20, 45), 'Showing 1 to 20 of 45');
  assert.equal(showingText(3, 20, 45), 'Showing 41 to 45 of 45');
  assert.equal(showingText(1, 20, 0), 'No products');
  assert.equal(showingText(1, 20, undefined), 'No products');
});
