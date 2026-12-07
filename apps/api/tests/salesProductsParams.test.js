/**
 * FILE: apps/api/tests/salesProductsParams.test.js   (Week 31 Day 1, Sales page)
 *
 * RELATED FILES:
 *  - apps/api/docs/tests/salesProductsParams.test.md : the guide for this file.
 *  - apps/api/src/services/salesProductsParams.js : the file under test.
 *
 * WHY THIS FILE EXISTS: the sort word reaches an ORDER BY, so every parsing rule is proved here, fast, with no database.
 * HOW TO USE: node --experimental-vm-modules node_modules/jest-cli/bin/jest.js tests/salesProductsParams.test.js
 * WHEN A TEST FAILS: tests 3 and 4 are security-related (made-up sort, long search): fix those first.
 */

import { parseSalesProductsQuery, SALES_PRODUCT_SORTS, SALES_PRODUCTS_PAGE_SIZE } from '../src/services/salesProductsParams.js';

describe('parseSalesProductsQuery', () => {
  // REAL LIFE: opening the table with nothing in the address shows the last 7 days, most money first, page 1.
  test('1. nothing typed means 7d, sort sales, no search, no category, page 1', () => {
    expect(parseSalesProductsQuery({})).toEqual({ period: '7d', q: '', sort: 'sales', category: '', page: 1 });
    expect(parseSalesProductsQuery()).toEqual(parseSalesProductsQuery({}));
    expect(parseSalesProductsQuery(null).period).toBe('7d');
  });

  // REAL LIFE: every tab the owner can tap is accepted, including All time.
  test('2. every period word is accepted, an unknown one is an error', () => {
    for (const period of ['today', '7d', '30d', 'month', 'all']) expect(parseSalesProductsQuery({ period }).period).toBe(period);
    expect(parseSalesProductsQuery({ period: 'year' })).toEqual({ error: 'period' });
    expect(parseSalesProductsQuery({ period: 5 })).toEqual({ error: 'period' });
  });

  // REAL LIFE: a made-up sort must never reach the database.
  test('3. a known sort is kept and anything else becomes sales', () => {
    for (const sort of SALES_PRODUCT_SORTS) expect(parseSalesProductsQuery({ sort }).sort).toBe(sort);
    expect(parseSalesProductsQuery({ sort: 'name; drop table orders' }).sort).toBe('sales');
    expect(parseSalesProductsQuery({ sort: ['profit', 'name'] }).sort).toBe('profit');
  });

  // REAL LIFE: a giant pasted search must not slow the database.
  test('4. the search word is trimmed and cut to 60 characters', () => {
    expect(parseSalesProductsQuery({ q: '  dress  ' }).q).toBe('dress');
    expect(parseSalesProductsQuery({ q: 'a'.repeat(200) }).q.length).toBe(60);
    expect(parseSalesProductsQuery({ q: { x: 1 } }).q).toBe('');
  });

  // REAL LIFE: page 9999999 or "abc" must become page 1, not an error or a slow query.
  test('5. page must be a whole number from 1 to 1000, otherwise 1', () => {
    expect(parseSalesProductsQuery({ page: '3' }).page).toBe(3);
    for (const bad of ['0', '-2', '1.5', 'abc', '1001', '']) expect(parseSalesProductsQuery({ page: bad }).page).toBe(1);
  });

  // REAL LIFE: a category slug is kept as typed (the database only compares it), cut to 80 characters.
  test('6. the category is kept and cut to 80 characters', () => {
    expect(parseSalesProductsQuery({ category: 'shoes' }).category).toBe('shoes');
    expect(parseSalesProductsQuery({ category: 'none' }).category).toBe('none');
    expect(parseSalesProductsQuery({ category: 'x'.repeat(200) }).category.length).toBe(80);
  });

  // REAL LIFE: the page size is a promise to the website (20 rows then page numbers).
  test('7. the page size is 20 and the default sort is the first word', () => {
    expect(SALES_PRODUCTS_PAGE_SIZE).toBe(20);
    expect(SALES_PRODUCT_SORTS[0]).toBe('sales');
  });
});
