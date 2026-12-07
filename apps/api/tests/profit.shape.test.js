// =============================================================================
// FILE: apps/api/tests/profit.shape.test.js   (Week 30 Day 7, Batch C3: profit and best earners)
// =============================================================================
//
// RELATED FILES
//   - apps/api/docs/tests/profit.shape.test.md ......... this file's guide (including "how to use this when a test fails")
//   - apps/api/src/services/profit.service.js .......... shapeProfit, the pure function under test
//   - apps/api/tests/profit.happy-path.test.js ......... the same promises through the real route and database
//
// WHY THIS FILE EXISTS   shapeProfit does all the profit arithmetic. These tests need no database, so they are fast and
//   pin every rule: no fake zero cost, correct margin, ranking, limit, and what counts as "missing a cost".
// WHY IMPORTANT   A wrong margin or a missing-cost line counted as profit would send the owner to restock the wrong things.
// DANGER   Pure tests cannot see SQL mistakes (wrong statuses or dates); the happy-path file covers those.
// HOW TO USE   cd apps/api && node --experimental-vm-modules node_modules/jest-cli/bin/jest.js tests/profit.shape.test.js
// REUSE IN FUTURE PROJECTS   Copy beside any "profit per item" function; change the row names.
// WHEN SOMETHING GOES WRONG   Read the failing test name as a sentence, then see the guide's table.
// =============================================================================

import { shapeProfit } from '../src/services/profit.service.js';

// WHAT THIS IS: one database row as pg returns it (bigint sums can arrive as strings).
const row = (name, sold, countedUnits, countedSales, profit) => ({
  name, sold, counted_units: countedUnits, counted_sales: countedSales, profit,
});

describe('shapeProfit', () => {
  // REAL LIFE: the owner sells a dress for 1,500 that cost 900 and sees 40%.
  test('1. one costed product: profit and a whole-percent margin of its sales', () => {
    const r = shapeProfit([row('Dress', 16, 16, 2400000, 960000)]);
    expect(r.profitCents).toBe(960000);
    expect(r.countedSalesCents).toBe(2400000);
    expect(r.marginPercent).toBe(40);
    expect(r.topEarners).toEqual([{ name: 'Dress', sold: 16, countedUnits: 16, profitCents: 960000, marginPercent: 40 }]);
    expect(r.missingCost).toEqual({ products: 0, units: 0 });
  });

  // REAL LIFE: nothing has a cost yet; the screen must say "no cost yet", not "KES 0 profit at 0%".
  test('2. no costed sales: margin is null (not 0) and nobody is ranked', () => {
    const r = shapeProfit([row('Socks', 3, 0, 0, 0)]);
    expect(r.marginPercent).toBeNull();
    expect(r.topEarners).toEqual([]);
    expect(r.profitCents).toBe(0);
    expect(r.missingCost).toEqual({ products: 1, units: 3 });
  });

  // REAL LIFE: no sales at all in the period.
  test('3. no rows: zeros, null margin, empty list', () => {
    const r = shapeProfit([]);
    expect(r).toEqual({
      profitCents: 0, countedSalesCents: 0, marginPercent: null, topEarners: [], missingCost: { products: 0, units: 0 },
    });
  });

  // REAL LIFE: the Hat has 3 sold but only 2 with a cost: the 2 count, the 1 is reported as missing.
  test('4. a partly costed product counts its costed units and reports the rest as missing', () => {
    const r = shapeProfit([row('Hat', 3, 2, 40000, 30000)]);
    expect(r.profitCents).toBe(30000);
    expect(r.topEarners[0].countedUnits).toBe(2);
    expect(r.topEarners[0].sold).toBe(3);
    expect(r.missingCost).toEqual({ products: 1, units: 1 });
  });

  // REAL LIFE: the biggest earner is first, not the best seller by count.
  test('5. ranked by profit, biggest first, name as the tie-breaker', () => {
    const r = shapeProfit([
      row('B item', 1, 1, 1000, 500), row('A item', 1, 1, 1000, 500), row('Top', 1, 1, 9000, 8000),
    ]);
    expect(r.topEarners.map((p) => p.name)).toEqual(['Top', 'A item', 'B item']);
  });

  // REAL LIFE: the Overview shows only five; the totals still include everything.
  test('6. the limit cuts the list but not the totals', () => {
    const rows = [1, 2, 3, 4].map((n) => row(`P${n}`, 1, 1, 1000, n * 100));
    const r = shapeProfit(rows, 2);
    expect(r.topEarners).toHaveLength(2);
    expect(r.profitCents).toBe(1000);
  });

  // REAL LIFE: selling below cost is real information, shown as a negative profit and a negative margin.
  test('7. a loss is a negative number, not hidden', () => {
    const r = shapeProfit([row('Loss leader', 2, 2, 100000, -20000)]);
    expect(r.profitCents).toBe(-20000);
    expect(r.marginPercent).toBe(-20);
  });

  // REAL LIFE: pg gives bigint sums as strings; they must still add up as numbers.
  test('8. numbers that arrive as text are read as numbers', () => {
    const r = shapeProfit([row('Dress', '2', '2', '300000', '120000')]);
    expect(r.profitCents).toBe(120000);
    expect(r.topEarners[0].countedUnits).toBe(2);
  });

  // REAL LIFE: a product sold for free with a real cost of 0 counts as costed; it is not "missing".
  test('9. a product whose costed units equal its sold units is not missing a cost', () => {
    const r = shapeProfit([row('Gift', 1, 1, 0, 0)]);
    expect(r.missingCost.products).toBe(0);
    expect(r.marginPercent).toBeNull();
  });
});
