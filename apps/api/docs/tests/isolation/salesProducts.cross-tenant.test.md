# **apps/api/tests/isolation/salesProducts.cross-tenant.test.js**: one shop cannot see another shop's sales

*(Week 31 Day 1)*

**RELATED FILES**
- [apps/api/tests/isolation/salesProducts.cross-tenant.test.js](../../../tests/isolation/salesProducts.cross-tenant.test.js): the tests.
- [salesProducts.service.md](../../src/services/salesProducts.service.md), [orderLineSql.md](../../src/services/orderLineSql.md): the queries that must stay inside one shop.

## WHAT THIS IS / WHY
Three tests with two shops (A sells "Secret kanga", B sells "Plain mug"). Search and All time are new ways to reach data; they must stay inside the shop.

| # | Proves | If it fails |
|---|---|---|
| 1 | each shop sees only its own products in the table | URGENT: one shop sees another's sales |
| 2 | shop B searching "kanga" finds nothing; its category menu is its own | URGENT |
| 3 | All time totals and best sellers are per shop | URGENT |

## HOW TO USE THIS WHEN A TEST FAILS
Stop and fix first: a new query lost its tenant scope. Check the route is behind `withTenant` and the service uses `req.db`.

## LINE BY LINE
`beforeAll` signs up two shops and makes one delivered order each. Each test calls the endpoint with one shop's cookie and compares names and totals.

## REUSE
Every new endpoint that reads shop data gets a two-shop test like this. Run: `node --experimental-vm-modules node_modules/jest-cli/bin/jest.js tests/isolation/salesProducts.cross-tenant.test.js --runInBand`.

## IF YOU ONLY READ THIS PART
Two shops, two answers, never mixed. A failure here is the most urgent kind.
