/**
 * FILE: apps/api/tests/customersParams.test.js   (Week 31 Day 2, Customers page)
 *
 * RELATED FILES:
 *  - apps/api/docs/tests/customersParams.test.md : the guide for this file.
 *  - apps/api/src/services/customersParams.js : the code under test.
 *
 * WHY THIS FILE EXISTS: proves the address words of the Customers page are safe and the id check is strict.
 * HOW TO USE: node --experimental-vm-modules node_modules/jest-cli/bin/jest.js tests/customersParams.test.js --runInBand
 * WHEN A TEST FAILS: read the test name as a sentence, its REAL LIFE line, then customersParams.js.
 */
import {
  parseCustomersQuery, isCustomerId, CUSTOMER_FILTERS, CUSTOMER_SORTS, CUSTOMER_NEW_DAYS, CUSTOMER_QUIET_DAYS, MAX_Q,
} from '../src/services/customersParams.js';

// REAL LIFE: opening the page with no words must show everyone, biggest spenders first, page 1.
test('1. defaults', () => {
  expect(parseCustomersQuery({})).toEqual({ filter: 'all', q: '', sort: 'spent', page: 1 });
  expect(parseCustomersQuery(undefined)).toEqual({ filter: 'all', q: '', sort: 'spent', page: 1 });
  expect(parseCustomersQuery(null).filter).toBe('all');
});

// REAL LIFE: the tiles and the sort box send only these words.
test('2. the known words pass through', () => {
  expect(CUSTOMER_FILTERS).toEqual(['all', 'new', 'repeat', 'quiet']);
  expect(CUSTOMER_SORTS).toEqual(['spent', 'orders', 'recent', 'name']);
  expect(parseCustomersQuery({ filter: 'quiet', sort: 'recent' })).toMatchObject({ filter: 'quiet', sort: 'recent' });
});

// REAL LIFE: a hand-edited address must never put made-up text into the SQL sort.
test('3. unknown or non-text words fall back', () => {
  expect(parseCustomersQuery({ filter: 'zzz', sort: 'DROP TABLE' })).toMatchObject({ filter: 'all', sort: 'spent' });
  expect(parseCustomersQuery({ filter: { a: 1 }, sort: 5 })).toMatchObject({ filter: 'all', sort: 'spent' });
  expect(parseCustomersQuery({ filter: ['new', 'quiet'] }).filter).toBe('new');
});

// REAL LIFE: a typed page word must not crash the page, and a huge search word must not reach the database.
test('4. page and search limits', () => {
  expect(parseCustomersQuery({ page: '3' }).page).toBe(3);
  expect(parseCustomersQuery({ page: 'abc' }).page).toBe(1);
  expect(parseCustomersQuery({ page: '0' }).page).toBe(1);
  expect(parseCustomersQuery({ page: '2000' }).page).toBe(1);
  expect(parseCustomersQuery({ q: ' wanjiru ' }).q).toBe('wanjiru');
  expect(parseCustomersQuery({ q: 'x'.repeat(200) }).q.length).toBe(MAX_Q);
});

// REAL LIFE: a customer id that is not a uuid is a 404, never a database error.
test('5. the id check is strict', () => {
  expect(isCustomerId('7f8d2c1e-4a5b-4c6d-8e9f-0a1b2c3d4e5f')).toBe(true);
  ['', 'abc', '1', null, undefined, 5, "x' OR 1=1 --", '7f8d2c1e-4a5b-4c6d-8e9f-0a1b2c3d4e5'].forEach((v) => expect(isCustomerId(v)).toBe(false));
});

// REAL LIFE: the web page and the API must agree on what "new" and "gone quiet" mean.
test('6. the day limits are 30 and 60', () => {
  expect(CUSTOMER_NEW_DAYS).toBe(30);
  expect(CUSTOMER_QUIET_DAYS).toBe(60);
});
