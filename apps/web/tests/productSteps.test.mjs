// =============================================================================
// FILE: apps/web/tests/productSteps.test.mjs   (Week 30 Day 5, Product form revamp)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/tests/productSteps.test.md ... its guide
//   apps/web/src/lib/productSteps.js ........... the file under test
//
// WHY THIS FILE EXISTS
//   Proves the tracker colours, the red words and the folded-card summaries.
// WHY IMPORTANT
//   A wrong dot tells the owner her form is fine when it is not.
// DANGER
//   Pure functions only: no network, no React. Imports end in .js so plain node --test can load them.
// HOW TO USE
//   cd apps/web && node --test tests/productSteps.test.mjs
// WHEN A TEST FAILS
//   Read the test name as a sentence, find its REAL LIFE line, fix the lib file (not the test) unless the rule changed on purpose.
// SYSTEM DESIGN
//   Test layer for a lib file (functional core). Plain node --test.
// REUSE IN FUTURE PROJECTS
//   Copy the shape: one input object in, one plain answer out, one REAL LIFE line above each test.
// =============================================================================

import test from 'node:test';
import assert from 'node:assert/strict';

import { stepProblems, stepStates, summaryFor, stockSummary, TRACKER_STEPS } from '../src/lib/productSteps.js';
import { emptySizes } from '../src/lib/sizesTable.js';

// WHAT THIS IS: a form that is fine, so each test changes only the field it is about.
const fine = { name: 'Dress', price: '1800', stockAnswered: true, nudgePending: false, sizesOk: true };

// REAL LIFE: Amina leaves the price empty. The tracker must say exactly that.
test('stepProblems says "price missing" for an empty price', () => {
  assert.equal(stepProblems({ ...fine, price: '' })[2], 'price missing');
});
// REAL LIFE: she typed letters in the price box: different advice from "missing".
test('stepProblems says "price not valid" for a typed but wrong price', () => {
  assert.equal(stepProblems({ ...fine, price: 'abc' })[2], 'price not valid');
});
// REAL LIFE: both boxes empty on a brand new form.
test('stepProblems names both when name and price are empty', () => {
  assert.equal(stepProblems({ ...fine, name: '', price: '' })[2], 'name and price missing');
});
// REAL LIFE: a healthy form must never show red.
test('stepProblems returns null for a fine form', () => {
  assert.deepEqual(stepProblems(fine), { 2: null, 3: null });
});
// REAL LIFE: she never answered the first stock question.
test('stepProblems asks for the first stock answer', () => {
  assert.equal(stepProblems({ ...fine, stockAnswered: false })[3], 'choose an answer');
});
// REAL LIFE: she picked "One kind only" for a dress and has not confirmed.
test('stepProblems asks to answer the nudge question', () => {
  assert.equal(stepProblems({ ...fine, nudgePending: true })[3], 'answer the question');
});
// REAL LIFE: a size row has a bad number.
test('stepProblems flags invalid sizes', () => {
  assert.equal(stepProblems({ ...fine, sizesOk: false })[3], 'check the sizes');
});

// REAL LIFE: the dot she is on is never red, so she is not scolded mid-typing.
test('stepStates: the current step is "current" even with a problem', () => {
  const s = stepStates({ current: 2, furthest: 2, problems: { 2: 'price missing' } });
  assert.equal(s[1].state, 'current');
});
// REAL LIFE: she moved on with the price empty: About turns red with words.
test('stepStates: a step left behind with a problem is "problem" with a note', () => {
  const s = stepStates({ current: 4, furthest: 4, problems: { 2: 'price missing' } });
  assert.equal(s[1].state, 'problem');
  assert.equal(s[1].note, 'About: price missing');
});
// REAL LIFE: Add stock reads "Add stock: ..." (not "Stock:").
test('stepStates: the stock note says "Add stock"', () => {
  const s = stepStates({ current: 5, furthest: 5, problems: { 3: 'choose an answer' } });
  assert.equal(s[2].note, 'Add stock: choose an answer');
});
// REAL LIFE: steps she passed and filled in get ticks.
test('stepStates: a left-behind fine step is "done"', () => {
  const s = stepStates({ current: 3, furthest: 3, problems: {} });
  assert.deepEqual(s.map((x) => x.state), ['done', 'done', 'current', 'todo', 'todo']);
});
// REAL LIFE: she has not reached step 4, so it can never be red.
test('stepStates: a step not reached is never red', () => {
  const s = stepStates({ current: 1, furthest: 1, problems: { 3: 'choose an answer' } });
  assert.equal(s[2].state, 'todo');
});
// REAL LIFE: she went to step 5 then back to 2: steps up to 5 stay marked as visited.
test('stepStates: going back keeps later steps as visited', () => {
  const s = stepStates({ current: 2, furthest: 5, problems: {} });
  assert.deepEqual(s.map((x) => x.state), ['done', 'current', 'done', 'done', 'todo']);
});
test('there are five tracker steps numbered 1 to 5', () => {
  assert.deepEqual(TRACKER_STEPS.map((s) => s.n), [1, 2, 3, 4, 5]);
});

// REAL LIFE: the folded card repeats what she typed.
test('summaryFor step 2 repeats name, price and category', () => {
  assert.equal(summaryFor(2, { name: ' Kitenge dress ', price: '1800', categoryName: 'Dresses' }), 'Kitenge dress · KES 1800 · Dresses');
});
test('summaryFor step 1 counts photos', () => {
  assert.equal(summaryFor(1, { photosCount: 1 }), '1 photo added');
  assert.equal(summaryFor(1, { photosCount: 0 }), 'No photo yet');
});
// REAL LIFE: a plain product shows its single number.
test('stockSummary for a plain product and for one with choices', () => {
  assert.equal(stockSummary({ ...emptySizes(), plainStock: '12' }), '12 in stock');
  assert.equal(stockSummary(emptySizes()), 'Not counted yet');
  const withRows = { ...emptySizes(), hasOptions: true, rows: [{ stock: '3' }, { stock: '5' }] };
  assert.equal(stockSummary(withRows), 'Has choices · 2 rows · 8 in stock');
});
test('summaryFor step 4 uses the visibility words', () => {
  assert.equal(summaryFor(4, { status: 'active', listInMarketplace: true }), 'Shop link and marketplace');
});
