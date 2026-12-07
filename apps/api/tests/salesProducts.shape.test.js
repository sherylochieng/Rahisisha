/**
 * FILE: apps/api/tests/salesProducts.shape.test.js   (Week 31 Day 1, Sales page)
 *
 * RELATED FILES:
 *  - apps/api/docs/tests/salesProducts.shape.test.md : the guide for this file.
 *  - apps/api/src/services/salesProducts.service.js : shapeSalesProducts, the pure part under test.
 *
 * WHY THIS FILE EXISTS: the profit and margin rules live in one pure function; they are proved here with no database.
 * HOW TO USE: node --experimental-vm-modules node_modules/jest-cli/bin/jest.js tests/salesProducts.shape.test.js
 * WHEN A TEST FAILS: an owner would see a wrong profit or an invented one: fix before anything else.
 */

import { shapeSalesProducts } from '../src/services/salesProducts.service.js';

describe('shapeSalesProducts', () => {
  // REAL LIFE: Floral dress, 24 sold at KES 2,600, all with a cost: profit and margin are shown.
  test('1. a fully costed product gets profit, margin and no missing units', () => {
    const [row] = shapeSalesProducts([{ name: 'Floral dress', sold: 24, sales: '6240000', counted_units: 24, counted_sales: '6240000', profit: '2160000' }]);
    expect(row).toEqual({ name: 'Floral dress', sold: 24, salesCents: 6240000, profitCents: 2160000, marginPercent: 35, countedUnits: 24, missingUnits: 0 });
  });

  // REAL LIFE: Linen set has no cost price yet: the page says "No cost yet", never a profit of 0.
  test('2. a product with no costed line has profit null and margin null', () => {
    const [row] = shapeSalesProducts([{ name: 'Linen set', sold: 11, sales: '2860000', counted_units: 0, counted_sales: '0', profit: null }]);
    expect(row.profitCents).toBeNull();
    expect(row.marginPercent).toBeNull();
    expect(row.missingUnits).toBe(11);
  });

  // REAL LIFE: some units had a cost and some did not: profit counts only the costed ones and says how many are missing.
  test('3. a partly costed product counts only costed lines and reports the missing units', () => {
    const [row] = shapeSalesProducts([{ name: 'Alpha', sold: 3, sales: '300000', counted_units: 2, counted_sales: '200000', profit: '80000' }]);
    expect(row.profitCents).toBe(80000);
    expect(row.marginPercent).toBe(40);
    expect(row.missingUnits).toBe(1);
  });

  // REAL LIFE: selling at cost or below must show 0 or a negative profit, not "No cost yet".
  test('4. a costed product sold at a loss shows a negative profit and margin', () => {
    const [row] = shapeSalesProducts([{ name: 'Clearance', sold: 2, sales: '100000', counted_units: 2, counted_sales: '100000', profit: '-20000' }]);
    expect(row.profitCents).toBe(-20000);
    expect(row.marginPercent).toBe(-20);
  });

  // REAL LIFE: no rows means an empty table, not an error.
  test('5. no rows and missing numbers give an empty list and zeros', () => {
    expect(shapeSalesProducts([])).toEqual([]);
    expect(shapeSalesProducts()).toEqual([]);
    expect(shapeSalesProducts([{ name: 'X' }])[0]).toMatchObject({ sold: 0, salesCents: 0, profitCents: null });
  });
});
