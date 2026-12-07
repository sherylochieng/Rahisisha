# **apps/api/tests/salesProducts.happy-path.test.js**: proves the Sales table, All time and the Profit tile

*(Week 31 Day 1)*

**RELATED FILES**
- [apps/api/tests/salesProducts.happy-path.test.js](../../tests/salesProducts.happy-path.test.js): the tests.
- [salesProducts.service.md](../src/services/salesProducts.service.md), [salesProductsParams.md](../src/services/salesProductsParams.md), [salesPeriods.md](../src/services/salesPeriods.md), [salesStats.service.md](../src/services/salesStats.service.md), [sales.controller.md](../src/controllers/sales.controller.md).

## WHAT THIS IS / WHY
Fifteen tests on a real database with three shops: "SalesProducts" (3 products, mixed costs, an unpaid order, a 10-day-old and a 40-day-old sale), an empty shop and a shop with 25 products.

| # | Proves | Who is hurt if it fails |
|---|---|---|
| 1 | default: 7 days, most sales first, counted orders only | wrong first view |
| 2 | the table adds up to the Sales total | numbers disagree on one page |
| 3 | profit uses only costed lines; no cost means null | invented profit |
| 4, 5 | sort by units, profit, name; a made-up sort falls back | wrong order; security |
| 6 | search by name, `%` and `_` are plain letters | cannot find a product |
| 7, 8 | category filter, none, and the category menu counts | wrong category group |
| 9 | periods 7d, 30d, all change the window | wrong tab results |
| 10 | 20 per page, total, past-the-end moves to the last page, no row repeated | missing or doubled products |
| 11 | empty shop: empty table, no menu | crash for a new shop |
| 12 | bad period 400, no login 401 | open endpoint |
| 13 | All time: every counted order, 30 bars, previous 0 | wrong lifetime total |
| 14 | Profit tile matches the table | tile and table disagree |
| 15 | the four old periods still work | regression |

## HOW TO USE THIS WHEN A TEST FAILS
Find the row; read the matching part of [salesProducts.service.md](../src/services/salesProducts.service.md). Money rows (2, 3, 13, 14) are urgent; 12 is a security row.

## LINE BY LINE
`beforeAll` makes the three shops and their orders (`makeOrder`, then `setCost` and `moveOrder` to set cost prices and move orders back in time). Helpers `getP`, `getS`, `names`, `row` keep each test to one or two lines. Counted orders in the main shop: 6 (the `created` one is not a sale), sales 950,000 in 7 days; profit 180,000 = Alpha 80,000 + Beta 100,000.

## REUSE
Copy the pattern: build a small known shop, move rows in time, assert exact numbers. Run: `node --experimental-vm-modules node_modules/jest-cli/bin/jest.js tests/salesProducts.happy-path.test.js --runInBand`.

## IF YOU ONLY READ THIS PART
The table, All time and the Profit tile all add up to the same money, and profit is never guessed.
