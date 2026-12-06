**FILE: apps/api/tests/variants.cost.test.js** (Week 30 Day 7, Batch C2: cost price per size)

## RELATED FILES
- [apps/api/tests/variants.cost.test.js](../../tests/variants.cost.test.js): the test this guide explains.
- [apps/api/src/services/variants.service.js](../../src/services/variants.service.js): reads and saves the size cost
- [apps/api/src/controllers/variants.controller.js](../../src/controllers/variants.controller.js): checks costCents
- sql/migrations/043_cost_price.sql: adds the columns
- [apps/api/tests/variants.routes.test.js](../../tests/variants.routes.test.js): the older tests of the same route (sizes and stock)
- [apps/api/tests/isolation/cost.cross-tenant.test.js](../../tests/isolation/cost.cross-tenant.test.js): the two-shop version of these checks

## WHY THIS FILE EXISTS
Proves the cost of each size is stored, read back, kept when a save does not mention it, cleared on purpose, refused when it is nonsense, and never shown to buyers.

## WHY IMPORTANT
Cost is the base of every profit number. If it is saved wrongly, every profit figure the owner sees is wrong, and she makes pricing decisions from it.

## DANGER
If the "left out keeps the cost" rule broke, saving a size table from an older page would silently erase every cost. If the buyer-privacy test failed, a shopper could see what the shop paid.

## WHAT IT SOLVES
Real life: Amina types cost 1,200 for size S. Next week she changes the stock of size S from another screen. Her cost must still say 1,200.

## SYSTEM DESIGN
API test layer (Jest + supertest) running the real app against the real local Postgres with row-level security. Flow: test -> HTTP -> route -> controller -> service -> product_variants. Each test file makes its own throw-away shop.

## SYSTEM DESIGN PRINCIPLE
Test through the public door (HTTP), not the internals; one shop per file so tests cannot disturb each other; guard the privacy rule with a test, not only with code.

## RULES
Costs are whole cents >= 0 or null; left out means keep; null means clear; 0 is allowed and different from not set; no response to a buyer may contain a cost.

## WHY IT IS USED
Runs with npm test and in CI. It is the safety net for the C2 batch.

## PRACTICAL EXAMPLE
cd apps/api && npx jest tests/variants.cost.test.js --runInBand

## DECISIONS
Why HTTP and not the service directly: the controller check (validation) is part of the promise. Why a fresh shop: no shared state between files.

## WHERE USED
cd apps/api && npm test -- variants.cost

## TRADEOFFS
Gain: real behaviour including the database. Cost: needs Postgres running (slower than pure tests).

## HOW TO USE
1) Postgres running with the schema from sql/SCHEMA.sql. 2) cd apps/api && npx jest tests/variants.cost.test.js --runInBand. 3) 7 tests should pass.

## REUSE IN FUTURE PROJECTS
1) Salon app: same file for the cost of each service. 2) School shop: cost of each uniform size. Copy the file, change the route and the fields. Copy checklist: the test, categoryKit helpers, a Postgres built from your schema.

## WHEN SOMETHING GOES WRONG
Symptom: every test fails with "column cost_cents does not exist". Cause: your local database was built before migration 043. Fix: run bash scripts/reset-db.sh or the migration. Symptom: only the privacy test fails: someone added cost_cents to a storefront query; remove it there.

## EXPLAINED PIECE BY PIECE
Setup makes a shop and a product. Helpers get and put the sizes. Seven tests follow, each one rule.

## LINE BY LINE

```js
test('1. a size saved with a cost shows that cost when read back...')
```
Saves two sizes (one with 120000 cents = KES 1,200, one without) and reads them back: [120000, null].

```js
test('2. saving again WITHOUT mentioning cost keeps the stored cost')
```
Re-saves with a changed stock but no costCents. The cost must still be 120000 (the service keeps the old value when the field is left out).

```js
test('3. sending costCents null clears the cost...')
```
null means clear, on purpose; the other size gets 90000. Proves null and left-out behave differently.

```js
test('4. a negative or decimal cost is refused with 400...')
```
-1, 12.5 and the text '1200' all give 400 and nothing changes.

```js
test('5. a cost of 0 is allowed...')
```
0 is stored as 0, not turned into null.

```js
test('6. a new size can be added together with its cost')
```
A row without an id is a new size; its cost is saved with it.

```js
test('7. the public product page never contains a cost')
```
Reads the buyer-facing product answer and checks that neither the cost field names (`cost_cents`, `costCents`) nor the cost numbers (90000, 150000) appear anywhere in it. It does not search for the plain word "cost", because this test's own shop and product are named "Cost ...".

## How to use this when a test fails
Read the test name as a sentence, find its row, see who is affected.

| Test | Who is hurt if it fails | Urgency |
|---|---|---|
| 1 | Every profit figure is wrong | High: fix first |
| 2 | Costs are erased silently by older pages | High |
| 3 | Owner cannot clear a wrong cost | Medium |
| 4 | Bad numbers reach the books | High |
| 5 | Free items show as unknown cost | Low |
| 6 | New sizes lose their cost | Medium |
| 7 | Shoppers can see what the shop paid | High: privacy |

Start with the most urgent row; fix the code, not the test, unless you really changed the rule.

## IF YOU ONLY READ THIS PART
Seven tests lock the cost rules: stored, kept, cleared, refused, zero allowed, new size, private.
