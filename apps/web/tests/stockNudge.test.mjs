// =============================================================================
// FILE: apps/web/tests/stockNudge.test.mjs   (Week 30 Day 5, Product form revamp)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/tests/stockNudge.test.md ... its guide
//   apps/web/src/lib/stockNudge.js ........... the file under test
//
// WHY THIS FILE EXISTS
//   Proves when the form asks 'Is this one really just one thing?'.
// WHY IMPORTANT
//   Without the nudge a dress can be sold with no sizes by one wrong tap.
// DANGER
//   Pure functions only: no network, no React. Imports end in .js so plain node --test can load them.
// HOW TO USE
//   cd apps/web && node --test tests/stockNudge.test.mjs
// WHEN A TEST FAILS
//   Read the test name as a sentence, find its REAL LIFE line, fix the lib file (not the test) unless the rule changed on purpose.
// SYSTEM DESIGN
//   Test layer for a lib file (functional core). Plain node --test.
// REUSE IN FUTURE PROJECTS
//   Copy the shape: one input object in, one plain answer out, one REAL LIFE line above each test.
// =============================================================================

import test from 'node:test';
import assert from 'node:assert/strict';

import { needsSizeNudge, nudgePending } from '../src/lib/stockNudge.js';

// REAL LIFE: a dress category or name should trigger the question.
test('fashion words in the category or the name need the nudge', () => {
  assert.equal(needsSizeNudge({ categoryName: "Women's fashion", productName: 'Tote' }), true);
  assert.equal(needsSizeNudge({ categoryName: '', productName: 'Kitenge dress' }), true);
  assert.equal(needsSizeNudge({ productName: 'Leather SANDALS' }), true);
});
// REAL LIFE: a tote bag or shortbread must not be questioned.
test('non-sized products do not need the nudge', () => {
  assert.equal(needsSizeNudge({ categoryName: 'Bags', productName: 'Tote bag' }), false);
  assert.equal(needsSizeNudge({ productName: 'Shortbread' }), false);
});
// REAL LIFE: she has not answered Question 1 yet, so it is too early to nag.
test('nudge waits until the first question is answered', () => {
  assert.equal(nudgePending({ stockAnswered: false, hasOptions: false, nudge: null, productName: 'dress' }), false);
});
// REAL LIFE: she chose "One kind only" for a dress.
test('nudge is pending for "One kind only" on a fashion product', () => {
  assert.equal(nudgePending({ stockAnswered: true, hasOptions: false, nudge: null, productName: 'dress' }), true);
});
// REAL LIFE: she confirmed "Yes, just one thing".
test('nudge stops once she answers yes', () => {
  assert.equal(nudgePending({ stockAnswered: true, hasOptions: false, nudge: 'yes', productName: 'dress' }), false);
});
// REAL LIFE: she chose "Different choices": nothing to ask.
test('nudge is not pending when the product has choices', () => {
  assert.equal(nudgePending({ stockAnswered: true, hasOptions: true, nudge: null, productName: 'dress' }), false);
});
