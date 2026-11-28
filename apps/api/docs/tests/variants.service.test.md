# variants.service.test.js

**FILE:** `apps/api/tests/variants.service.test.js` (Week 30 Day 3, Batch 4c-1)

> This guide is generated from the explanation at the top of the file itself, so the two always say the same thing.

## WHY THIS FILE EXISTS

Fast checks of the variants service with a PRETEND database (no real database): the
shape it returns, that a save begins and commits, and that every failure rolls back
and gives the right labelled error.

## WHY IMPORTANT

The save is all-or-nothing and handles stock. These tests prove the safety steps
(ROLLBACK, the stale refusal, the duplicate label) really happen.

## DANGER

The pretend database answers by looking for words in the SQL. If the SQL in the
service changes shape, update the matching words here.

## WHAT IT SOLVES

Catches a missing ROLLBACK, a stale save that slips through, or a database
"already exists" error leaking out unlabelled.

## SYSTEM DESIGN PRINCIPLE

Unit tests for rules, route tests for wiring.

## RULES

1. No real database here.
2. One rule per test.

## PRACTICAL EXAMPLE

```
A save whose row-update touches 0 rows (somebody else changed it) must throw "stale"
and the log must show ROLLBACK and no COMMIT.
```

## WHERE USED

npm test -- variants.service

## HOW TO USE

```
cd apps/api && npm test -- variants.service   Expect: 6 passed.
```

## PIECE BY PIECE

```
fakeDb(handlers) = A PRETEND DRAWER: for each question it looks for a keyword and
                   answers with what we prepared; it writes every question in `log`.
1. readVariantSet  = SHOW THE TABLE: names, rows, labels.
2. no such product = AN UNKNOWN PRODUCT gives null.
3. good save       = BEGIN ... COMMIT, in that order.
4. stale           = THE ROW CHANGED UNDER US: ROLLBACK and "stale".
5. unknown row id  = A ROW THAT IS NOT THIS PRODUCT'S: refused.
6. duplicate       = THE DATABASE'S OWN "ALREADY THERE" becomes "duplicate".
```
