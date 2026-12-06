**FILE: apps/api/tests/checkout.cost.test.js** (Week 30 Day 7, Batch C2: cost price per size)

## RELATED FILES
- [apps/api/tests/checkout.cost.test.js](../../tests/checkout.cost.test.js): the test this guide explains.
- [apps/api/src/controllers/checkout.controller.js](../../src/controllers/checkout.controller.js): writes order_items.cost_cents
- [apps/api/src/utils/orderLines.js](../../src/utils/orderLines.js): costForLine copies the size cost onto the line
- [apps/api/src/services/variants.service.js](../../src/services/variants.service.js): where the owner sets the cost
- sql/migrations/043_cost_price.sql: adds the columns
- [apps/api/tests/checkout.stock.test.js](../../tests/checkout.stock.test.js): the older checkout tests (same shape)

## WHY THIS FILE EXISTS
Proves that when a buyer orders, each order line remembers what that size cost the shop AT THAT MOMENT, and that changing the cost later does not rewrite old orders.

## WHY IMPORTANT
This snapshot is what makes profit reports honest. Without it, a cost change next month would change last month's profit.

## DANGER
If the snapshot were read live instead of copied, every old profit figure would move whenever a cost is edited. If it were not saved, profit could only be guessed.

## WHAT IT SOLVES
Real life: a dress cost KES 700 in May and KES 800 in June. May's orders must still say 700.

## SYSTEM DESIGN
API test layer (Jest + supertest) against the real Postgres. Flow: buyer HTTP -> checkout controller -> resolveOrderLines -> INSERT order_items(cost_cents). The test reads order_items back through a connection with this shop's id set (the database only shows a shop its own rows).

## SYSTEM DESIGN PRINCIPLE
Snapshot at the moment of the event; test the stored row, not just the HTTP answer.

## RULES
A line copies the cost of its own size; no cost set means NULL (never 0); a later cost change affects only later orders.

## WHY IT IS USED
Runs with npm test and in CI.

## PRACTICAL EXAMPLE
cd apps/api && node --experimental-vm-modules node_modules/jest-cli/bin/jest.js --runInBand tests/checkout.cost.test.js

## DECISIONS
Why read order_items directly: the buyer answer does not (and must not) include the cost.

## WHERE USED
npm test -- checkout.cost

## TRADEOFFS
Gain: proves the stored fact. Cost: reads the table directly with the shop id set.

## HOW TO USE
Postgres running with the schema from sql/SCHEMA.sql; run the command above; 4 tests pass.

## REUSE IN FUTURE PROJECTS
1) Salon app: snapshot the cost of the products used when a booking is made. 2) School shop: snapshot the uniform cost at sale. Copy the file and the helper; change the route and table.

## WHEN SOMETHING GOES WRONG
Symptom: cost_cents is null although you set a cost. Cause: the checkout SELECT of sizes does not include cost_cents, or the INSERT does not write it. Where: checkout.controller.js. Symptom: an old order shows the new cost: something reads product_variants.cost_cents when displaying, instead of order_items.cost_cents.

## EXPLAINED PIECE BY PIECE
Setup creates a shop with a plain product and a sized product. A buy helper places an order. A reader gets the stored cost of an order. Four tests follow.

## LINE BY LINE

```js
makeProduct(name, sizes)
```
Creates an active product and saves its sizes (with costs) through the real sizes route.

```js
buy(items)
```
Places a real buyer order through /v1/storefront/:slug/checkout and returns the order id.

```js
storedCosts(orderId)
```
Reads the real stored order lines as this shop (shop id set on the connection), because a buyer answer must never show costs.

```js
test 1
```
A plain product: the one stock row's cost (180000) is on the line, with the price 250000 next to it.

```js
test 2
```
No cost typed: the line stores null, not 0.

```js
test 3
```
Two sizes in one basket: S gets 60000 and M gets 90000 (rows ordered by label).

```js
test 4
```
Order, change the cost from 70000 to 80000, order again: first stays 70000, second is 80000.

## How to use this when a test fails
Read the test name as a sentence, find its row, see who is affected.

| Test | Who is hurt if it fails | Urgency |
|---|---|---|
| 1 | Profit cannot be worked out from sales | High |
| 2 | Unset costs show fake 100% profit | High |
| 3 | Mixed baskets get the wrong profit | Medium |
| 4 | Old profit rewrites itself whenever a cost is edited | High: fix first |

Start with the most urgent row; fix the code, not the test, unless you really changed the rule.

## IF YOU ONLY READ THIS PART
Each order line stores the size cost at the time of sale; later edits do not change it.
