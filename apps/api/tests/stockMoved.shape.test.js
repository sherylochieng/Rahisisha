/**
 * FILE: apps/api/tests/stockMoved.shape.test.js   (Week 31 Day 2, Stock report tab B)
 *
 * RELATED FILES:
 *  - apps/api/docs/tests/stockMoved.shape.test.md : the guide for this file.
 *  - apps/api/src/services/stockMoved.service.js : shapeStockMoved and HAND_REDUCE_REASONS under test.
 *  - apps/api/src/services/stockMovements.service.js : REDUCE_REASONS, the reasons the owner can pick.
 *
 * WHY THIS FILE EXISTS: proves with no database that rows become plain numbers, and that the "lost" reasons stay inside the reasons the app allows.
 * HOW TO USE: node --experimental-vm-modules node_modules/jest-cli/bin/jest.js tests/stockMoved.shape.test.js --runInBand
 * WHEN A TEST FAILS: read the REAL LIFE line, then shapeStockMoved or HAND_REDUCE_REASONS.
 */
import { shapeStockMoved, HAND_REDUCE_REASONS } from '../src/services/stockMoved.service.js';
import { REDUCE_REASONS, MOVEMENT_REASONS } from '../src/services/stockMovements.service.js';

// REAL LIFE: database numbers (strings) become real numbers for the page.
test('1. rows become plain numbers', () => {
  expect(shapeStockMoved([{ name: 'Floral dress', added: '24', sold: '31', lost: '1', counted: '0' }]))
    .toEqual([{ name: 'Floral dress', added: 24, sold: 31, lost: 1, counted: 0 }]);
});

// REAL LIFE: a count change is signed: a shelf with fewer items than the book shows -1.
test('2. a negative count change stays negative', () => {
  expect(shapeStockMoved([{ name: 'A', added: 0, sold: 0, lost: 0, counted: -3 }])[0].counted).toBe(-3);
});

// REAL LIFE: no rows is an empty page, not a crash.
test('3. no rows gives an empty list', () => {
  expect(shapeStockMoved()).toEqual([]);
});

// REAL LIFE: a reason the app cannot write would count nothing; a reason added later must be placed on purpose.
test('4. the lost reasons are real reasons and counted_again is not one of them', () => {
  for (const r of HAND_REDUCE_REASONS) expect(REDUCE_REASONS).toContain(r);
  expect(HAND_REDUCE_REASONS).not.toContain('counted_again');
  const placed = new Set([...HAND_REDUCE_REASONS, 'counted_again', 'stock_count', 'first_count']);
  for (const r of MOVEMENT_REASONS) expect(placed.has(r)).toBe(true);
});
