// =============================================================================
// FILE: apps/api/tests/checkoutStock.service.test.js   (Week 30 Day 3, Batch 4c-5a)
// =============================================================================
// WHY THIS FILE EXISTS
//   Locks the pure rules of the checkout stock guard (services/checkoutStock.service.js)
//   with no database: numbers in, problems out.
// DANGER
//   Test 4 protects the privacy rule: the real stock number must only appear when it is
//   LOW_STOCK_AT or fewer. If someone "helpfully" always shows it, that test fails.
// PIECE BY PIECE
//   1 sold out           = nothing on the shelf: refused with left 0
//   2 not enough         = asked for more than there is: refused, shows how many are left (low)
//   3 enough             = asked for what exists (or less): allowed
//   4 privacy            = plenty in stock but she asked for more: "not enough", NO number
//   5 not tracked        = no size rows: always allowed
//   6 several products   = only the bad ones are reported, in basket order
//   7 sentences          = problemsToDetails words per product
//   8 one query          = the shell asks the database once for the whole basket
// HOW TO RUN   cd apps/api && npm test -- checkoutStock.service
// Expect: 8 passed
// =============================================================================

import { jest } from '@jest/globals';
import {
  findStockProblems,
  problemsToDetails,
  checkStockForOrder,
} from '../src/services/checkoutStock.service.js';

// A tiny helper: a stock summary the way readStockSummaries returns it.
const summary = (total) => ({ stock_label: 'x', stock_total: total, sizes_count: 1 });
const names = { p1: { name: 'Kitenge dress' }, p2: { name: 'Soda' }, p3: { name: 'Sandals' } };

describe('checkoutStock.service (Batch 4c-5a)', () => {
  test('1. a product with nothing left is refused as sold out', () => {
    const out = findStockProblems(new Map([['p1', 1]]), new Map([['p1', summary(0)]]), names);
    expect(out).toEqual([{ productId: 'p1', name: 'Kitenge dress', reason: 'sold_out', left: 0 }]);
  });

  test('2. asking for more than is left is refused and shows how many are left when low', () => {
    const out = findStockProblems(new Map([['p1', 3]]), new Map([['p1', summary(2)]]), names);
    expect(out).toEqual([{ productId: 'p1', name: 'Kitenge dress', reason: 'not_enough', left: 2 }]);
  });

  test('3. asking for exactly what is left, or less, is allowed', () => {
    const stock = new Map([['p1', summary(2)]]);
    expect(findStockProblems(new Map([['p1', 2]]), stock, names)).toEqual([]);
    expect(findStockProblems(new Map([['p1', 1]]), stock, names)).toEqual([]);
  });

  test('4. privacy: with plenty in stock the real number is never given away', () => {
    const out = findStockProblems(new Map([['p1', 11]]), new Map([['p1', summary(10)]]), names);
    expect(out).toHaveLength(1);
    expect(out[0].reason).toBe('not_enough');
    expect(out[0].left).toBeNull();
    // ...and the sentence the shopper reads does not contain 10 either.
    expect(problemsToDetails(out).p1).toBe('Kitenge dress: not enough in stock');
  });

  test('5. a product with no counted stock is always allowed', () => {
    // p2 is simply not in the summaries Map (no size rows).
    expect(findStockProblems(new Map([['p2', 50]]), new Map(), names)).toEqual([]);
  });

  test('6. only the bad products are reported, in basket order', () => {
    const wanted = new Map([['p1', 1], ['p2', 5], ['p3', 4]]);
    const stock = new Map([['p1', summary(0)], ['p2', summary(100)], ['p3', summary(3)]]);
    const out = findStockProblems(wanted, stock, names);
    expect(out.map((p) => p.productId)).toEqual(['p1', 'p3']);
  });

  test('7. the sentences are short and per product', () => {
    const details = problemsToDetails([
      { productId: 'a', name: 'Soda', reason: 'sold_out', left: 0 },
      { productId: 'b', name: 'Dress', reason: 'not_enough', left: 2 },
      { productId: 'c', name: 'Shoes', reason: 'not_enough', left: null },
    ]);
    expect(details).toEqual({
      a: 'Soda: sold out',
      b: 'Dress: only 2 left',
      c: 'Shoes: not enough in stock',
    });
  });

  test('8. the shell asks the database ONCE for the whole basket', async () => {
    const db = { query: jest.fn().mockResolvedValue({ rows: [{ product_id: 'p1', stock: 1 }] }) };
    const out = await checkStockForOrder(db, new Map([['p1', 2], ['p2', 1]]), names);
    expect(db.query).toHaveBeenCalledTimes(1);
    expect(out.map((p) => p.productId)).toEqual(['p1']);
  });
});
