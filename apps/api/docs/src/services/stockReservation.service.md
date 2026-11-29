# stockReservation.service.js: holding, releasing and selling stock safely

**FILE:** `apps/api/src/services/stockReservation.service.js`   **Added in:** Week 30 Day 3, Batch 2
**RELATED FILES:**
- Code: [stockReservation.service.js](../../../src/services/stockReservation.service.js)
- Uses: [stockHold.js](../../../src/utils/stockHold.js) ([guide](../utils/stockHold.md)), [orderLines.js](../../../src/utils/orderLines.js) ([guide](../utils/orderLines.md)), table from [migration 036](../../../../../sql/migrations/036_stock_holds_and_order_source.sql)
- Used by: [checkout.controller.js](../../../src/controllers/checkout.controller.js), [orderPayment.service.js](../../../src/services/orderPayment.service.js) ([guide](orderPayment.service.md)), [mpesa.callback.controller.js](../../../src/controllers/mpesa.callback.controller.js), [reconcile.service.js](../../../src/services/reconcile.service.js), [storefrontOptions.service.js](../../../src/services/storefrontOptions.service.js)
- Tests: [stockReservation.service.test.js](../../tests/stockReservation.service.test.md) (20) · [payments.stock.test.js](../../tests/payments.stock.test.md) · [checkout.holds.test.js](../../tests/checkout.holds.test.md) · [isolation](../../tests/isolation/stockReservation.cross-tenant.test.md) (5)
- [ADR-0004](../../../../../capstone/adr/ADR-0004-safe-stock-at-payment.md)

## 1. WHY THIS FILE EXISTS
Two shoppers can want the last dress at the same moment. This file is the shop assistant who keeps the dress aside (a HOLD) while the first shopper types the PIN, and who only takes it off the shelf (stock goes down) when the money really arrives.

## 2. WHY IMPORTANT
It is the only file that changes stock because of an order. It protects you from selling what you do not have, and protects the shopper from paying for something that is gone.

## 3. DANGER IF YOU OMIT IT (or break it)
Overselling (two paid orders, one dress), stock below zero, a dress held forever by a payment that failed, or a customer who paid and nothing recorded. Every one of these has a test and a mutation check behind it.

## 4. WHAT IT SOLVES (the functions)
| Function | Job |
|---|---|
| `heldQtySql(alias, excludeParam)` / `HELD_QTY_SQL` | The ONE piece of SQL that counts live holds (pending and not expired). Everyone reuses it. |
| `readLineAvailability(db, variantIds, {forUpdate, excludeOrderId})` | Per size: `{stock, held, available}`. With `forUpdate` it locks the rows in id order. |
| `findAvailabilityProblems(db, lines, options)` | The short sizes, using the pure `checkLinesStock`. |
| `expireStaleHolds(db)` | Tidies holds whose time ran out (status `expired`). |
| `placeHolds(db, orderId, lines)` | Writes or extends one pending hold per tracked size (upsert). |
| `ensureOrderHold(db, orderId)` | At the pay step: renews an expired hold if the stock is still free, else says what is short. |
| `releaseOrderHold(db, orderId)` | After a failed payment: free the hold, unless another payment attempt is still pending. |
| `confirmOrderStock(db, orderId)` | After money arrives: atomic decrement, a `sale` movement, hold confirmed, flag if short. |

## 5. SYSTEM DESIGN PRINCIPLE
**Reserve, then confirm** (ADR-007). A hold is a courtesy and does not lower stock. Stock drops only at payment, with one atomic statement `UPDATE ... SET stock = stock - $2 WHERE id = $1 AND stock >= $2` (plus the table CHECK `stock >= 0`). **Lazy expiry**: a hold counts only while `status='pending' AND expires_at > NOW()`, so there is no timer job (free Render sleeps). **Row locks in a fixed order** (`ORDER BY v.id`) so two checkouts queue instead of deadlocking.

## 6. RULES
1. A hold never changes `stock`. Only `confirmOrderStock` does.
2. Public stock words subtract live holds (see `storefrontOptions.service.js`).
3. `confirmOrderStock` NEVER throws for short stock (the money is already received). It flags `orders.stock_issue` and the order stays paid.
4. A failed payment releases the hold only if the order has no other pending attempt.
5. One pending hold per (order, size): the partial unique index refuses a second.
6. Every insert gets `tenant_id` from `current_setting('app.current_tenant')`; every function uses the shop-locked `db` it is given.
7. Quantities and sizes of the hold are rebuilt from the order's own rows (`ensureOrderHold`), never from the client.

