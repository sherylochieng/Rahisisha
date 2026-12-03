**FILE: apps/api/tests/helpers/salesKit.js**

RELATED FILES
- [salesKit.js](../../../tests/helpers/salesKit.js) the code
- [categoryKit.js](../../../tests/helpers/categoryKit.js) `signupTestShop`, [orderKit.js](../../../tests/helpers/orderKit.js) `makeOrder`, `asShop`
- Used by [sales.happy-path.test.js](../../../tests/sales.happy-path.test.js), [dashboard.overview.test.js](../../../tests/dashboard.overview.test.js), [sales.cross-tenant.test.js](../../../tests/isolation/sales.cross-tenant.test.js)

## WHY THIS FILE EXISTS
Three test files need the SAME small shop with known orders. Building it once keeps the numbers in one place.

## THE WORLD (cents)
| Order | Status | When | Items | Total | Customer |
|---|---|---|---|---|---|
| A | paid | today | 2 Kitenge dress at 150000 | 300000 | 1 |
| B | delivered | today | Kitenge dress 150000 + Handbag 140000 | 290000 | 2 |
| G | sent | today | Socks 50000 | 50000 | 1 again |
| E | paid | yesterday | Handbag 140000 | 140000 | 3 |
| F | delivered | 40 days ago | Old shoes 100000 | 100000 | 4 |
| C | created (unpaid) | today | Ghost item | 999900 | not counted |
| D | cancelled | today | Ghost item | 888800 | not counted |

Chats: one open where the customer spoke last (waiting), one open answered, one resolved.
Expected: today 640000 from 3 orders; 7 days 780000 from 4; 30 days 780000; customers 4, 3 new this week, 1 bought again; orders waiting 2 (A and E); chats waiting 1.

## LINE BY LINE
- `moveOrder` changes an order's `created_at` to another moment, to make yesterday and 40 days ago.
- `addOrderForCustomer` adds an order for an EXISTING customer, so "bought again" is real.
- `addChat` makes a conversation whose LAST message has a chosen direction, one hour after an earlier customer message.
- `buildSalesWorld(label)` signs up a fresh shop, builds the table above and returns `{ cookie, tenantId }`.

## WHEN SOMETHING GOES WRONG
A sales test is off by one order: add up the table above, then look at that order's `created_at`. Near midnight in Nairobi "today" can shift; run again after midnight.

## REUSE IN FUTURE PROJECTS
Any report test: build one world with known numbers, ask the endpoint, compare with sums done by hand.

## IF YOU ONLY READ THIS PART
One shop, seven orders, three chats, and the numbers written next to them.
