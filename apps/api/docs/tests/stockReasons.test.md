**FILE: apps/api/tests/stockReasons.test.js** (Week 30 Day 5, Batch C1c)

## RELATED FILES
- [apps/api/tests/stockReasons.test.js](../../tests/stockReasons.test.js) the tests
- [stockMovements.service.md](../src/services/stockMovements.service.md) where the words live in code
- [042_stock_reduce_and_count.md](../../../../docs/sql/migrations/042_stock_reduce_and_count.md) the migration that allows them in the database

## WHAT THIS IS
Three tests that need no database. Run: `cd apps/api; npm test -- stockReasons`. Expect 3 passed. They read `042_stock_reduce_and_count.sql` and `SCHEMA.sql` and compare the reason words with `MOVEMENT_REASONS`.

## HOW TO USE THIS WHEN A TEST FAILS
- Test 1 fails: the migration and the service list different words. Make the migration CHECK list exactly the service words.
- Test 2 fails: SCHEMA.sql is out of step (CI builds its database from it).
- Test 3 fails: someone added a word the owner can pick that the app should write itself, or changed the Why? box words.
Real life: a word the database does not allow makes Reduce stock answer 500 for a real shop.

## IF YOU ONLY READ THIS PART
One list of words, three places. This test shouts if they differ.
