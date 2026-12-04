// =============================================================================
// FILE: apps/api/tests/stockList.service.test.js   (Week 30 Day 5, Batch C1; list version 2 in Batch C1b)
// =============================================================================
//
// RELATED FILES
//   Guide:    apps/api/docs/tests/stockList.service.test.md
//   Tests:    apps/api/src/services/stockList.service.js (shapeStockList, the pure rules)
//   Siblings: apps/api/tests/stock.routes.test.js, apps/api/tests/stock.list.routes.test.js (the same rules through the real API)
//
// WHY THIS FILE EXISTS: proves every rule of the Stock list with no database: totals, labels, pills, Not counted products,
//   categories, search, the five sorts and paging.
// WHY IMPORTANT / DANGER: the list tells the owner what to restock. A wrong total, a wrong sort or a hidden product sends her to
//   the wrong shelf.
// SYSTEM DESIGN: test layer, pure. rows in, answer out; no HTTP and no Postgres.
// WHERE USED: cd apps/api && npm test -- stockList.service      Expect: 14 passed.
// HOW TO USE: each test reads like a sentence; REAL LIFE above it says who is hurt if it fails.
// REUSE IN FUTURE PROJECTS: keep the row() helper, change the columns; test every rule with a tiny table of rows.
// WHEN SOMETHING GOES WRONG
//   - Tests 1 to 5 fail: totals, labels or pills changed (the shared rule is in utils/stockLabel.js).
//   - Tests 7 to 9 fail: Not counted, category or search rules changed.
//   - Tests 10 to 14 fail: sort or paging rules changed.
// =============================================================================

import { shapeStockList, PAGE_SIZE } from '../src/services/stockList.service.js';

// WHAT THIS IS: one database row (a product and one of its sizes) as readStockList sends it. A product with no sizes has
//   label === undefined and stock === undefined: its variant fields come back null.
const row = (product, name, label, stock, extra = {}) => ({
  product_id: product,
  name,
  sku: null,
  status: 'active',
  image_url: null,
  created_at: '2026-12-01T10:00:00Z',
  category_slug: null,
  category_name: null,
  last_added_at: null,
  variant_id: stock === undefined ? null : `${product}-${label ?? 'plain'}`,
  option1_value: label ?? null,
  option2_value: null,
  stock: stock ?? null,
  ...extra,
});

// WHAT THIS IS: a small shop: a handbag (2, low), a dress with two sizes (3 + 5 = 8), a belt (0, sold out) and oil never counted.
const ROWS = [
  row('p1', 'Handbag', null, 2, { sku: 'BAG-001', category_slug: 'womens-fashion', category_name: "Women's fashion", created_at: '2026-12-02T10:00:00Z', last_added_at: '2026-12-03T08:00:00Z' }),
  row('p2', 'Kitenge dress', 'M', 3, { category_slug: 'womens-fashion', category_name: "Women's fashion", created_at: '2026-12-03T10:00:00Z' }),
  row('p2', 'Kitenge dress', 'L', 5, { category_slug: 'womens-fashion', category_name: "Women's fashion", created_at: '2026-12-03T10:00:00Z' }),
  row('p3', 'Leather belt', null, 0, { category_slug: 'mens-fashion', category_name: "Men's fashion", created_at: '2026-11-20T10:00:00Z', last_added_at: '2026-12-01T08:00:00Z' }),
  row('p4', 'Cooking oil', undefined, undefined, { sku: 'OIL-010', created_at: '2026-11-25T10:00:00Z' }),
];
const names = (answer) => answer.items.map((p) => p.name);

