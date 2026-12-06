// =============================================================================
// FILE: apps/web/tests/stockColumns.test.mjs   (Week 30 Day 5, shared UI kit v1)
// RELATED FILES: apps/web/src/lib/stockColumns.js (what it tests), apps/web/docs/tests/stockColumns.test.md (guide),
//                apps/web/src/components/shared/ColumnHeaderBar.js and apps/web/src/components/owner/StockRow.js (the users)
// WHY THIS FILE EXISTS: the title bar and the rows share one grid; if the number of titles and grid columns differ, every title sits over the wrong cell.
// WHERE USED: cd apps/web && node --test tests/stockColumns.test.mjs
// WHEN SOMETHING GOES WRONG: read the REAL LIFE line above the failing test.
// =============================================================================

import test from 'node:test';
import assert from 'node:assert/strict';
import { STOCK_GRID, STOCK_COLUMNS } from '../src/lib/stockColumns.js';

// REAL LIFE: "ITEM CATEGORY STOCK STATUS ADDED ACTIONS" must each sit over its own cell.
test('1. there is one title for every grid column', () => {
  const template = STOCK_GRID.match(/sm:grid-cols-\[([^\]]+)\]/);
  assert.ok(template, 'the grid has no column template');
  const columns = template[1].split('_');
  assert.equal(columns.length, STOCK_COLUMNS.length);
  assert.deepEqual(STOCK_COLUMNS.map((c) => c.label), ['Item', 'Category', 'Stock', 'Status', 'Added', 'Actions']);
});

// REAL LIFE: Tailwind only builds a class it can read in full; the grid must be one plain string.
test('2. the grid is one complete class string that starts at the sm breakpoint', () => {
  assert.equal(typeof STOCK_GRID, 'string');
  assert.ok(!STOCK_GRID.includes('${'));
  assert.match(STOCK_GRID, /^sm:grid /);
  assert.ok(STOCK_GRID.includes('184px'), 'the two 88px buttons and their gap need 184px');
});

// REAL LIFE: the Actions title sits over the buttons, which are on the right.
test('3. only the last title is right-aligned and every title has a unique key', () => {
  assert.equal(STOCK_COLUMNS[STOCK_COLUMNS.length - 1].align, 'right');
  assert.equal(STOCK_COLUMNS.filter((c) => c.align).length, 1);
  assert.equal(new Set(STOCK_COLUMNS.map((c) => c.key)).size, STOCK_COLUMNS.length);
});
