# profit.cross-tenant.test.js: one shop never sees another shop's profit

**File:** `apps/api/tests/isolation/profit.cross-tenant.test.js`   **Guide:** `apps/api/docs/tests/isolation/profit.cross-tenant.test.md`   **Added:** Week 30 Day 7 (Batch C3)

**RELATED FILES**
- [profit.cross-tenant.test.js](../../../tests/isolation/profit.cross-tenant.test.js): the tests
- [profit.service.md](../../src/services/profit.service.md): the query that must stay inside one shop
- [profit.happy-path.test.md](../profit.happy-path.test.md): the single-shop tests

## WHY THIS FILE EXISTS
Profit is the most private number a shop has. This proves shop B never sees shop A's profit, products or missing-cost counts, and that shop A still sees its own.

## DANGER
Part of the pre-push isolation set. A failure is urgent: row-level security or the shop-scoped connection is broken. Stop and fix before any push.

## HOW TO USE THIS WHEN A TEST FAILS
| Test | Who is hurt | Urgency | Fix first |
|---|---|---|---|
| 1 shop B sees nothing from shop A (and the name "Secret dress" is not in the answer) | every shop: margins leak | highest | RLS policy on `order_items` and `withTenant` |
| 2 shop A still sees its own (150,000 profit, 75%) | owners see nothing | high | the query or a too-strict lock |

## IF YOU ONLY READ THIS PART
Shop B gets zeros and an empty list, and the secret product name never appears.