describe('shapeStockList', () => {
  // REAL LIFE: a product is judged by its TOTAL across sizes, the same as the Products page: dress M3 + L5 = 8, in stock.
  test('1. a product total is the sum of its sizes and its label comes from the total', () => {
    const { items } = shapeStockList(ROWS, { sort: 'name' });
    expect(items.map((p) => [p.name, p.total, p.stockLabel])).toEqual([
      ['Cooking oil', null, 'not_counted'], ['Handbag', 2, 'low'], ['Kitenge dress', 8, 'in_stock'], ['Leather belt', 0, 'sold_out'],
    ]);
  });

  // REAL LIFE: the four pill numbers on the Stock page.
  test('2. the pill numbers count all, low, sold out and not counted', () => {
    expect(shapeStockList(ROWS).counts).toEqual({ all: 4, low: 1, out: 1, notCounted: 1 });
  });

  // REAL LIFE: tapping Running low shows only Handbag; Sold out only the belt; Not counted only the oil.
  test('3. the pills filter the list but never the numbers', () => {
    expect(names(shapeStockList(ROWS, { filter: 'low' }))).toEqual(['Handbag']);
    expect(names(shapeStockList(ROWS, { filter: 'out' }))).toEqual(['Leather belt']);
    expect(names(shapeStockList(ROWS, { filter: 'uncounted' }))).toEqual(['Cooking oil']);
    expect(shapeStockList(ROWS, { filter: 'low' }).counts).toEqual({ all: 4, low: 1, out: 1, notCounted: 1 });
  });

  // REAL LIFE: each size is shown with its own number and words, so "M is low but L is fine" is visible.
  test('4. every size keeps its own stock and label', () => {
    const dress = shapeStockList(ROWS).items.find((p) => p.name === 'Kitenge dress');
    expect(dress.variants.map((v) => [v.label, v.stock, v.stockLabel])).toEqual([['M', 3, 'low'], ['L', 5, 'in_stock']]);
  });

  // REAL LIFE: the row shows the SKU, the category, the photo and when stock was last added.
  test('5. each item carries its sku, category, photo, dates and sizes', () => {
    const bag = shapeStockList(ROWS).items.find((p) => p.name === 'Handbag');
    expect(bag).toMatchObject({ sku: 'BAG-001', categorySlug: 'womens-fashion', categoryName: "Women's fashion", imageUrl: null, lastAddedAt: '2026-12-03T08:00:00Z' });
  });

  // REAL LIFE: the shop has 14 products she never counted; they must be listed, not hidden (they were missing before).
  test('6. a product with no sizes is listed as not counted with a null total (not zero)', () => {
    const oil = shapeStockList(ROWS).items.find((p) => p.name === 'Cooking oil');
    expect(oil).toMatchObject({ total: null, stockLabel: 'not_counted', variants: [] });
  });

  // REAL LIFE: typing "DRESS" finds Kitenge dress; "oil-010" finds the oil by SKU; "women" finds by category; % is plain text.
  test('7. search matches name, SKU or category, case-insensitive, and % is plain text', () => {
    expect(names(shapeStockList(ROWS, { q: 'DRESS' }))).toEqual(['Kitenge dress']);
    expect(names(shapeStockList(ROWS, { q: 'oil-010' }))).toEqual(['Cooking oil']);
    expect(names(shapeStockList(ROWS, { q: 'WOMEN', sort: 'name' }))).toEqual(['Handbag', 'Kitenge dress']);
    expect(shapeStockList(ROWS, { q: '%' }).items).toEqual([]);
  });

  // REAL LIFE: the category picker: Women's fashion, Men's fashion, then No category last, each with its number.
  test('8. the category choices count every listed product, whatever is filtered', () => {
    const { categories } = shapeStockList(ROWS, { filter: 'low', q: 'handbag' });
    expect(categories).toEqual([
      { slug: 'mens-fashion', name: "Men's fashion", count: 1 },
      { slug: 'womens-fashion', name: "Women's fashion", count: 2 },
      { slug: 'none', name: 'No category', count: 1 },
    ]);
  });

  // REAL LIFE: picking a category shows only its products; "No category" shows the unfiled ones; a stale slug shows nothing.
  test('9. the category filter works for a slug, for none, and for an unknown slug', () => {
    expect(names(shapeStockList(ROWS, { category: 'womens-fashion', sort: 'name' }))).toEqual(['Handbag', 'Kitenge dress']);
    expect(names(shapeStockList(ROWS, { category: 'none' }))).toEqual(['Cooking oil']);
    expect(shapeStockList(ROWS, { category: 'gone-category' }).items).toEqual([]);
  });

  // REAL LIFE: the default sort puts what needs restocking first: sold out, then low, then in stock, then not counted.
  test('10. the default sort is lowest stock first, not counted last', () => {
    expect(names(shapeStockList(ROWS))).toEqual(['Leather belt', 'Handbag', 'Kitenge dress', 'Cooking oil']);
  });

  // REAL LIFE: Newest first and Oldest first, as on the Orders page.
  test('11. newest, oldest and name sorts', () => {
    expect(names(shapeStockList(ROWS, { sort: 'newest' }))).toEqual(['Kitenge dress', 'Handbag', 'Cooking oil', 'Leather belt']);
    expect(names(shapeStockList(ROWS, { sort: 'oldest' }))).toEqual(['Leather belt', 'Cooking oil', 'Handbag', 'Kitenge dress']);
    expect(names(shapeStockList(ROWS, { sort: 'name' }))).toEqual(['Cooking oil', 'Handbag', 'Kitenge dress', 'Leather belt']);
  });

  // REAL LIFE: "Last added" sort shows what was restocked most recently; never-restocked items go last, in name order.
  test('12. the added sort puts the latest restock first and never-added last', () => {
    expect(names(shapeStockList(ROWS, { sort: 'added' }))).toEqual(['Handbag', 'Leather belt', 'Cooking oil', 'Kitenge dress']);
  });

  // REAL LIFE: a shop with 45 products sees 20, 20 and 5 across three pages, and the numbers say so.
  test('13. the list is cut into pages of PAGE_SIZE with the page numbers', () => {
    const many = Array.from({ length: 45 }, (_, i) => row(`m${i}`, `Item ${String(i).padStart(2, '0')}`, null, 10));
    const p1 = shapeStockList(many, { sort: 'name' });
    const p3 = shapeStockList(many, { sort: 'name', page: 3 });
    expect(PAGE_SIZE).toBe(20);
    expect([p1.items.length, p1.page, p1.pages, p1.total, p1.pageSize]).toEqual([20, 1, 3, 45, 20]);
    expect(p3.items.map((p) => p.name)).toEqual(['Item 40', 'Item 41', 'Item 42', 'Item 43', 'Item 44']);
    expect(p1.counts.all).toBe(45);
  });

  // REAL LIFE: an old link to page 9 of a shop that shrank shows the last page, and an empty list is one empty page, not an error.
  test('14. a page past the end moves back, and an empty list is page 1 of 1', () => {
    const many = Array.from({ length: 25 }, (_, i) => row(`m${i}`, `Item ${i}`, null, 10));
    expect(shapeStockList(many, { page: 9 }).page).toBe(2);
    expect(shapeStockList(many, { page: 0 }).page).toBe(1);
    const none = shapeStockList(ROWS, { q: 'nothing like this' });
    expect([none.items, none.page, none.pages, none.total]).toEqual([[], 1, 1, 0]);
  });
});
