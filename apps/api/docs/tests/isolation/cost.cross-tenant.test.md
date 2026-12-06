**FILE: apps/api/tests/isolation/cost.cross-tenant.test.js** (Week 30 Day 7, Batch C2: cost price per size)

## RELATED FILES
- [apps/api/tests/isolation/cost.cross-tenant.test.js](../../../tests/isolation/cost.cross-tenant.test.js): the test this guide explains.
- [apps/api/src/services/variants.service.js](../../../src/services/variants.service.js): the code under test
- sql/SCHEMA.sql: the row-level security policies on product_variants and order_items
- [apps/api/tests/isolation/variants.cross-tenant.test.js](../../../tests/isolation/variants.cross-tenant.test.js): the older two-shop tests of sizes and stock
- [apps/api/tests/variants.cost.test.js](../../../tests/variants.cost.test.js): the single-shop cost tests

## WHY THIS FILE EXISTS
Proves one shop can never see or change another shop's costs, through the API and through the database itself.

## WHY IMPORTANT
A cost is the most private number a shop has. Shop B learning shop A's margins, or editing them, would be a serious breach.

## DANGER
If row-level security or the product lookup let another shop through, every shop's margins could be read or rewritten by a competitor with an account.

## WHAT IT SOLVES
Real life: two dress shops in the same market both use Rahisisha. Neither may see the other's costs.

## SYSTEM DESIGN
Isolation test layer. Two throw-away shops. The API side uses real HTTP; the database side opens a connection as the normal app user with shop B's id set (app.current_tenant) and tries to read shop A's rows. Defence in depth: API check plus database policy.

## SYSTEM DESIGN PRINCIPLE
Defence in depth and least privilege: the test checks both doors, so one broken door is caught by the other test.

## RULES
Another shop gets 404 (not 403, so it cannot even tell the product exists); its attempt changes nothing; the database shows it zero rows.

## WHY IT IS USED
Runs in the pre-push hook (npm run test:isolation) and in CI.

## PRACTICAL EXAMPLE
cd apps/api && node --experimental-vm-modules node_modules/jest-cli/bin/jest.js --runInBand tests/isolation/cost.cross-tenant.test.js

## DECISIONS
Why both HTTP and SQL: the HTTP test proves the app, the SQL test proves the database would still refuse if the app had a bug.

## WHERE USED
npm run test:isolation

## TRADEOFFS
Gain: proves privacy end to end. Cost: needs two shops per run.

## HOW TO USE
Postgres running with the schema; run the command above; 3 tests pass.

## REUSE IN FUTURE PROJECTS
1) Salon app: two salons, costs of their products. 2) School shop: two schools. Copy the file; change the route and table.

## WHEN SOMETHING GOES WRONG
Symptom: a test shows shop B can read A's cost: stop and fix first. Check that the policy tenant_isolation exists on product_variants (psql: \d product_variants) and that the controller reads through req.db (the tenant-scoped connection).

## EXPLAINED PIECE BY PIECE
Setup creates shop A with a cost and shop B. Test 1 tries the API as B. Test 2 tries the database as B. Test 3 proves A is untouched.

## LINE BY LINE

```js
setup (beforeAll)
```
Shop A creates a product and saves a plain stock row with cost 111111; shop B exists too.

```js
test 1
```
Shop B reads and writes A's product through the API: both answer 404, and the cost number never appears.

```js
test 2
```
Opens a database connection as the normal app user with shop B's id; selects A's size and order lines: zero rows each (the policies work).

```js
test 3
```
Reads A's cost back as A: still 111111.

## How to use this when a test fails
Read the test name as a sentence, find its row, see who is affected.

| Test | Who is hurt if it fails | Urgency |
|---|---|---|
| 1 | Another shop can read or change your costs | Critical: stop and fix |
| 2 | The database no longer protects costs if the app has a bug | Critical |
| 3 | Your cost was changed by someone else | Critical |

Start with the most urgent row; fix the code, not the test, unless you really changed the rule.

## IF YOU ONLY READ THIS PART
Another shop cannot read or write your costs, at the API or at the database.
