// =============================================================================
// FILE: apps/web/tests/readyChecklist.test.mjs   (Week 30 Day 5, Product form revamp)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/tests/readyChecklist.test.md ... its guide
//   apps/web/src/lib/readyChecklist.js ........... the file under test
//
// WHY THIS FILE EXISTS
//   Proves the Ready to add? list: ticks, warnings, the step to jump to and the marketplace words.
// WHY IMPORTANT
//   A missing photo or category is only learnt about later if this list is wrong.
// DANGER
//   Pure functions only: no network, no React. Imports end in .js so plain node --test can load them.
// HOW TO USE
//   cd apps/web && node --test tests/readyChecklist.test.mjs
// WHEN A TEST FAILS
//   Read the test name as a sentence, find its REAL LIFE line, fix the lib file (not the test) unless the rule changed on purpose.
// SYSTEM DESIGN
//   Test layer for a lib file (functional core). Plain node --test.
// REUSE IN FUTURE PROJECTS
//   Copy the shape: one input object in, one plain answer out, one REAL LIFE line above each test.
// =============================================================================

import test from 'node:test';
import assert from 'node:assert/strict';

import { readyChecklist } from '../src/lib/readyChecklist.js';

// WHAT THIS IS: a complete product; each test breaks one thing.
const full = { photosCount: 2, nameOk: true, priceOk: true, categoryId: 'c1', categoryName: 'Dresses', stockAnswered: true, nudgeIsPending: false, sizesOk: true, hasStock: true, shopOn: true, marketplaceOn: true };

// REAL LIFE: a perfect product gets five ticks and a happy line.
test('a complete product has no issues', () => {
  const r = readyChecklist(full);
  assert.equal(r.issues, 0);
  assert.equal(r.line, 'Everything is in place.');
  assert.equal(r.items.length, 5);
});
// REAL LIFE: no photo, and it tells her the photo jump is step 1.
test('missing photo warns and points at step 1', () => {
  const item = readyChecklist({ ...full, photosCount: 0 }).items[0];
  assert.equal(item.ok, false);
  assert.equal(item.note, 'No photo yet (needed for the marketplace)');
  assert.equal(item.fixStep, 1);
});
// REAL LIFE: category not chosen.
test('missing category warns and points at step 2', () => {
  const item = readyChecklist({ ...full, categoryId: '' }).items[2];
  assert.equal(item.ok, false);
  assert.equal(item.fixStep, 2);
});
// REAL LIFE: stock not counted: allowed, but warned.
test('uncounted stock is a warning, not an error', () => {
  const item = readyChecklist({ ...full, hasStock: false }).items[3];
  assert.equal(item.ok, false);
  assert.match(item.note, /Not counted/);
});
// REAL LIFE: the first stock question was skipped.
test('unanswered first stock question points at step 3', () => {
  const item = readyChecklist({ ...full, stockAnswered: false }).items[3];
  assert.equal(item.ok, false);
  assert.equal(item.fixStep, 3);
});
// REAL LIFE: marketplace on but no photo: say what it still needs.
test('marketplace on with missing needs explains what is missing', () => {
  const item = readyChecklist({ ...full, photosCount: 0 }).items[4];
  assert.equal(item.ok, false);
  assert.equal(item.note, 'Marketplace still needs a photo');
});
// REAL LIFE: draft is deliberate but shown as something to look at.
test('shop link off says draft', () => {
  const item = readyChecklist({ ...full, shopOn: false, marketplaceOn: false }).items[4];
  assert.equal(item.note, 'Draft, only you can see it');
  assert.equal(item.ok, false);
});
// REAL LIFE: the sentence counts the orange lines.
test('the line counts things to look at', () => {
  assert.equal(readyChecklist({ ...full, photosCount: 0, marketplaceOn: false }).line, '1 thing to look at. You can still add it.');
  assert.equal(readyChecklist({ ...full, photosCount: 0, categoryId: '', marketplaceOn: false }).line, '2 things to look at. You can still add it.');
});
