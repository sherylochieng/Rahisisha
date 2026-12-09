# orderPayment.service.js: the one place where an order becomes PAID

**FILE:** `apps/api/src/services/orderPayment.service.js`   **Added in:** Week 30 Day 3, Batch 2
**RELATED FILES:** Code [orderPayment.service.js](../../../src/services/orderPayment.service.js) · uses [stockReservation.service.js](../../../src/services/stockReservation.service.js) ([guide](stockReservation.service.md)) · used by [mpesa.callback.controller.js](../../../src/controllers/mpesa.callback.controller.js) ([guide](../controllers/mpesa.callback.controller.md)) and [reconcile.service.js](../../../src/services/reconcile.service.js) ([guide](../../../../../docs/guides/payment-safety-and-reconcile.md)) · test [orderPayment.service.test.js](../../tests/orderPayment.service.test.md) · [payments.stock.test.js](../../tests/payments.stock.test.md) · [ADR-0004](../../../../../capstone/adr/ADR-0004-safe-stock-at-payment.md)

## 1. WHY THIS FILE EXISTS
Safaricom can tell us "paid" in two ways: the callback (they call us) and reconcile (we ask them). Before, each had its own copy of "mark the order paid". Now both call `markOrderPaid`, and the stock step could be added in ONE place.

## 2. WHY IMPORTANT
Money and stock must change together or not at all. This function does both in the caller's transaction, so a rollback undoes both.

## 3. DANGER IF YOU OMIT IT
Two copies drift. One path takes the stock, the other forgets, and you sell the same dress twice only when the callback is late and reconcile is the one that notices.

## 4. WHAT IT SOLVES
`markOrderPaid(db, orderId)`: sets the order `paid` only if it is still `created`, then calls `confirmOrderStock`. Returns `{ short }` (the sizes that were short, normally empty).

## 5. SYSTEM DESIGN PRINCIPLE
**DRY and separation of concerns**: payment routes decide WHEN an order is paid; this service decides WHAT happens when it is. **Idempotent**: calling it twice cannot take stock twice, because the second call finds the order no longer `created`.

## 6. RULES
1. Only an order with status `created` can become `paid`; otherwise it throws `order could not be marked paid` (the caller's transaction rolls back).
2. Stock confirmation runs in the same transaction.
3. Short stock never throws: the order is paid and flagged.

## 7. PRACTICAL EXAMPLE
```js
await db.query('BEGIN');
const { short } = await markOrderPaid(db, attempt.order_id); // paid + stock taken
await db.query('COMMIT');
```

## 8. DECISIONS
Throw when the order is not open: silently continuing could mark attempts paid for an order that was cancelled.

## 9. WHERE USED
`applyPayment` in the callback controller; the paid branch in `reconcile.service.js`.

## 10. TRADEOFFS
+ One place. - A new payment channel (card) must call it too, or it will forget stock. That is the rule to remember.

## 11. HOW TO USE
Call it right after you have verified the amount, inside the transaction that records the payment attempt as paid.

## 12. WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS
| Symptom | Likely cause | Where to look | Fix |
|---|---|---|---|
| Test 2 fails | Status guard removed | The `WHERE status='created'` | Restore |
| Test 3 fails (stock sold twice) | Guard or rowCount check removed | `rowCount !== 1` throw | Restore |
| Test 5 fails | Stock step moved outside the transaction | Where `confirmOrderStock` is called | It must use the same `db` |
| Order paid but stock not lower | A payment path does not call this | grep `status = 'paid'` in src | Route it through `markOrderPaid` |

## 13. REUSE IN FUTURE PROJECTS
Any "payment succeeded" side effect (send ticket, unlock course, extend subscription): one function, every payment channel calls it.

## PIECE BY PIECE
| Part | Real-life picture |
|---|---|
| Status UPDATE | Stamping "PAID" on the receipt, but only once. |
| `confirmOrderStock` | Taking the dress off the rail as the stamp goes down. |
| The throw | The cashier refusing to stamp a receipt that was already stamped or voided. |

## Week 31 Day 3 addition (how customers buy)
markOrderPaid(db, orderId, confirm = {}) gained an optional third argument: `{ method, by, markedBy, code }`.
- **Why:** the Payments page must say "Confirmed by M-Pesa" or "Confirmed by you", and the owner's Mark as paid must record who, when and the optional code. Keeping it in this ONE function means the stock rule and the payment record can never drift apart.
- **What did not change:** the M-Pesa callback and the reconcile job still call it with two arguments. They get the defaults method 'stk' and confirmed by 'mpesa'. The same single UPDATE now also writes `paid_method`, `paid_confirmed_by`, `paid_marked_by`, `paid_marked_at` and `mpesa_code` (never a second UPDATE, so a half-written record is impossible).
- **New caller:** `markPaidByOwner` in manualPayment.service.js, with by 'owner'.
- **If something goes wrong:** a database error naming `orders_paid_owner_chk` means a caller passed by 'owner' without the time; this function sets both together, so look for a hand-written UPDATE elsewhere.
