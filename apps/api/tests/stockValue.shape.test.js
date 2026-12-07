/**
 * FILE: apps/api/tests/stockValue.shape.test.js   (Week 31 Day 2, Stock report tab A)
 *
 * RELATED FILES:
 *  - apps/api/docs/tests/stockValue.shape.test.md : the guide for this file.
 *  - apps/api/src/services/stockValue.service.js : shapeStockValue under test.
 *
 * WHY THIS FILE EXISTS: proves, with no database, that rows become honest items: a size with no cost never shows an invented value.
 * HOW TO USE: node --experimental-vm-modules node_modules/jest-cli/bin/jest.js tests/stockValue.shape.test.js --runInBand
 * WHEN A TEST FAILS: read the REAL LIFE line, then shapeStockValue.
 */
import { shapeStockValue } from '../src/services/stockValue.service.js';

// REAL LIFE: a product with a cost for every unit shows its money at cost and when sold.
test('1. a fully costed product shows both values', () => {
  const [i] = shapeStockValue([{ name: 'Floral dress', cat_name: 'Dresses', units: 18, costed_units: 18, cost_value: '2160000', retail_value: '4680000' }]);
  expect(i).toEqual({ name: 'Floral dress', categoryName: 'Dresses', units: 18, costValueCents: 2160000, retailValueCents: 4680000, missingCostUnits: 0 });
});

// REAL LIFE: a product with no cost must say "no cost" (null), never "KES 0".
test('2. no cost at all gives null, not 0', () => {
  const [i] = shapeStockValue([{ name: 'Gamma bag', cat_name: null, units: 3, costed_units: 0, cost_value: '0', retail_value: '1200000' }]);
  expect(i.costValueCents).toBeNull();
  expect(i.missingCostUnits).toBe(3);
  expect(i.categoryName).toBeNull();
});

// REAL LIFE: some sizes costed, some not: the value counts only the costed ones and says how many are left out.
test('3. a partly costed product reports the units left out', () => {
  const [i] = shapeStockValue([{ name: 'Kitenge top', units: 10, costed_units: 4, cost_value: '360000', retail_value: '1000000' }]);
  expect(i.costValueCents).toBe(360000);
  expect(i.missingCostUnits).toBe(6);
});

// REAL LIFE: no rows is an empty page, not a crash.
test('4. no rows gives an empty list', () => {
  expect(shapeStockValue()).toEqual([]);
});
