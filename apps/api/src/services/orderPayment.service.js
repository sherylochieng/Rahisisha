// =============================================================================
// FILE: apps/api/src/services/orderPayment.service.js   (Week 30 Day 3, Batch 2: safe stock at payment)
// =============================================================================
//
// RELATED FILES
//   explained in : apps/api/docs/src/services/orderPayment.service.md
//   calls        : apps/api/src/services/stockReservation.service.js (confirmOrderStock)
//   used by      : apps/api/src/controllers/mpesa.callback.controller.js (applyPayment)
//                  apps/api/src/services/reconcile.service.js (reconcileAttempt)
//                  apps/api/src/services/manualPayment.service.js (markPaidByOwner: the owner confirms a payment made by hand, Week 31 Day 3)
//   tested by    : apps/api/tests/orderPayment.service.test.js
//                  apps/api/tests/mpesa.callback.test.js, reconcile.service.test.js (unchanged)
//   decision     : capstone/adr/ADR-0004-safe-stock-at-payment.md
//
// WHY THIS FILE EXISTS
//   "The order is paid" used to be written in TWO places: the M-Pesa callback and the
//   reconcile job each had their own UPDATE. Adding "and take the stock" to both would
//   have made two copies of a money rule. Now both call this ONE function.
//
// WHY IMPORTANT
//   Every sale in Rahisisha ends here. If the order is marked paid but the stock is not
//   reduced (or the other way round), the shop sells goods it does not have or loses
//   track of money. One function means one place to get it right.
//
// DANGER (what breaks without it, and what could go wrong in it)
//   1. It MUST run inside the caller's open transaction, after the wallet credit and
//      the attempt are written. If it throws, the caller rolls everything back (the
//      payment is not recorded and Safaricom's retry or the reconcile will try again).
//   2. It throws ONLY when the order was not in the 'created' state (someone else just
//      paid it). It never throws because stock is short: confirmOrderStock flags that
//      instead (money already arrived).
//   3. It does not credit the wallet. The callers do that first; this file only settles
//      the order and the stock.
//
// WHAT IT SOLVES
//   markOrderPaid(db, orderId) -> { short: [...] }
//   "Mark the order paid, take the stock, tell me anything that could not be taken."
//
// SYSTEM DESIGN
//   Layer: service (orchestrates one money-adjacent step).
//     callback / reconcile -> markOrderPaid -> UPDATE orders -> confirmOrderStock -> Postgres
//   Takes: the shop-locked connection inside a transaction, and the order id.
//   Returns: the lines that were short (usually []).
//   Must never: open or commit a transaction itself, credit the wallet, or swallow the
//   "order could not be marked paid" error.
//
// SYSTEM DESIGN PRINCIPLE
//   DRY and single source of truth for "an order becomes paid". Composition: it calls the
//   stock service instead of containing stock SQL (separation of concerns). The caller
//   owns the transaction (a service never commits behind the caller's back).
//
// RULES
//   1. The status change is "WHERE status = 'created'": only an open order can be paid.
//      It must change exactly ONE row, otherwise throw (the same message as before:
//      'order could not be marked paid'), so existing rollback behaviour is unchanged.
//   2. Stock is taken only AFTER the order is marked paid, so a failed status change
//      never reduces stock.
//
// WHY IT IS USED
//   Both payment paths needed identical behaviour. A shared function makes that true by
//   construction, and a test proves it.
//
// PRACTICAL EXAMPLE
//   Safaricom confirms KES 2,500 for order O1 (1 dress, size M):
//     credit wallet -> close attempt -> markOrderPaid(db, O1)
//     -> order status 'paid', stock of M: 1 -> 0, movement -1, hold 'confirmed'.
//
// DECISIONS
//   - Rejected: also crediting the wallet in here. The wallet credit uses the
//     checkout request id as its reference and differs slightly between the two callers;
//     merging that was not needed and would risk the money path.
//   - Kept: the old error message, so the callers' tests and logs still match.
//
// WHERE USED
//   mpesa.callback.controller.js (applyPayment) and reconcile.service.js (reconcileAttempt).
//
// TRADEOFFS
//   + One rule, two callers, one test. - The callers still repeat the wallet and attempt
//     steps (they differ slightly); a future clean-up could unify them too.
//
// HOW TO USE
//   Inside a transaction, after crediting the wallet and closing the attempt:
//     await markOrderPaid(db, attempt.order_id);
//
// REUSE IN FUTURE PROJECTS
//   (a) A ticketing app: "mark the booking paid and issue the ticket numbers".
//   (b) A school fee tracker: "mark the invoice paid and reduce the balance".
//   Copy the file, replace confirmOrderStock with your own "after paid" step.
//   Specific to Rahisisha: the 'created' to 'paid' statuses. General: one function, one
//   transition, caller owns the transaction.
//   First test to run: tests/orderPayment.service.test.js.
//
// WHEN SOMETHING GOES WRONG
//   - Symptom: "order could not be marked paid" in the logs. Cause: the order was no
//     longer 'created' (already paid or cancelled). The caller rolls back; this is the
//     existing safety. Look at: orders.status and payment_attempts for that order.
//   - Symptom: an order is paid but stock did not drop. Cause: the order has no lines
//     with a size row (stock not tracked), or the order was marked paid by other code.
//     Look at: inventory_movements where reference_id = the order id.
// =============================================================================

