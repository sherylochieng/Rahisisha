/**
 * FILE: apps/api/tests/orderLineSql.test.js   (Week 31 Day 1, Sales page)
 *
 * RELATED FILES:
 *  - apps/api/docs/tests/orderLineSql.test.md : the guide for this file.
 *  - apps/api/src/services/orderLineSql.js : the file under test.
 *
 * WHY THIS FILE EXISTS: Today and Sales share these SQL pieces; a slip here would break both.
 * HOW TO USE: node --experimental-vm-modules node_modules/jest-cli/bin/jest.js tests/orderLineSql.test.js
 * WHEN A TEST FAILS: see the guide; the bag and categoryCondition tests (1 to 3) decide which value reaches which $n.
 */

import { bag, localDate, LINE_CATEGORY, categoryCondition } from '../src/services/orderLineSql.js';

describe('orderLineSql', () => {
  // REAL LIFE: a wrong $n would bind the search word where the page size should go.
  test('1. bag hands out $1, $2, $3 in the order values were added and keeps them in a list', () => {
    const b = bag();
    expect(b.add('%mary%')).toBe('$1');
    expect(b.add(20)).toBe('$2');
    expect(b.add(0)).toBe('$3');
    expect(b.list).toEqual(['%mary%', 20, 0]);
  });

  // REAL LIFE: two queries must never share one bag, or the numbers continue from the first query.
  test('2. each bag starts again at $1', () => {
    bag().add('x');
    expect(bag().add('y')).toBe('$1');
  });

  // REAL LIFE: filtering by "No category" must not bind anything, filtering by a slug must bind the slug (never join it into the text).
  test('3. categoryCondition: none is a plain test, a slug is a bound value', () => {
    const b = bag();
    expect(categoryCondition(b, 'none')).toBe('lc.id IS NULL');
    expect(b.list).toEqual([]);
    expect(categoryCondition(b, 'shoes')).toBe('lc.slug = $1');
    expect(b.list).toEqual(['shoes']);
  });

  // REAL LIFE: "today" is a Nairobi day, so a sale at 23:30 counts for that evening.
  test('4. localDate uses the Nairobi clock', () => {
    expect(localDate('o.created_at')).toBe("(o.created_at AT TIME ZONE 'Africa/Nairobi')::date");
  });

  // REAL LIFE: the join must find the category through the size first, then through the product with the same name.
  test('5. LINE_CATEGORY defines lv, lp and lc and falls back to the product name', () => {
    expect(LINE_CATEGORY).toContain('product_variants lv');
    expect(LINE_CATEGORY).toContain('products lp');
    expect(LINE_CATEGORY).toContain('categories lc');
    expect(LINE_CATEGORY).toContain('px.name = oi.product_name');
  });
});
