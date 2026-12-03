**FILE: apps/api/tests/isolation/sales.cross-tenant.test.js**

RELATED FILES: [sales.cross-tenant.test.js](../../../tests/isolation/sales.cross-tenant.test.js); code [salesStats.service.js](../../../src/services/salesStats.service.js), [sales.controller.js](../../../src/controllers/sales.controller.js), [dashboard.controller.js](../../../src/controllers/dashboard.controller.js); world [salesKit.md](../helpers/salesKit.md)

## WHAT THE TESTS DO
Two shops. Shop A has the sales world; shop B has nothing. Shop B must see only zeros; shop A must still see its own. Run: `npm test -- sales.cross-tenant`.

## HOW TO USE THIS WHEN A TEST FAILS
| Test read as a sentence | Who is hurt | Urgency | Fix first |
|---|---|---|---|
| shop B sees no sales from shop A | every shop's money is exposed | highest | a query not using `req.db`, or a missing policy |
| shop A sees its own sales | the lock became a wall | high | the query filter |
| shop B Overview shows no customers, waiting orders or chats from shop A | customer data leaks | highest | the Overview queries |
| shop A Overview still shows its own customers | owners see empty cards | high | the Overview queries |

Never edit these tests to make them pass: a failure here means a real leak.

## IF YOU ONLY READ THIS PART
Shop B must never see Shop A's money, customers or chats.

## UPDATE (Week 30 Day 5, Selling slowly)
Test 5 added: shop B, which has no products, gets an empty slowSellers list while shop A has a product, so a product name never leaks between shops. The file now expects 5 passed.
