**FILE: apps/api/tests/isolation/stock.adjust.cross-tenant.test.js** (Week 30 Day 5, Batch C1c)

## RELATED FILES
- [apps/api/tests/isolation/stock.adjust.cross-tenant.test.js](../../../tests/isolation/stock.adjust.cross-tenant.test.js) the tests
- [stock.cross-tenant.test.md](stock.cross-tenant.test.md) the same proof for Add stock and the list (if present in your docs)
- [stock.adjust.routes.test.md](../stock.adjust.routes.test.md) the single-shop tests

## WHAT THIS IS
Three tests with two real shops. Run: `cd apps/api; npm test -- stock.adjust.cross`. Expect 3 passed. It also runs in your pre-push isolation set.

## HOW TO USE THIS WHEN A TEST FAILS
A failure here is URGENT: one shop can change or see another shop's stock. Stop, do not push, and look at row level security, `withTenant` and that the service uses `req.db`.
1. Shop B Reduce on shop A's size must be 404 and A stays at 6.
2. Shop B Count on shop A's size must be 404 and A stays at 6.
3. A's history has no stray line, and B's recent changes never name A's product.

## IF YOU ONLY READ THIS PART
Right id, wrong shop, must be 404. Always.
