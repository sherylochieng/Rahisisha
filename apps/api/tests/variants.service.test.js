// ═══════════════════════════════════════════════════════════
// FILE: apps/api/tests/variants.service.test.js   (Week 30 Day 3, Batch 4c-1)
// ═══════════════════════════════════════════════════════════
//
// WHY THIS FILE EXISTS
//   Fast checks of the variants service with a PRETEND database (no real database): the
//   shape it returns, that a save begins and commits, and that every failure rolls back
//   and gives the right labelled error.
//
// WHY IMPORTANT
//   The save is all-or-nothing and handles stock. These tests prove the safety steps
//   (ROLLBACK, the stale refusal, the duplicate label) really happen.
//
// DANGER
//   The pretend database answers by looking for words in the SQL. If the SQL in the
//   service changes shape, update the matching words here.
//
// WHAT IT SOLVES
//   Catches a missing ROLLBACK, a stale save that slips through, or a database
//   "already exists" error leaking out unlabelled.
//
// SYSTEM DESIGN PRINCIPLE
//   Unit tests for rules, route tests for wiring.
//
// RULES
//   1. No real database here.
//   2. One rule per test.
//
// PRACTICAL EXAMPLE
//   A save whose row-update touches 0 rows (somebody else changed it) must throw "stale"
//   and the log must show ROLLBACK and no COMMIT.
//
// WHERE USED
//   npm test -- variants.service
//
// HOW TO USE
//   cd apps/api && npm test -- variants.service   Expect: 6 passed.
//
// ═══════════════════════════════════════════════════════════
// EXPLAINED PIECE BY PIECE
// ═══════════════════════════════════════════════════════════
// fakeDb(handlers) = A PRETEND DRAWER: for each question it looks for a keyword and
//                    answers with what we prepared; it writes every question in `log`.
// 1. readVariantSet  = SHOW THE TABLE: names, rows, labels.
// 2. no such product = AN UNKNOWN PRODUCT gives null.
// 3. good save       = BEGIN ... COMMIT, in that order.
// 4. stale           = THE ROW CHANGED UNDER US: ROLLBACK and "stale".
// 5. unknown row id  = A ROW THAT IS NOT THIS PRODUCT'S: refused.
// 6. duplicate       = THE DATABASE'S OWN "ALREADY THERE" becomes "duplicate".
// ═══════════════════════════════════════════════════════════

import { jest } from '@jest/globals';
import { readVariantSet, replaceVariants, VariantsError } from '../src/services/variants.service.js';

// A pretend database. `handlers` maps a keyword found in the SQL to the answer to give
// (a function gets the parameters, so a test can make one step fail).
function fakeDb(handlers = {}) {
  const log = [];
  return {
    log,
    query: jest.fn(async (sql, params) => {
      const text = sql.replace(/\s+/g, ' ').trim();
      log.push(text);
      for (const [keyword, answer] of Object.entries(handlers)) {
        if (text.includes(keyword)) {
          return typeof answer === 'function' ? answer(params) : answer;
        }
      }
      return { rows: [], rowCount: 1 };
    }),
  };
}

const PRODUCT = { id: 'p1', option1_name: 'Size', option2_name: null };
const ROW = { id: 'v1', option1_value: 'M', option2_value: null, stock: 2, price_cents: null,
  updated_at: new Date('2026-11-28T10:00:00.123Z') };

// The input of a save that changes row v1's stock to 5.
const input = (over = {}) => ({
  option1Name: 'Size', option2Name: null,
  variants: [{ id: 'v1', updatedAt: '2026-11-28T10:00:00.123Z', option1Value: 'M',
    option2Value: null, stock: 5, priceCents: null }],
  ...over,
});

describe('variants.service (Batch 4c-1)', () => {
  test('1. readVariantSet returns names, rows and labels', async () => {
    const db = fakeDb({
      'FROM products': { rows: [PRODUCT] },
      'FROM product_variants': { rows: [ROW] },
    });
    const set = await readVariantSet(db, 'p1');
    expect(set.option1_name).toBe('Size');
    expect(set.variants[0].stock_label).toBe('low'); // 2 left
    expect(set.stock_label).toBe('low');
  });

  test('2. an unknown product gives null', async () => {
    const db = fakeDb({ 'FROM products': { rows: [] } });
    expect(await readVariantSet(db, 'nope')).toBeNull();
  });

  test('3. a good save runs BEGIN first and COMMIT last', async () => {
    const db = fakeDb({
      'SELECT id, option1_name': { rows: [PRODUCT] },
      'SELECT id, option1_value': { rows: [ROW] },
    });
    await replaceVariants(db, 't1', 'p1', input());
    expect(db.log[0]).toBe('BEGIN');
    expect(db.log[db.log.length - 1]).toBe('COMMIT');
  });

  // The row update touches 0 rows = somebody changed it since the owner opened the page.
  test('4. a stale row rolls back and says "stale"', async () => {
    const db = fakeDb({
      'SELECT id, option1_name': { rows: [PRODUCT] },
      'SELECT id, option1_value': { rows: [ROW] },
      'UPDATE product_variants SET option1_value': { rows: [], rowCount: 0 },
    });
    await expect(replaceVariants(db, 't1', 'p1', input())).rejects.toMatchObject({ code: 'stale' });
    expect(db.log).toContain('ROLLBACK');
    expect(db.log).not.toContain('COMMIT');
  });

  test('5. a row id that is not this product\'s is refused', async () => {
    const db = fakeDb({
      'SELECT id, option1_name': { rows: [PRODUCT] },
      'SELECT id, option1_value': { rows: [] }, // the product has no rows, but we send v1
    });
    const err = await replaceVariants(db, 't1', 'p1', input()).catch((e) => e);
    expect(err).toBeInstanceOf(VariantsError);
    expect(err.code).toBe('unknown_variant');
    expect(db.log).toContain('ROLLBACK');
  });

  // 23505 is the database's own code for "this value already exists".
  test('6. the database "already exists" error becomes "duplicate"', async () => {
    const db = fakeDb({
      'SELECT id, option1_name': { rows: [PRODUCT] },
      'SELECT id, option1_value': { rows: [] },
      'INSERT INTO product_variants': () => { const e = new Error('dup'); e.code = '23505'; throw e; },
    });
    const add = input({ variants: [{ option1Value: 'M', option2Value: null, stock: 1, priceCents: null }] });
    await expect(replaceVariants(db, 't1', 'p1', add)).rejects.toMatchObject({ code: 'duplicate' });
    expect(db.log).toContain('ROLLBACK');
  });
});
