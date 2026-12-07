/**
 * FILE: apps/api/tests/stockMovedParams.test.js   (Week 31 Day 2, Stock report tab B "What moved")
 *
 * RELATED FILES:
 *  - apps/api/docs/tests/stockMovedParams.test.md : the guide for this file.
 *  - apps/api/src/services/stockMovedParams.js : the rules under test.
 *
 * WHY THIS FILE EXISTS: proves with no database that the address words of the What moved tab are always safe.
 * HOW TO USE: node --experimental-vm-modules node_modules/jest-cli/bin/jest.js tests/stockMovedParams.test.js --runInBand
 * WHEN A TEST FAILS: read the test name as a sentence, its REAL LIFE line, then the rule in stockMovedParams.js.
 */
import { parseStockMovedQuery, STOCK_MOVED_PERIODS, STOCK_MOVED_SORTS, MAX_Q } from '../src/services/stockMovedParams.js';

// REAL LIFE: an empty address shows the last 30 days, most activity first.
test('1. defaults', () => {
  expect(parseStockMovedQuery({})).toEqual({ period: '30d', q: '', sort: 'moved', category: '', page: 1 });
  expect(parseStockMovedQuery(undefined).period).toBe('30d');
});

// REAL LIFE: only the three periods are allowed; "all" or a typo becomes 30 days so a huge scan can never be asked for.
test('2. period is an allow-list', () => {
  for (const p of STOCK_MOVED_PERIODS) expect(parseStockMovedQuery({ period: p }).period).toBe(p);
  for (const p of ['all', 'today', 'forever', '']) expect(parseStockMovedQuery({ period: p }).period).toBe('30d');
});

// REAL LIFE: a made-up sort word (even an attack) becomes the default.
test('3. sort is an allow-list', () => {
  for (const s of STOCK_MOVED_SORTS) expect(parseStockMovedQuery({ sort: s }).sort).toBe(s);
  expect(parseStockMovedQuery({ sort: 'sold; drop table' }).sort).toBe('moved');
});

// REAL LIFE: a hand-typed page word must never crash the page.
test('4. page is a whole number 1 to 1000', () => {
  expect(parseStockMovedQuery({ page: '3' }).page).toBe(3);
  expect(parseStockMovedQuery({ page: ['2', '5'] }).page).toBe(2);
  for (const p of ['0', '-1', '1.5', 'abc', '1001']) expect(parseStockMovedQuery({ page: p }).page).toBe(1);
});

// REAL LIFE: a giant search word must not reach the database.
test('5. search is trimmed and cut, category is kept', () => {
  expect(parseStockMovedQuery({ q: '  dress ' }).q).toBe('dress');
  expect(parseStockMovedQuery({ q: 'x'.repeat(200) }).q).toHaveLength(MAX_Q);
  expect(parseStockMovedQuery({ category: 'none' }).category).toBe('none');
});
