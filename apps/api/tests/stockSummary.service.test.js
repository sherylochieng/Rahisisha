// =============================================================================
// FILE: apps/api/tests/stockSummary.service.test.js   (Week 30 Day 3, Batch 4c-3a)
// =============================================================================
//
// WHY THIS FILE EXISTS
//   Proves the owner's stock summary adds up correctly and picks the right label,
//   without a real database (a pretend db.query is used where the database matters).
//
// WHY IMPORTANT
//   The owner decides what to restock from this. A wrong total or a product wrongly
//   shown as "Sold out" costs real sales.
//
// DANGER
//   Unit tests only: they prove the adding and labelling and the single query, not
//   row level security. products.stock.test.js proves the real list end to end.
//
// WHAT IT SOLVES
//   Catches: wrong sums, untracked products wrongly shown as empty, removed sizes
//   counted, and a query per product.
//
// SYSTEM DESIGN PRINCIPLE
//   Test the pure function directly with small hand-made rows: each test is one rule.
//
// RULES
//   1. No real database. 2. One rule per test, named in plain words.
//
// PRACTICAL EXAMPLE
//   Sizes with stock 3, 0 and 4 give total 7, label in_stock (7 is more than 3), 3 sizes.
//
// WHERE USED
//   npm test -- stockSummary
//
// HOW TO USE
//   cd apps/api && npm test -- stockSummary     Expect: 10 passed.
//
// =============================================================================
// EXPLAINED PIECE BY PIECE
// r(...)                 = A READY-MADE ROW so each test stays short.
// 1. adds up             = THE TOTAL IS THE SUM OF EVERY SIZE.
// 2. low                 = 1 TO 3 IN TOTAL IS "LOW".
// 3. sold out            = ALL ZERO MEANS SOLD OUT.
// 4. one zero is fine    = ONE EMPTY SIZE DOES NOT MAKE THE PRODUCT SOLD OUT.
// 5. two products        = TWO PILES, NOT ONE.
// 6. not tracked         = NO ROWS MEANS NOT IN THE MAP, AND NOT_TRACKED IS NOT "EMPTY".
// 7. no db trip          = AN EMPTY PAGE COSTS NOTHING.
// 8. one query           = MANY PRODUCTS, ONE TRIP, REMOVED SIZES SKIPPED.
// 9. attention numbers   = (4c-3a2) THE MORNING WALK: counts come back as real numbers.
// 10. attention query    = (4c-3a2) THE THRESHOLD IS A PARAMETER, AND DRAFTS/REMOVED ARE SKIPPED.
// =============================================================================

import { jest } from '@jest/globals';
import {
  shapeStockSummaries,
  readStockSummaries,
  countStockAttention,
  NOT_TRACKED,
} from '../src/services/stockSummary.service.js';
import { LOW_STOCK_AT } from '../src/utils/stockLabel.js';

// A ready-made row. Real life: one size tag.
const r = (product_id, stock) => ({ product_id, stock });

describe('stockSummary.service (Batch 4c-3a)', () => {
  test('1. the total is the sum of every size, and sizes are counted', () => {
    const s = shapeStockSummaries([r('p1', 3), r('p1', 0), r('p1', 4)]).get('p1');
    expect(s).toEqual({ stock_label: 'in_stock', stock_total: 7, sizes_count: 3 });
  });

  test('2. a total of 1 to 3 is low', () => {
    expect(shapeStockSummaries([r('p1', 2), r('p1', 1)]).get('p1').stock_label).toBe('low');
    expect(shapeStockSummaries([r('p1', 3)]).get('p1').stock_label).toBe('low');
    expect(shapeStockSummaries([r('p1', 4)]).get('p1').stock_label).toBe('in_stock');
  });

  test('3. every size at zero is sold out', () => {
    const s = shapeStockSummaries([r('p1', 0), r('p1', 0)]).get('p1');
    expect(s).toEqual({ stock_label: 'sold_out', stock_total: 0, sizes_count: 2 });
  });

  test('4. one sold-out size does not make the whole product sold out', () => {
    expect(shapeStockSummaries([r('p1', 0), r('p1', 9)]).get('p1').stock_label).toBe('in_stock');
  });

  test('5. two products are summed separately', () => {
    const m = shapeStockSummaries([r('p1', 1), r('p2', 50), r('p1', 1)]);
    expect(m.get('p1').stock_total).toBe(2);
    expect(m.get('p2').stock_total).toBe(50);
  });

  test('6. a product with no size rows is absent, and NOT_TRACKED says "in stock, unknown total"', () => {
    const m = shapeStockSummaries([r('p1', 5)]);
    expect(m.has('p2')).toBe(false);
    expect(NOT_TRACKED).toEqual({ stock_label: 'in_stock', stock_total: null, sizes_count: 0 });
    expect(Object.isFrozen(NOT_TRACKED)).toBe(true);
  });

  test('7. an empty page needs no database trip', async () => {
    const db = { query: jest.fn() };
    const m = await readStockSummaries(db, []);
    expect(m.size).toBe(0);
    expect(db.query).not.toHaveBeenCalled();
  });

  test('8. many products cost ONE query, and removed sizes are skipped', async () => {
    const db = { query: jest.fn(async () => ({ rows: [r('p1', 2)] })) };
    const m = await readStockSummaries(db, ['p1', 'p2', 'p3']);
    expect(db.query).toHaveBeenCalledTimes(1);
    const [sql, params] = db.query.mock.calls[0];
    expect(params).toEqual([['p1', 'p2', 'p3']]);
    expect(sql).toMatch(/deleted_at IS NULL/);
    expect(m.get('p1').stock_total).toBe(2);
  });

  // (4c-3a2) Postgres sends COUNT as text ("2"). The function must hand back real numbers.
  test('9. countStockAttention returns real numbers, low and soldOut', async () => {
    const db = { query: jest.fn(async () => ({ rows: [{ low: '2', sold_out: '1' }] })) };
    const out = await countStockAttention(db);
    expect(out).toEqual({ low: 2, soldOut: 1 });
    expect(typeof out.low).toBe('number');
  });

  // (4c-3a2) The threshold must come from the shared constant (as $1), never be typed into
  // the SQL, and only on-sale, not-removed products with live sizes may count.
  test('10. the attention query takes the threshold as a parameter and skips drafts and removed rows', async () => {
    const db = { query: jest.fn(async () => ({ rows: [{ low: '0', sold_out: '0' }] })) };
    await countStockAttention(db);
    const [sql, params] = db.query.mock.calls[0];
    expect(db.query).toHaveBeenCalledTimes(1);
    expect(params).toEqual([LOW_STOCK_AT]);
    expect(sql).toMatch(/status = 'active'/);
    expect(sql).toMatch(/v\.deleted_at IS NULL/);
    expect(sql).toMatch(/p\.deleted_at IS NULL/);
  });
});
