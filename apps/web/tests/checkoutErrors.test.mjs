// =============================================================================
// FILE: apps/web/tests/checkoutErrors.test.mjs   (Week 30 Day 3, Batch 4c-5b)
// WHY: locks lib/checkoutErrors.js (the lines shown when an item is sold out).
// RUN: cd apps/web && npm test        Expect: all tests pass (27 + 5 = 32 in total)
// =============================================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { outOfStockLines, needsShopLink } from '../src/lib/checkoutErrors.js';

test('out_of_stock: one line per product, in the API order', () => {
  const err = { code: 'out_of_stock', details: { a: 'Dress: only 2 left', b: 'Soda: sold out' } };
  assert.deepEqual(outOfStockLines(err), ['Dress: only 2 left', 'Soda: sold out']);
});

test('other errors and odd shapes give no lines (never crash)', () => {
  assert.deepEqual(outOfStockLines({ code: 'items_unavailable', details: { a: 'x' } }), []);
  assert.deepEqual(outOfStockLines({ code: 'out_of_stock' }), []);
  assert.deepEqual(outOfStockLines({ code: 'out_of_stock', details: 'oops' }), []);
  assert.deepEqual(outOfStockLines(null), []);
  assert.deepEqual(outOfStockLines(undefined), []);
});

test('only non-empty text is kept (no numbers, objects or blanks)', () => {
  const err = { code: 'out_of_stock', details: { a: 'Dress: sold out', b: '', c: '   ', d: 5, e: { x: 1 }, f: null } };
  assert.deepEqual(outOfStockLines(err), ['Dress: sold out']);
});

test('at most 30 lines are drawn', () => {
  const details = {};
  for (let i = 0; i < 40; i++) details[`p${i}`] = `Item ${i}: sold out`;
  assert.equal(outOfStockLines({ code: 'out_of_stock', details }).length, 30);
});

test('the shop link appears for both "fix your basket" errors only', () => {
  assert.equal(needsShopLink({ code: 'out_of_stock' }), true);
  assert.equal(needsShopLink({ code: 'items_unavailable' }), true);
  assert.equal(needsShopLink({ code: 'too_many_attempts' }), false);
  assert.equal(needsShopLink(null), false);
});
