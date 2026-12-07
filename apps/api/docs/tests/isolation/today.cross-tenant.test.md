# **apps/api/tests/isolation/today.cross-tenant.test.js**: one shop never sees another shop's Today page

*(Week 31 Day 1, the "Needs you today" page, API part)*

**RELATED FILES**
- [today.cross-tenant.test.js](../../../tests/isolation/today.cross-tenant.test.js): the tests. [today.service.md](../../src/services/today.service.md): the reads that must stay inside one shop. [today.routes.md](../../src/routes/today.routes.md): the mount that gives each request its shop.
- [profit.cross-tenant.test.md](profit.cross-tenant.test.md): the sibling test it is modelled on.

## WHY THIS FILE EXISTS
The Today page lists customer names, chat messages, products and sales. If one shop saw another's rows it would be a privacy breach. It runs in the pre-push hook with the other isolation tests.

## DANGER
A failure is urgent: row-level security or the shop-scoped connection is broken. Stop and fix before any push.

## HOW TO USE THIS WHEN A TEST FAILS
| Test | Who is hurt | Urgency | Fix first |
|---|---|---|---|
| 1 shop B sees zeros, an empty list and none of the secret words (Sally, Sam, the message, the product, the dress) | every shop: customers and sales leak | highest | RLS policies and `withTenant` on the `/v1/today` mount |
| 2 shop A still sees its own four kinds (counts 1 each, all 4) | owners see nothing | high | the queries or a too-strict lock |

## IF YOU ONLY READ THIS PART
Shop B gets zeros and none of shop A's words; shop A still sees its own.

---

## UPDATE (Week 31 Day 1): tests 3 and 4
*Added, nothing removed.* 3) Shop B searching for Shop A's customer, item and message words gets nothing on every tile. 4) Shop B gets no categories and an empty page 2 is just an empty list. If either fails, a new query lost its tenant scope: this is urgent (one shop would see another shop's customers). Check that the route still goes through `withTenant` and that the new builders use `req.db`.
