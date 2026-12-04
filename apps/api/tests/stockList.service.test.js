// =============================================================================
// FILE: apps/api/tests/stockList.service.test.js   (Week 30 Day 5, Batch C1)
// =============================================================================
//
// RELATED FILES
//   Guide:    apps/api/docs/tests/stockList.service.test.md
//   Tests:    apps/api/src/services/stockList.service.js (shapeStockList, the pure part)
//   Siblings: apps/api/tests/stock.routes.test.js (the same rules through the real database)
//
// WHY THIS FILE EXISTS: the Stock list's rules (what counts as low, sold out, the pill numbers, search) are plain functions.
//   Testing them without a database is fast and pinpoints a wrong rule immediately.
// WHY IMPORTANT / DANGER: a wrong rule tells the owner she has stock she does not, or hides a product that needs restocking.
// WHERE USED: cd apps/api && npm test -- stockList.service      Expect: 6 passed.
// WHEN SOMETHING GOES WRONG: see the REAL LIFE line above the failing test.
// =============================================================================

import { shapeStockList, MAX_ITEMS } from '../src/services/stockList.service.js';

// WHAT THIS IS: rows as the database sends them (one row per product and size, A to Z).
const row = (product, name, label, stock, status = 'active') => ({
  product_id: product, name, status, variant_id: `${product}-${label ?? 'plain'}`, option1_value: label, option2_value: null, stock,
});
const ROWS = [
  row('p1', 'Handbag', null, 2),
  row('p2', 'Kitenge dress', 'M', 3),
  row('p2', 'Kitenge dress', 'L', 5),
  row('p3', 'Leather belt', null, 0),
];

describe('shapeStockList', () => {
  // REAL LIFE: a product is judged by its TOTAL across sizes, the same as the Products page: dress M3 + L5 = 8, in stock.
  test('1. a product total is the sum of its sizes and its label comes from the total', () => {
    const { items } = shapeStockList(ROWS);
    expect(items.map((p) => [p.name, p.total, p.stockLabel])).toEqual([
      ['Handbag', 2, 'low'], ['Kitenge dress', 8, 'in_stock'], ['Leather belt', 0, 'sold_out'],
    ]);
  });

  // REAL LIFE: the three pill numbers on the Stock page.
  test('2. the pill numbers count all, low and sold out', () => {
    expect(shapeStockList(ROWS).counts).toEqual({ all: 3, low: 1, out: 1 });
  });

  // REAL LIFE: tapping Running low shows only Handbag; Sold out only the belt.
  test('3. the pills filter the list but never the numbers', () => {
    const low = shapeStockList(ROWS, { filter: 'low' });
    const out = shapeStockList(ROWS, { filter: 'out' });
    expect(low.items.map((p) => p.name)).toEqual(['Handbag']);
    expect(out.items.map((p) => p.name)).toEqual(['Leather belt']);
    expect(low.counts).toEqual({ all: 3, low: 1, out: 1 });
  });

  // REAL LIFE: typing "DRESS" finds Kitenge dress; a % typed by the owner is just text, not a wildcard.
  test('4. search is a case-insensitive contains, and % is plain text', () => {
    expect(shapeStockList(ROWS, { q: 'DRESS' }).items.map((p) => p.name)).toEqual(['Kitenge dress']);
    expect(shapeStockList(ROWS, { q: '%' }).items).toEqual([]);
  });

  // REAL LIFE: each size is shown with its own number and words, so "M is low but L is fine" is visible.
  test('5. every size keeps its own stock and label', () => {
    const dress = shapeStockList(ROWS).items.find((p) => p.name === 'Kitenge dress');
    expect(dress.variants.map((v) => [v.label, v.stock, v.stockLabel])).toEqual([['M', 3, 'low'], ['L', 5, 'in_stock']]);
  });

  // REAL LIFE: a huge shop must not send one giant page; the answer stops at MAX_ITEMS products.
  test('6. the answer is cut at the maximum number of products', () => {
    const many = Array.from({ length: MAX_ITEMS + 5 }, (_, i) => row(`p${i}`, `Item ${String(i).padStart(3, '0')}`, null, 10));
    const { items, counts } = shapeStockList(many);
    expect(items).toHaveLength(MAX_ITEMS);
    expect(counts.all).toBe(MAX_ITEMS + 5);
  });
});
