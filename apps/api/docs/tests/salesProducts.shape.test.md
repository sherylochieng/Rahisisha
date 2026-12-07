# **apps/api/tests/salesProducts.shape.test.js**: checks the profit and margin rules

*(Week 31 Day 1)*

**RELATED FILES**
- [apps/api/tests/salesProducts.shape.test.js](../../tests/salesProducts.shape.test.js): the tests. [salesProducts.service.md](../src/services/salesProducts.service.md): `shapeSalesProducts`, the pure part under test.

## WHAT THIS IS / WHY
Five tests (no database) for the one pure function that turns rows into table rows. A wrong profit here is a wrong number on the owner's screen.

| # | Test | Who is hurt if it fails |
|---|---|---|
| 1 | a fully costed product gets profit, margin, no missing units | owner sees wrong profit |
| 2 | no costed line: profit null, margin null | an invented profit of 0 |
| 3 | partly costed: only costed lines count, missing units reported | profit overstated |
| 4 | sold at a loss: negative profit and margin | a loss shown as "no cost" |
| 5 | no rows or missing numbers: empty list and zeros | a crash on an empty shop |

## HOW TO USE THIS WHEN A TEST FAILS
Money numbers: fix before anything else. Compare with the profit rule in [profit.service.md](../src/services/profit.service.md).

## LINE BY LINE
Each test passes one hand-made database row (strings for big numbers, like Postgres) and checks the whole answer row (`toEqual`). Test 3 uses 3 sold, 2 costed, profit 80000 on 200000 costed sales: margin 40.

## REUSE
Copy for any "rows to answer" function. Run: `node --experimental-vm-modules node_modules/jest-cli/bin/jest.js tests/salesProducts.shape.test.js`.

## IF YOU ONLY READ THIS PART
Profit is only what can be proved: costed lines. No cost means `null`, never 0.
