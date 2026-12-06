// =============================================================================
// FILE: apps/web/tests/productsColumns.test.mjs   (Week 30 Day 7, Products page on the shared UI kit)
// RELATED FILES: apps/web/src/lib/productsColumns.js (under test), apps/web/docs/tests/productsColumns.test.md (guide),
//                apps/web/src/components/shared/ColumnHeaderBar.js (draws what is tested)
// WHY THIS FILE EXISTS: the five titles and the five grid tracks must agree.
// WHERE USED: cd apps/web && node --test tests/productsColumns.test.mjs
// WHEN SOMETHING GOES WRONG: read the REAL LIFE line above the failing test.
// =============================================================================

import test from 'node:test';
import assert from 'node:assert/strict';
import { PRODUCTS_GRID, PRODUCTS_COLUMNS } from '../src/lib/productsColumns.js';

// WHAT THIS IS: counts the tracks inside grid-cols-[...] (the pieces separated by underscores outside of minmax(...)).
function tracks(grid) {
  const inside = grid.match(/grid-cols-\[(.*?)\]/)[1];
  return inside.replace(/minmax\([^)]*\)/g, 'M').split('_').filter(Boolean).length;
}

// REAL LIFE: the owner sees five titles; if one is missing PRICE would sit over STOCK.
test('Products list has the five titles in order', () => {
  assert.deepEqual(PRODUCTS_COLUMNS.map((c) => c.label), ['Product', 'Price', 'Stock', 'Shown to buyers', 'Actions']);
});

// REAL LIFE: five titles over four tracks pushes every title one cell out of line.
test('Products grid has one track per title', () => {
  assert.equal(tracks(PRODUCTS_GRID), PRODUCTS_COLUMNS.length);
});

// REAL LIFE: the buttons sit at the right end; the grid shows from sm so phones stack instead.
test('Actions align right and the grid starts at sm', () => {
  assert.equal(PRODUCTS_COLUMNS[PRODUCTS_COLUMNS.length - 1].align, 'right');
  assert.ok(PRODUCTS_GRID.startsWith('sm:grid'));
});
