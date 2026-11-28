// ═══════════════════════════════════════════════════════════
// FILE: apps/api/tests/stockLabel.test.js   (Week 30 Day 3, Batch 4c-1)
// ═══════════════════════════════════════════════════════════
//
// WHY THIS FILE EXISTS
//   Pins down the one rule that says what a stock number means: sold out, low, or in
//   stock, for one size and for a whole product.
//
// WHY IMPORTANT
//   Every screen trusts this rule. A shifted boundary (3 counted as plenty, or 0 counted
//   as low) would show shoppers the wrong label on every product.
//
// DANGER
//   Pure unit test: no database, no server. If you change LOW_STOCK_AT, update the
//   expected labels here on purpose.
//
// WHAT IT SOLVES
//   Catches an off-by-one at the edges (0, 1, 3, 4) and a wrong answer for products with
//   no sizes or all sizes empty.
//
// SYSTEM DESIGN PRINCIPLE
//   Test the boundaries, not the middle. Bugs live at the edges.
//
// RULES
//   1. No real database here.
//   2. One rule per test.
//
// PRACTICAL EXAMPLE
//   [3, 0, 0] means 3 left in total, so the product is "low", not "in stock".
//
// WHERE USED
//   npm test -- stockLabel
//
// HOW TO USE
//   cd apps/api && npm test -- stockLabel   Expect: 7 passed.
//
// ═══════════════════════════════════════════════════════════
// EXPLAINED PIECE BY PIECE
// ═══════════════════════════════════════════════════════════
// 1. zero and below     = THE EMPTY SHELF: sold out.
// 2. 1 to 3             = THE NEARLY EMPTY SHELF: low.
// 3. 4 and above        = A FULL ENOUGH SHELF: in stock.
// 4. no sizes at all    = STOCK NEVER COUNTED: still available.
// 5. all sizes empty    = EVERY SHELF EMPTY: the product is sold out.
// 6. total decides      = ADD THE SHELVES: 3 + 0 + 0 is still "low".
// ═══════════════════════════════════════════════════════════

import { stockLabel, productStockLabel, LOW_STOCK_AT } from '../src/utils/stockLabel.js';

describe('stockLabel (Batch 4c-1)', () => {
  test('1. the low line is 3', () => {
    expect(LOW_STOCK_AT).toBe(3);
  });

  test('2. zero (and below) is sold out', () => {
    expect(stockLabel(0)).toBe('sold_out');
    expect(stockLabel(-2)).toBe('sold_out');
  });

  // The boundaries: 1 and 3 are low, 4 is in stock.
  test('3. 1 to 3 is low, 4 and more is in stock', () => {
    expect(stockLabel(1)).toBe('low');
    expect(stockLabel(3)).toBe('low');
    expect(stockLabel(4)).toBe('in_stock');
    expect(stockLabel(100000)).toBe('in_stock');
  });

  test('4. a shop-wide line can be passed in', () => {
    expect(stockLabel(5, 5)).toBe('low');
    expect(stockLabel(6, 5)).toBe('in_stock');
  });

  // No size rows means "not tracked", so it must not look sold out.
  test('5. a product with no sizes counts as in stock', () => {
    expect(productStockLabel([])).toBe('in_stock');
  });

  test('6. a product is sold out only when every size is', () => {
    expect(productStockLabel([0, 0, 0])).toBe('sold_out');
    expect(productStockLabel([0, 1, 0])).toBe('low');
  });

  // The total across sizes decides: 3 + 0 + 0 = 3 = low; 2 + 2 = 4 = in stock.
  test('7. the total across sizes decides low or in stock', () => {
    expect(productStockLabel([3, 0, 0])).toBe('low');
    expect(productStockLabel([2, 2])).toBe('in_stock');
  });
});
