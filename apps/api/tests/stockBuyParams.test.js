/**
 * FILE: apps/api/tests/stockBuyParams.test.js   (Week 31 Day 2, Stock report tab C "What to buy")
 *
 * RELATED FILES:
 *  - apps/api/docs/tests/stockBuyParams.test.md : the guide for this file.
 *  - apps/api/src/services/stockBuyParams.js : the code under test.
 *
 * WHY THIS FILE EXISTS: proves the one address word of What to buy is safe.
 * HOW TO USE: node --experimental-vm-modules node_modules/jest-cli/bin/jest.js tests/stockBuyParams.test.js --runInBand
 * WHEN A TEST FAILS: read the test name as a sentence, its REAL LIFE line, then stockBuyParams.js.
 */
import { parseStockBuyQuery, STOCK_BUY_FILTERS } from '../src/services/stockBuyParams.js';

// REAL LIFE: opening the tab with no address words must show everything.
test('1. no words gives the default filter', () => {
  expect(parseStockBuyQuery({})).toEqual({ filter: 'all' });
  expect(parseStockBuyQuery(undefined)).toEqual({ filter: 'all' });
  expect(parseStockBuyQuery(null)).toEqual({ filter: 'all' });
});

// REAL LIFE: the pills send only these words; they must pass through.
test('2. the known filter words pass through', () => {
  expect(STOCK_BUY_FILTERS).toEqual(['all', 'out', 'low']);
  expect(parseStockBuyQuery({ filter: 'out' }).filter).toBe('out');
  expect(parseStockBuyQuery({ filter: ' low ' }).filter).toBe('low');
});

// REAL LIFE: a hand-edited or made-up word must never break the page.
test('3. an unknown or non-text filter becomes all', () => {
  expect(parseStockBuyQuery({ filter: 'zzz' }).filter).toBe('all');
  expect(parseStockBuyQuery({ filter: { a: 1 } }).filter).toBe('all');
  expect(parseStockBuyQuery({ filter: 5 }).filter).toBe('all');
});

// REAL LIFE: ?filter=low&filter=out arrives as an array; the first word wins.
test('4. a repeated word uses the first one', () => {
  expect(parseStockBuyQuery({ filter: ['low', 'out'] }).filter).toBe('low');
});