## 7. PRACTICAL EXAMPLE
```
Mary and John both want the last dress (stock 1).
Mary checks out  -> hold 5 min (stock still 1, public page says "sold out")
John checks out  -> refused 409 "only 0 left"
Mary pays        -> stock 0, sale movement written, hold confirmed
Mary walks away  -> after 5 min her hold stops counting, the dress is for sale again
```

## 8. DECISIONS
- Lazy expiry instead of a timer (changed from the first plan: free Render sleeps, so a timer would not run). Cost: a tiny extra WHERE; benefit: nothing can be left stuck.
- Never throw at confirm: refusing money already received is worse than flagging it for a refund.
- Hold time is 5 minutes, one setting (`stockHold.js`).

## 9. WHERE USED
Checkout (check + hold), pay step (renew), M-Pesa callback and reconcile (release, confirm via `markOrderPaid`), public product stock words.

## 10. TRADEOFFS
+ Cannot oversell. + No background job. + Same lock order everywhere.
- A late payment after the hold expired and the item went to someone else: order is paid but flagged `stock_issue`; you refund or restock by hand.
- A busy last item makes the second shopper wait a few milliseconds on the row lock.

## 11. HOW TO USE
Always call inside the request's shop-locked transaction (`req.db`). Checkout: `expireStaleHolds` then `findAvailabilityProblems(db, lines, {forUpdate:true})` then insert order then `placeHolds`. Never call `confirmOrderStock` directly: use `markOrderPaid` (one place).

## 12. WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS
| Symptom | Likely cause | Where to look | Fix |
|---|---|---|---|
| Public page shows "sold out" for a long time | A pending hold with a far `expires_at`, or hold minutes set high | `SELECT * FROM stock_reservations WHERE status='pending'` and `STOCK_HOLD_MINUTES` | Wait, or `UPDATE ... SET status='released'` for that order |
| Stock is lower than expected | Two payments confirmed, or manual change | `inventory_movements` for the variant (`sale` rows with `reference_id`) | Compare with paid orders |
| `orders.stock_issue` is filled | Paid after the item was gone | The order row text "STOCK SHORT after payment" | Refund or restock, then clear the text |
| Test 19/20 fails | Atomic guard or `FOR UPDATE` removed | `confirmOrderStock` UPDATE and `readLineAvailability` | Restore both (mutation M1, M2 prove it) |
| Test 15 fails | Release ignores a second pending payment | `releaseOrderHold` | Restore the "other pending attempt" check |
| Test 2/11 fails | Expiry rule changed | `heldQtySql` condition | Must be `status='pending' AND expires_at > NOW()` |
| Hangs in tests | A transaction was left open | `stockKit.withLock` | It must ROLLBACK in its finally |

## 13. REUSE IN FUTURE PROJECTS
Cinema or event seats, hotel rooms, limited-edition drops, class places in a course booking site, appointment slots. Same idea: hold briefly, confirm on payment, one atomic decrement.

## PIECE BY PIECE
| Part | Real-life picture |
|---|---|
| Hold | A sticky note "reserved for Mary, 5 minutes" on the dress. |
| `readLineAvailability` | Counting dresses on the rail minus the ones with sticky notes. |
| `FOR UPDATE ... ORDER BY id` | Customers queue at the fitting room in numbered order, so nobody blocks each other in a circle. |
| `confirmOrderStock` | At the till: take the dress off the rail and write it in the sales book. |
| Flag `stock_issue` | A note on the receipt: "paid, but the dress was gone, call her". |


---
## FIX AFTER CI (Week 30 Day 3): the lock now has its own statement
**What happened:** CI failed test 10 (two checkouts for the last item at the same moment: both got 201). In Postgres a statement reads the data as it was when the statement STARTED, even if it then waits for a lock. The lock and the count of held items were one statement, so the second shopper waited for the first, but still counted holds from before the first hold was saved.
**Fix:** `readLineAvailability` with `forUpdate` first runs a statement that ONLY takes the locks (same id order), then a second statement counts stock and holds. The second statement starts after the wait, so it sees the first shopper's committed hold.
**Real life:** take the fitting-room key first (wait in the queue if needed), and only THEN count the dresses left.
**New test 21** makes that exact order of events happen every time (it failed on the old code on every run). The race test 10 had caught it only about 1 run in 12.
**Rule to keep:** never put the lock and the availability count in the same statement.
| Symptom | Cause | Fix |
|---|---|---|
| Race test 10 fails sometimes | Lock and count merged again into one query | Keep the lock in its own statement before the count (test 21 fails every time if you do this) |
