// =============================================================================
// FILE: apps/web/tests/productStockPanel.test.mjs   (Week 30 Day 7, Products page on the shared UI kit)
// RELATED FILES: apps/web/src/lib/productStockPanel.js (under test), apps/web/docs/tests/productStockPanel.test.md (guide),
//                apps/web/src/hooks/useProductVariants.js (uses the rule)
// WHY THIS FILE EXISTS: how a size is named and whether a product is counted must stay right.
// WHERE USED: cd apps/web && node --test tests/productStockPanel.test.mjs
// WHEN SOMETHING GOES WRONG: read the REAL LIFE line above the failing test.
// =============================================================================

import test from 'node:test';
import assert from 'node:assert/strict';
import { panelVariants, isCounted } from '../src/lib/productStockPanel.js';

// WHAT THIS IS: the shape the API sends for a product with two option words (Size and Colour).
const SET = { variants: [{ id: 'a', option1_value: 'M', option2_value: 'Red', stock: 3 }, { id: 'b', option1_value: 'L', option2_value: null, stock: '5' }] };

// REAL LIFE: the owner must see "M / Red" and "L" so stock goes to the right size.
test('panelVariants names each size from its option words', () => {
  assert.deepEqual(panelVariants(SET), [{ id: 'a', label: 'M / Red', stock: 3 }, { id: 'b', label: 'L', stock: 5 }]);
});

// REAL LIFE: a plain product (no sizes) has one unnamed row; the panel then says "Stock (n)".
test('a product without size words gets an empty label', () => {
  assert.deepEqual(panelVariants({ variants: [{ id: 'x', option1_value: null, option2_value: null, stock: 7 }] }), [{ id: 'x', label: '', stock: 7 }]);
});

// REAL LIFE: a failed or odd answer must not crash the page.
test('a missing or odd answer gives an empty list', () => {
  assert.deepEqual(panelVariants(null), []);
  assert.deepEqual(panelVariants({}), []);
  assert.deepEqual(panelVariants({ variants: 'nope' }), []);
});

// REAL LIFE: only a product with no size rows needs the first count; counting twice is refused by the API.
test('isCounted is true only when there is at least one size row', () => {
  assert.equal(isCounted([]), false);
  assert.equal(isCounted(panelVariants(SET)), true);
  assert.equal(isCounted(undefined), false);
});
