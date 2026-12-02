/**
 * ============================================================
 * FILE: apps/api/src/services/receiptBackfill.service.js
 * ============================================================
 *
 * RELATED FILES
 *   - apps/api/docs/src/services/receiptBackfill.service.md   (this file explained, line by line)
 *   - apps/api/src/controllers/mpesa.callback.controller.js    (CALLS this when a late callback arrives)
 *   - apps/api/src/services/reconcile.service.js               (settles a payment WITHOUT a receipt, which is why this exists)
 *   - apps/api/src/controllers/checkout.controller.js          (the receipt page reads mpesa_reference through loadOrderStatus)
 *   - apps/api/src/controllers/orderDelivery.controller.js     (the owner order screen reads the same column)
 *   - apps/api/tests/receiptBackfill.test.js                   (proves every rule below)
 *   - apps/api/docs/tests/receiptBackfill.test.md              (the test explained)
 *   - sql/SCHEMA.sql                                           (payment_attempts, and the unique index on mpesa_reference)
 *
 * WHY THIS FILE EXISTS
 *   One small job: when Safaricom's callback arrives AFTER the payment was already
 *   marked paid by a quiet check (reconcile.service.js), save the M-Pesa receipt
 *   code on that attempt. Nothing else. No wallet, no order, no amount.
 *
 * WHY IMPORTANT
 *   The shopper's receipt page and the owner's order screen both show the M-Pesa
 *   code. Since the payment screen now asks Safaricom quietly every 10 seconds
 *   from 15 seconds on, a quiet check often settles the payment BEFORE the
 *   callback. A query answer carries no receipt, so the attempt was stored with
 *   an empty mpesa_reference and the late callback was ignored ("not pending").
 *   The shopper saw "Payment received" with no code. This file closes that gap.
 *
 * DANGER
 *   1. It writes into payment_attempts, a money table. It must NEVER change the
 *      status, the amount, the wallet or the order. Only mpesa_reference, and only
 *      when it is empty. Any extra column here is a bug.
 *   2. The callback is not signed. So we never trust it alone: the controller asks
 *      Safaricom first ("is it really paid?") and only then calls this file.
 *   3. The amount in the callback must equal the amount we asked for. A mismatch
 *      stores nothing (a human looks at it).
 *   4. A receipt already on the attempt is NEVER overwritten.
 *   5. NO console calls here, on purpose. Never log a receipt, an amount or a
 *      checkout id.
 *
 * WHAT IT SOLVES
 *   Real life: Amina's shopper pays KES 1,500 on her phone. 15 seconds later the
 *   screen's quiet check asks Safaricom, hears "paid" and shows the receipt page.
 *   Safaricom's callback with receipt QGH7XYZ123 arrives 6 seconds later. Before:
 *   ignored, so no code ever. Now: the code is saved and the shopper's "Get my
 *   M-Pesa code" tap (or the automatic try) shows it.
 *
 * SYSTEM DESIGN
 *   Architecture: layered Express API, this is a SERVICE (business rule + SQL).
 *   Flow:
 *     Safaricom -> POST /callbacks/mpesa/:shopId -> mpesa.callback.controller
 *        -> queryStkStatus (second lock) -> [receiptBackfill.service]* -> Postgres
 *     Shopper phone -> GET order status -> checkout.controller -> payment_attempts.mpesa_reference
 *   In: a database handle locked to ONE shop (req.db) and the parsed callback
 *       { checkoutRequestId, resultCode, amountCents, receipt }.
 *   Out: 'saved' | 'skipped'. Never throws for a harmless repeat.
 *   Must never: touch the wallet, the order, the stock or the attempt status.
 *   Depends on it: only the callback controller. A change of the return values
 *   needs the controller and the test updated together.
 *   Scale: 1 shop or 10,000 shops, it is one indexed row lookup by
 *   checkout_request_id inside the shop lock. Two callbacks at once are safe
 *   (FOR UPDATE on the attempt plus UPDATE ... WHERE mpesa_reference IS NULL).
 *   Where in Rahisisha: second half of the payment chain, next to
 *   reconcile.service.js (settles without a receipt) and the callback (settles
 *   with a receipt).
 *
 * SYSTEM DESIGN PRINCIPLE
 *   - Least privilege: the function can change ONE column and nothing else.
 *   - Idempotency: running it twice changes nothing the second time.
 *   - Defence in depth: Safaricom asked first (controller), amount compared here,
 *     database unique index on (tenant_id, mpesa_reference) as the last guard.
 *   - Single source of truth: the receipt lives in payment_attempts only.
 *
 * RULES
 *   1. Only an attempt that is already 'paid' and has NO receipt is touched.
 *   2. The callback must say success (ResultCode 0) and carry a receipt.
 *   3. The amount must equal the attempt's amount_cents.
 *   4. UPDATE only ... WHERE mpesa_reference IS NULL (never overwrite).
 *   5. A unique violation (this receipt belongs to another order) is a harmless
 *      skip, the same way the callback treats it.
 *
 * WHY IT IS USED
 *   Called by handleMpesaCallback when it finds the attempt is not 'pending'.
 *   Without it that branch just answers "Accepted" and the receipt is lost.
 *
 * PRACTICAL EXAMPLE
 *   const result = await backfillReceipt(req.db, cb);   // 'saved' | 'skipped'
 *
 * DECISIONS
 *   - A separate file, not more lines in the callback controller: the callback
 *     file moves money and is already long; this one only labels a paid attempt.
 *   - We do NOT use the reconcile service for this: it settles pending attempts.
 *   - result_desc stays 'paid_confirmed_by_query' so an auditor can still see how
 *     the payment was settled.
 *   - The wallet entry was written with the checkout id as its reference. We do
 *     not rewrite wallet history.
 *
 * WHERE USED
 *   controllers/mpesa.callback.controller.js (handleMpesaCallback).
 *
 * TRADEOFFS
 *   + The receipt appears for most quiet-check payments, no money code touched.
 *   - One extra Safaricom query per late callback (only when the receipt is
 *     missing). A payment whose callback never arrives still has no code; the
 *     shopper's M-Pesa SMS has it.
 *
 * HOW TO USE
 *   import { backfillReceipt } from '../services/receiptBackfill.service.js';
 *   // inside a request that already has req.db locked to the shop,
 *   // AFTER Safaricom said the payment is really paid:
 *   const outcome = await backfillReceipt(req.db, cb);
 *
 * REUSE IN FUTURE PROJECTS
 *   1. Salon booking app that takes deposits: a "late bank notice fills in the
 *      reference on an already-confirmed booking". Copy this file, rename
 *      payment_attempts to deposits and mpesa_reference to bank_reference.
 *   2. School fee tracker: a parent is marked paid from a bank query, the SMS
 *      with the transaction code arrives later. Same pattern.
 *   Specific to Rahisisha: M-Pesa, the shop lock, payment_attempts. General: "an
 *   idempotent, single-column fill-in that never overwrites".
 *   Copy checklist: this file, the unique index, one test that sends the late
 *   notice twice. First test to run: tests/receiptBackfill.test.js.
 *
 * WHEN SOMETHING GOES WRONG
 *   Symptom: the receipt page still has no code after a payment.
 *   Likely causes: (a) the callback never reached us (check Render logs for a POST
 *   to /callbacks/mpesa/<shop> at that time); (b) Safaricom did not confirm
 *   "paid" when asked, so the controller skipped this file; (c) amounts differ.
 *   Where to look: payment_attempts row for the order (status, mpesa_reference,
 *   result_desc). Fix: (a)/(b) nothing to fix in code, the shopper has the SMS;
 *   (c) a human reviews the payment.
 *
 * AI AUDIT NOTE
 *   Written by AI at Sheryl's request. It writes into a money table (one text
 *   column), so it belongs in the money audit. Sheryl must re-read every line.
 * ============================================================
 *
 * EXPLAINED PIECE BY PIECE (real life: the cashier who staples the slip later)
 *   The shopper already got her goods and the till says PAID (the quiet check).
 *   A few seconds later the printed M-Pesa slip arrives. The cashier does not
 *   touch the till or the stock. She only staples the slip to the sale, and only
 *   if nothing is stapled yet and the amounts match.
 */

