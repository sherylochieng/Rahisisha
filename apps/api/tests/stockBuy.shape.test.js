/**
 * FILE: apps/api/tests/stockBuy.shape.test.js   (Week 31 Day 2, Stock report tab C "What to buy")
 *
 * RELATED FILES:
 *  - apps/api/docs/tests/stockBuy.shape.test.md : the guide for this file.
 *  - apps/api/src/services/stockBuy.service.js : shapeStockBuy, the code under test.
 *  - apps/api/src/utils/stockLabel.js : LOW_STOCK_AT.
 *
 * WHY THIS FILE EXISTS: proves with no database that rows become the right suggested quantities, order, labels and totals.
 * HOW TO USE: node --experimental-vm-modules node_modules/jest-cli/bin/jest.js tests/stockBuy.shape.test.js --runInBand
 * WHEN A TEST FAILS: read the test name as a sentence, its REAL LIFE line, then shapeStockBuy.
 */
import { shapeStockBuy, BUY_MAX_ROWS } from '../src/services/stockBuy.service.js';

// WHAT THIS IS: builds a database-like row. stock = left, sold = units sold in 30 days.
const row = (name, stock, sold, o1 = 'M', o2 = null, id = name) => ({
  product_id: `p-${id}`, variant_id: `v-${id}-${o1}`, name, option1_value: o1, option2_value: o2, stock, sold,
});

// REAL LIFE: 12 sold and 0 left means buy 12; 9 sold and 2 left means buy 7; never less than 1.
test('1. suggested is sold minus left and at least 1', () => {
  const { items } = shapeStockBuy([row('Floral dress', 0, 12), row('Kitenge top', 2, 9), row('Skirt', 3, 3)]);
  expect(items.map((i) => i.suggested)).toEqual([12, 7, 1]);
});

// REAL LIFE: the fastest sellers come first; ties go to the emptiest, then A to Z.
test('2. sorted by sold, then left, then name', () => {
  const { items } = shapeStockBuy([row('B', 1, 5), row('A', 2, 5), row('C', 0, 5), row('Z', 0, 9)]);
  expect(items.map((i) => i.productName)).toEqual(['Z', 'C', 'B', 'A']);
});

// REAL LIFE: 0 left is sold out; 1 to 3 is running low.
test('3. status is sold_out at 0 and low above 0', () => {
  const { items } = shapeStockBuy([row('A', 0, 2), row('B', 1, 2)]);
  expect(items.find((i) => i.productName === 'A').status).toBe('sold_out');
  expect(items.find((i) => i.productName === 'B').status).toBe('low');
});

// REAL LIFE: the pills narrow the rows but the big numbers stay for the whole list.
test('4. the filter narrows the rows but not the totals', () => {
  const rows = [row('A', 0, 12), row('B', 2, 9), row('C', 1, 4)];
  const all = shapeStockBuy(rows, 'all');
  const out = shapeStockBuy(rows, 'out');
  const low = shapeStockBuy(rows, 'low');
  expect(all.totals).toEqual({ needs: 3, out: 1, low: 2, units: 12 + 7 + 3 });
  expect(out.items.map((i) => i.productName)).toEqual(['A']);
  expect(low.items.map((i) => i.productName)).toEqual(['B', 'C']);
  expect(out.totals).toEqual(all.totals);
});

// REAL LIFE: a size label reads "M", "M / Floral", or nothing for a one-size product.
test('5. size labels', () => {
  const { items } = shapeStockBuy([row('A', 0, 3, 'M', 'Floral', 'a'), row('B', 0, 2, 'L', null, 'b'), row('C', 0, 1, null, null, 'c')]);
  expect(items.map((i) => i.sizeLabel)).toEqual(['M / Floral', 'L', null]);
});

// REAL LIFE: a huge list is cut for the page, and the page is told.
test('6. long lists are cut and flagged', () => {
  const rows = Array.from({ length: BUY_MAX_ROWS + 5 }, (_, i) => row(`P${String(i).padStart(3, '0')}`, 0, 5));
  const r = shapeStockBuy(rows);
  expect(r.items.length).toBe(BUY_MAX_ROWS);
  expect(r.capped).toBe(true);
  expect(r.totals.needs).toBe(BUY_MAX_ROWS + 5);
  expect(shapeStockBuy([row('A', 0, 1)]).capped).toBe(false);
});

// REAL LIFE: a shop with nothing to buy, and rows with bad numbers, must not crash.
test('7. empty and odd input', () => {
  expect(shapeStockBuy([])).toEqual({ totals: { needs: 0, out: 0, low: 0, units: 0 }, items: [], shown: 0, capped: false });
  expect(shapeStockBuy(undefined).items).toEqual([]);
  const odd = shapeStockBuy([{ product_id: 'p', variant_id: 'v', name: 'X', stock: -2, sold: '4' }]).items[0];
  expect(odd.left).toBe(0);
  expect(odd.suggested).toBe(4);
});
