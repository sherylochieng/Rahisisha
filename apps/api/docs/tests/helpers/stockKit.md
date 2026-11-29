# stockKit.js: the test kit for anything that touches stock

**FILE:** `apps/api/tests/helpers/stockKit.js`   **Added in:** Week 30 Day 3, Batch 2
**RELATED FILES:** Code [stockKit.js](../../../tests/helpers/stockKit.js) · used by [stockReservation.service.test.js](../../../tests/stockReservation.service.test.js), [orderPayment.service.test.js](../../../tests/orderPayment.service.test.js), [payments.stock.test.js](../../../tests/payments.stock.test.js), [checkout.holds.test.js](../../../tests/checkout.holds.test.js), [isolation test](../../../tests/isolation/stockReservation.cross-tenant.test.js) · guide index: [stockReservation.service.md](../../src/services/stockReservation.service.md)

## 1. WHY THIS FILE EXISTS
Five test files need the same setup: a shop, a product with sizes, an order, a payment attempt, and a tidy-up. Writing it five times is the repeat you asked me to avoid.

## 2. WHY IMPORTANT
If setup differs between files, a test can pass in one and fail in another for the wrong reason. One kit means one truth.

## 3. DANGER IF YOU OMIT IT
Copied setup drifts, tests leave rows behind, and the isolation hook starts failing on leftovers.

## 4. WHAT IT SOLVES
`testPool`, `withLock(tenantId, fn)` (runs `fn(db)` inside a transaction locked to that shop), `makeTenant`, `makeProduct(tenantId, {name, priceCents, sizes:[{label, stock, priceCents}]})` returning `{productId, ids}`, `makeOrder`, `makeAttempt`, readers `stockOf`, `holdsOf`, `movementsOf`, `orderRow`, `cleanup(tenantIds)`, `closeStockKit()`.

## 5. SYSTEM DESIGN PRINCIPLE
**Test fixtures as a shared helper (DRY)** and **tests go through the same shop lock as real code**, so row-level security is exercised, not bypassed.

## 6. RULES
1. Every test creates its own shop and calls `cleanup` in `afterAll`.
2. `withLock` must ROLLBACK before releasing the connection if the function failed (a failed transaction cannot run more SQL, which once made the suite hang).
3. Close the pool with `closeStockKit()` in the last `afterAll`.

## 7. PRACTICAL EXAMPLE
```js
const t = await makeTenant('a');
const { ids } = await makeProduct(t, { sizes: [{ label: 'M', stock: 1 }] });
const orderId = await makeOrder(t, [{ variantId: ids[0], quantity: 1, unitPriceCents: 250000 }]);
```

## 8. DECISIONS
Real database, no mocks: the dangerous part is SQL (locks, atomic UPDATE, RLS), and a mock would hide exactly that.

## 9. WHERE USED
The five test files listed above.

## 10. TRADEOFFS
+ Short, readable tests. - Needs the test database up (the same one the other tests use).

## 11. HOW TO USE
Import what you need, build the scene, call the code under test, read the result with `stockOf` / `holdsOf`.

## 12. WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS
| Symptom | Likely cause | Where to look | Fix |
|---|---|---|---|
| A whole suite hangs | A connection never released | `withLock` finally block | ROLLBACK first, then reset the setting |
| "relation does not exist" | Test database lacks migration 036 | `psql ... -f sql/migrations/036_...sql` | Apply it, or rebuild with `scripts/reset-db.sh` |
| Leftover shops/rows | `cleanup` not called | `afterAll` | Add it |
| Isolation hook complains | Leftover data in a table | `cleanup` list of tables | Add the table to cleanup |

## 13. REUSE IN FUTURE PROJECTS
Any project with multi-tenant data: one helper file that builds a tenant, its data and removes it afterwards.

## PIECE BY PIECE
| Part | Real-life picture |
|---|---|
| `makeTenant` | Opening a new test shop. |
| `makeProduct` | Stocking the rail with sizes. |
| `makeOrder` / `makeAttempt` | A customer at the till with a basket and a payment in progress. |
| `cleanup` | Closing the shop and sweeping the floor. |