// A transaction rollback that never hides the real error.
async function rollback(db) {
  try { await db.query('ROLLBACK'); } catch { /* connection already gone */ }
}

// -------------------------------------------------------------
// PIECE 1: backfillReceipt(db, cb)
// -------------------------------------------------------------
// What: saves cb.receipt on a paid attempt that has no receipt yet.
// Why: see WHY THIS FILE EXISTS.
// Danger: writes to a money table, so ONLY mpesa_reference is changed.
// Real life: the cashier staples the slip after the sale was already rung up.
// Returns 'saved' or 'skipped'.
export async function backfillReceipt(db, cb) {
  // GUARD 1: the callback must be a success that carries a receipt and an amount.
  // A failed callback (ResultCode not 0) has no receipt to save.
  if (!cb || cb.resultCode !== 0 || !cb.receipt || !Number.isInteger(cb.amountCents)) return 'skipped';

  try {
    await db.query('BEGIN');

    // Lock the attempt row so two callbacks at the same moment cannot both write.
    // RLS (the shop lock on db) means another shop's attempt is simply not found.
    const { rows } = await db.query(
      `SELECT id, status, amount_cents, mpesa_reference
         FROM payment_attempts
        WHERE checkout_request_id = $1
          FOR UPDATE`,
      [cb.checkoutRequestId]
    );
    const attempt = rows[0];

    // GUARD 2: only an attempt that is already paid and still has no code.
    // pending/failed attempts are the callback controller's own business.
    if (!attempt || attempt.status !== 'paid' || attempt.mpesa_reference) {
      await db.query('COMMIT');
      return 'skipped';
    }

    // GUARD 3: the amount must be the one WE asked for (whole cents).
    // Real life: the slip says 150 but the sale was 1,500, so a human must look.
    if (cb.amountCents !== Number(attempt.amount_cents)) {
      await db.query('COMMIT');
      return 'skipped';
    }

    // THE ONLY WRITE: the receipt, and only while it is still empty.
    const result = await db.query(
      `UPDATE payment_attempts
          SET mpesa_reference = $2, updated_at = NOW()
        WHERE id = $1 AND mpesa_reference IS NULL`,
      [attempt.id, cb.receipt]
    );
    await db.query('COMMIT');
    return result.rowCount === 1 ? 'saved' : 'skipped';
  } catch (err) {
    await rollback(db);
    // 23505 = this receipt already belongs to another attempt in this shop.
    // The database refused a repeat: harmless, and we never print its message.
    if (err && err.code === '23505') return 'skipped';
    throw err;
  }
}
