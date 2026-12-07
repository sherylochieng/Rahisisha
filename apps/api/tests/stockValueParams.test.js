/**
 * FILE: apps/api/tests/stockValueParams.test.js   (Week 31 Day 2, Stock report tab A)
 *
 * RELATED FILES:
 *  - apps/api/docs/tests/stockValueParams.test.md : the guide for this file.
 *  - apps/api/src/services/stockValueParams.js : the rules under test.
 *
 * WHY THIS FILE EXISTS: proves with no database that the address words of the Money in stock tab are always safe.
 * HOW TO USE: node --experimental-vm-modules node_modules/jest-cli/bin/jest.js tests/stockValueParams.test.js --runInBand
 * WHEN A TEST FAILS: read the test name as a sentence, its REAL LIFE line, then the rule in stockValueParams.js.
 */
import { parseStockValueQuery, STOCK_VALUE_SORTS, MAX_Q } from '../src/services/stockValueParams.js';

// REAL LIFE: an empty address shows the biggest money first, page 1.
test('1. defaults', () => {
  expect(parseStockValueQuery({})).toEqual({ q: '', sort: 'value', category: '', page: 1 });
  expect(parseStockValueQuery(undefined)).toEqual({ q: '', sort: 'value', category: '', page: 1 });
});

// REAL LIFE: only the three known sort words work; anything else (even an attack) becomes the default.
test('2. sort is an allow-list', () => {
  for (const s of STOCK_VALUE_SORTS) expect(parseStockValueQuery({ sort: s }).sort).toBe(s);
  expect(parseStockValueQuery({ sort: 'cost_value; drop table products' }).sort).toBe('value');
});

// REAL LIFE: a hand-typed page word must never crash the page.
test('3. page is a whole number 1 to 1000', () => {
  expect(parseStockValueQuery({ page: '3' }).page).toBe(3);
  expect(parseStockValueQuery({ page: ['2', '5'] }).page).toBe(2);
  for (const p of ['0', '-1', '1.5', 'abc', '1001']) expect(parseStockValueQuery({ page: p }).page).toBe(1);
});

// REAL LIFE: a giant search word must not reach the database.
test('4. search is trimmed and cut, category is kept', () => {
  expect(parseStockValueQuery({ q: '  dress ' }).q).toBe('dress');
  expect(parseStockValueQuery({ q: 'x'.repeat(200) }).q).toHaveLength(MAX_Q);
  expect(parseStockValueQuery({ category: 'none' }).category).toBe('none');
});
