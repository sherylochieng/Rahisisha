// =============================================================================
// FILE: apps/web/tests/productsMobileLayout.test.mjs   (Week 30 Day 7, Products page on the shared UI kit)
// RELATED FILES: apps/web/docs/tests/productsMobileLayout.test.md (guide), apps/web/src/components/owner/ProductRow.js and
//                ProductsToolbar.js (guarded), apps/web/tests/stockMobileLayout.test.mjs (the Stock page twin)
// WHY THIS FILE EXISTS: the Products row and toolbar break only on a phone, so no other test would notice.
// WHERE USED: cd apps/web && node --test tests/productsMobileLayout.test.mjs
// WHEN SOMETHING GOES WRONG: read the REAL LIFE line above the failing test, put the class back, look at the page at 360px.
// =============================================================================
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// WHAT THIS IS: reads a source file as text; the same file the phone runs.
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

// REAL LIFE: without w-full the product name is squeezed to one letter wide and the buttons squash beside the switches.
test('ProductRow gives the name cell and the buttons their own line on a phone', () => {
  const source = read('src/components/owner/ProductRow.js');
  assert.ok(source.includes('flex w-full min-w-0 items-center gap-2 sm:w-auto'), 'name cell lost w-full sm:w-auto');
  assert.ok(source.includes('flex w-full shrink-0 items-center gap-2 sm:w-auto sm:justify-end'), 'buttons lost w-full');
  assert.ok(source.includes('PRODUCTS_GRID'), 'row no longer uses the shared grid');
});

// REAL LIFE: without the wrapper the search box hides under the category picker on a phone.
test('ProductsToolbar gives the search box its own full line on a phone', () => {
  const source = read('src/components/owner/ProductsToolbar.js');
  assert.ok(source.includes('flex w-full min-w-0 sm:w-auto sm:flex-1'), 'search wrapper lost w-full');
});

// REAL LIFE: the page must use the shared title bar and grid, or titles drift away from the rows.
test('Products page draws the shared title bar with the shared grid', () => {
  const source = read('src/app/(authed)/products/page.js');
  assert.ok(source.includes('<ColumnHeaderBar columns={PRODUCTS_COLUMNS} gridClass={PRODUCTS_GRID} />'));
});
