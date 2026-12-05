// =============================================================================
// FILE: apps/api/tests/stockReasons.test.js   (Week 30 Day 5, Batch C1c)
// =============================================================================
//
// RELATED FILES
//   Guide:    apps/api/docs/tests/stockReasons.test.md
//   Tests:    apps/api/src/services/stockMovements.service.js (MOVEMENT_REASONS, REDUCE_REASONS)
//   Reads:    sql/migrations/042_stock_reduce_and_count.sql and sql/SCHEMA.sql (the words the DATABASE allows)
//
// WHY THIS FILE EXISTS: the reason words live in three places (the service, the migration, SCHEMA.sql). This test needs no database and fails the
//   moment one of them is changed without the others.
// WHY IMPORTANT / DANGER: if the API sends a word the database does not allow, Reduce stock answers 500 for real shops. CI builds its database
//   from SCHEMA.sql, so a word missing there would also break every DB test.
// SYSTEM DESIGN: test layer, pure (reads two text files and one array). Single source of truth check.
// WHERE USED: cd apps/api && npm test -- stockReasons      Expect: 3 passed.
// HOW TO USE: when you add a reason word, add it to MOVEMENT_REASONS, to a NEW migration and to SCHEMA.sql; this test tells you if you forgot one.
// REUSE IN FUTURE PROJECTS: any list of allowed words that appears both in code and in a database CHECK.
// WHEN SOMETHING GOES WRONG: the failing test names which file is out of step; make that file list exactly the words in MOVEMENT_REASONS.
// =============================================================================

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { MOVEMENT_REASONS, REDUCE_REASONS } from '../src/services/stockMovements.service.js';

// WHAT THIS IS: read a repo file by its path from the repo root (this file is apps/api/tests/stockReasons.test.js).
const repoFile = (path) => readFileSync(fileURLToPath(new URL(`../../../${path}`, import.meta.url)), 'utf8');

// WHAT THIS IS: pull the words out of "reason IN ('a','b',...)" in a SQL text.
const wordsIn = (sql) => {
  const m = sql.match(/reason IN \(([^)]*)\)/);
  return m ? [...m[1].matchAll(/'([a-z_]+)'/g)].map((x) => x[1]) : [];
};

describe('the reason words agree everywhere', () => {
  // REAL LIFE: the owner picks Damaged; the API must send a word the database accepts.
  test('1. the migration allows exactly the service words', () => {
    expect(wordsIn(repoFile('sql/migrations/042_stock_reduce_and_count.sql')).sort()).toEqual([...MOVEMENT_REASONS].sort());
  });

  // REAL LIFE: CI builds its database from SCHEMA.sql, so it must hold the same words.
  test('2. SCHEMA.sql allows exactly the service words', () => {
    expect(wordsIn(repoFile('sql/SCHEMA.sql')).sort()).toEqual([...MOVEMENT_REASONS].sort());
  });

  // REAL LIFE: the Why? box offers five words; the two the app writes itself (stock_count, first_count) must never be pickable.
  test('3. the Reduce reasons are the five on the Why? box and nothing else', () => {
    expect(REDUCE_REASONS).toEqual(['damaged', 'lost', 'counted_again', 'returned_to_supplier', 'other']);
    expect(MOVEMENT_REASONS).toEqual(expect.arrayContaining(['stock_count', 'first_count']));
    expect(REDUCE_REASONS).not.toContain('stock_count');
  });
});