// EXPLAINED PIECE BY PIECE
//   markOrderPaid = (1) flip the order to paid, only if it is still open; (2) take the
//                   stock; (3) report anything short.

import { confirmOrderStock } from './stockReservation.service.js';

// markOrderPaid(db, orderId)
//   db      : the shop-locked connection, inside the caller's open transaction
//   orderId : the order that has just been paid
// Returns { short } where short is a list of lines that could not be taken (usually []).
//   confirm : (Week 31 Day 3, optional) HOW it was paid and WHO confirmed it, so the Payments page can say
//             "Confirmed by M-Pesa" or "Confirmed by you". Shape: { method, by, markedBy, code }.
//             Left out = the M-Pesa callback and reconcile job, which have always called it with two arguments:
//             method 'stk', confirmed by 'mpesa'. So those callers did not change.
//             Real life: the same PAID stamp, plus a line on the slip: "paid by prompt, confirmed by the bank"
//             or "paid at the till, confirmed by the owner (code QWE12ABCD3)".
export async function markOrderPaid(db, orderId, confirm = {}) {
  const how = {
    method: confirm.method ?? 'stk',
    by: confirm.by ?? 'mpesa',
    markedBy: confirm.markedBy ?? null,
    code: confirm.code ?? null,
  };
  // Step 1: the status change. "AND status = 'created'" means only an OPEN order can be
  // paid. Real life: you can stamp PAID on a slip only once.
  // The same single UPDATE also writes how it was paid (never a second UPDATE: a half-written
  // record would show "Paid" with no "confirmed by"). paid_marked_at is set only for the owner
  // (the database check orders_paid_owner_chk demands it).
  const updated = await db.query(
    `UPDATE orders
        SET status = 'paid', updated_at = NOW(),
            paid_method = $2, paid_confirmed_by = $3,
            paid_marked_by = $4,
            paid_marked_at = CASE WHEN $3 = 'owner' THEN NOW() ELSE NULL END,
            mpesa_code = $5
      WHERE id = $1 AND status = 'created'`,
    [orderId, how.method, how.by, how.markedBy, how.code]
  );

  // Exactly one row must change. Zero means it was already paid or not open; a half
  // update would leak money, so we throw and the caller's transaction rolls back.
  if (updated.rowCount !== 1) {
    throw new Error('order could not be marked paid');
  }

  // Step 2: take the stock (atomic per size) and settle the holds. Never throws for a
  // stock reason; it returns what was short so the caller can log it.
  const short = await confirmOrderStock(db, orderId);

  return { short };
}
