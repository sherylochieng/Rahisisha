// =============================================================================
// FILE: apps/api/src/services/stockReservation.service.js   (Week 30 Day 3, Batch 2: safe stock at payment)
// =============================================================================
//
// RELATED FILES
//   explained in : apps/api/docs/src/services/stockReservation.service.md
//   calls        : apps/api/src/utils/stockHold.js (how long a hold lasts)
//                  apps/api/src/services/checkoutStock.service.js (checkLinesStock: the pure check)
//   used by      : apps/api/src/controllers/checkout.controller.js (check, hold, re-hold)
//                  apps/api/src/services/orderPayment.service.js (confirm when paid)
//                  apps/api/src/controllers/mpesa.callback.controller.js (release on failure)
//                  apps/api/src/services/reconcile.service.js (release on failure)
//                  apps/api/src/services/storefrontOptions.service.js (HELD_QTY_SQL: shoppers see stock minus holds)
//   database     : sql/migrations/011_create_stock_reservations.sql, 036_stock_holds_and_order_source.sql
//   tested by    : apps/api/tests/stockReservation.service.test.js
//                  apps/api/tests/isolation/stockReservation.cross-tenant.test.js
//   decision     : capstone/adr/ADR-0004-safe-stock-at-payment.md
//
// WHY THIS FILE EXISTS
//   Two shoppers must never both buy the last dress. This file is the ONE place that
//   knows how stock is held, checked, sold and released. Checkout, the M-Pesa callback
//   and the reconcile job all call it instead of each writing their own stock SQL.
//
// WHY IMPORTANT
//   Before this file, stock was only LOOKED AT when an order was made and was never
//   reduced after payment. A shop could sell the same size M forever. This file closes
//   that gap with two layers: a HOLD (a courtesy so shoppers see "sold out" while
//   someone is paying) and an ATOMIC DECREASE at payment (the real safety).
//
// DANGER (what breaks without it, and what could go wrong in it)
//   1. Without it: oversold stock, wrong "Only 2 left" notes, and sales you cannot pack.
//   2. confirmOrderStock runs INSIDE the payment transaction. It must never throw for a
//      stock reason: the customer's money has already arrived, and a throw would roll
//      the payment back. It flags the order (stock_issue) instead.
//   3. Locks: readLineAvailability(..., forUpdate) locks size rows in id order. Two
//      shoppers asking for the same sizes queue up instead of deadlocking.
//   4. Every query runs through the shop-locked connection (row level security), so one
//      shop can never hold or sell another shop's stock.
//
// WHAT IT SOLVES
//   findAvailabilityProblems : "is everything in this basket really available right now?"
//   placeHolds               : "keep these items aside for this order for 5 minutes"
//   ensureOrderHold          : "the shopper took too long; hold again, or tell them it is gone"
//   releaseOrderHold         : "the payment failed; put the items back on the shelf"
//   confirmOrderStock        : "the money arrived; take the items off the shelf for good"
//   HELD_QTY_SQL             : "how many of this size are being held right now" (as SQL)
//
// SYSTEM DESIGN
//   Layer: service (thin database shell around the pure checks).
//     Shopper phone -> checkout.controller -> THIS FILE -> Postgres
//     M-Pesa callback / reconcile -> orderPayment.service -> THIS FILE -> Postgres
//   Takes: a shop-locked db connection + order and line data. Returns plain results.
//   Must never: decide prices (orderLines.js), read the browser's stock, or leak a raw
//   stock number to a shopper (it returns problems, the pure core words them).
//   Scaling: one query per call for the whole basket. With 10,000 shops, RLS and the
//   indexes on (variant_id, status) and (order_id) keep each call to that shop's rows.
//   Two requests at once: row locks (FOR UPDATE) for the check, and the atomic
//   "UPDATE ... WHERE stock >= n" for the sale. Even if the hold logic had a bug, the
//   decrease can never take stock below zero (the table also has CHECK stock >= 0).
//
// SYSTEM DESIGN PRINCIPLE
//   Reserve then confirm (ADR-007), defence in depth (hold + atomic decrease + CHECK),
//   lazy expiry (a hold only counts while expires_at is in the future), idempotency (a
//   repeated call cannot sell twice because the caller only runs it once per paid order),
//   single source of truth (the "held" SQL lives only here).
//
// RULES
//   1. Available to a shopper = stock minus the quantity of OTHER shoppers' live holds.
//   2. A hold is live only while status = 'pending' AND expires_at > NOW().
//   3. Stock goes down ONLY in confirmOrderStock, with "WHERE stock >= quantity".
//   4. A product with no size rows (stock not tracked) is never held and never reduced.
//   5. Releasing never changes stock (holds never changed it).
//   6. Failed payments release the hold only when no OTHER payment for the order is
//      still pending (the shopper may be paying twice from two phones).
//   7. Never remove or rewrite old rows: a hold ends as 'confirmed', 'released' or
//      'expired'; history stays.
//
// WHY IT IS USED
//   Without it the checkout, callback and reconcile code would each contain their own
//   copy of this SQL and the next change would miss one of them.
//
// PRACTICAL EXAMPLE
//   Last dress, size M: stock = 1.
//   Wanjiru checks out: available 1, quantity 1 -> hold (5 min).
//   Achieng looks: available = 1 - 1 = 0 -> her page says "Sold out".
//   Wanjiru pays: stock 1 -> 0, a 'sale' movement of -1 is logged, the hold is 'confirmed'.
//   If Wanjiru's payment had failed: the hold is 'released', available is 1 again.
//
// DECISIONS
//   - Rejected: reducing stock when the hold starts. Shoppers who never pay would drain
//     stock. ADR-007 already chose "stock never drops until the payment is confirmed".
//   - Rejected: a background job to expire holds. A free server sleeps, so a timer is
//     unreliable. Expiry is by comparison (expires_at > NOW()), and old rows are tidied
//     by expireStaleHolds whenever checkout runs.
//   - Rejected: throwing when stock is short at confirmation. The money is real; a throw
//     would undo the payment. We flag the order and log what happened.
//
// WHERE USED
//   checkout.controller.js, orderPayment.service.js, the M-Pesa callback and reconcile
//   (release), storefrontOptions.service.js (public stock words).
//
// TRADEOFFS
//   + Correct under races, no timer, one place for the rules.
//   - Late payment after the hold expired AND the item sold to someone else leaves a
//     paid order that cannot be fulfilled; it is flagged (stock_issue) for a refund.
//     The 5-minute hold makes this rare; if it appears often, raise STOCK_HOLD_MINUTES.
//
// HOW TO USE
//   // at checkout, inside BEGIN ... COMMIT on the shop-locked connection:
//   const problems = await findAvailabilityProblems(db, lines, { forUpdate: true });
//   if (problems.length) { ROLLBACK; return 409 }
//   ... insert the order ...
//   await placeHolds(db, orderId, lines);
//   // when the shopper taps Pay:   const problems = await ensureOrderHold(db, orderId);
//   // when payment fails:          await releaseOrderHold(db, orderId);
//   // when payment is confirmed:   const short = await confirmOrderStock(db, orderId);
//
// REUSE IN FUTURE PROJECTS
//   (a) A salon booking app: "variants" become time slots; hold a slot while the deposit
//       is paid, confirm on payment, release on failure. (b) A farm produce marketplace:
//       hold 5 bags of maize for a buyer while their M-Pesa confirms.
//   Copy: this file, utils/stockHold.js, the two migrations, the pure check in
//   checkoutStock.service.js. Rename: variant_id/product_variants to your stock table.
//   Specific to Rahisisha: order_items, inventory_movements and the cents prices.
//   General: hold, check under lock, atomic decrease, lazy expiry.
//   Env: STOCK_HOLD_MINUTES (optional). First test to run: stockReservation.service.test.js.
//
// WHEN SOMETHING GOES WRONG
//   - Symptom: an item shows "Sold out" but nobody is buying. Cause: stale pending holds
//     that have not expired yet (< 5 minutes) or hold rows for an order that is stuck.
//     Look at: SELECT * FROM stock_reservations WHERE status = 'pending'. Fix: wait for
//     expires_at, or UPDATE ... SET status = 'released' for that order.
//   - Symptom: an order is paid but stock did not drop. Cause: the order has no
//     variant_id lines (stock not tracked) or markOrderPaid was bypassed. Look at:
//     inventory_movements for the order id.
//   - Symptom: orders.stock_issue is filled. Cause: payment arrived after the hold
//     expired and the item was gone. Fix: refund the customer or restock and pack.
//   - Symptom: "deadlock detected". Cause: locks taken in a different order. Fix: keep
//     the ORDER BY v.id in readLineAvailability.
// =============================================================================

// EXPLAINED PIECE BY PIECE
//   heldQtySql              = the SQL words for "how many are being held right now".
//   HELD_QTY_SQL            = the same, ready for a table called v (public stock words).
//   trackedLines            = only the lines whose stock we count.
//   readLineAvailability    = ask the database how much of each size is really free.
//   findAvailabilityProblems= turn that into "what is short" using the pure check.
//   expireStaleHolds        = tidy holds whose time has run out.
//   placeHolds              = write or extend the holds for an order.
//   ensureOrderHold         = hold again when the shopper is slow, or say it is gone.
//   releaseOrderHold        = give the items back after a failed payment.
//   confirmOrderStock       = take the items off the shelf after a successful payment.

import { holdMinutes } from '../utils/stockHold.js';
import { checkLinesStock } from './checkoutStock.service.js';
import { displayName } from '../utils/orderLines.js';

// -----------------------------------------------------------------------------
// heldQtySql(alias, excludeParam)
//   Builds the SQL text that counts live holds on a size.
//   alias        : the name of the product_variants table in the query ('v')
//   excludeParam : like '$2::uuid' to ignore ONE order's own holds, or null for none
//   A hold is live when it is pending AND its time has not run out.
//   The text only joins fixed words and a placeholder; no shopper input goes in it.
//   Real life: counting the "reserved" cards on a rack, ignoring the one you wrote
//   yourself.
// -----------------------------------------------------------------------------
export function heldQtySql(alias = 'v', excludeParam = null) {
  const ignoreOwn = excludeParam
    ? `AND (${excludeParam} IS NULL OR r.order_id IS DISTINCT FROM ${excludeParam})`
    : '';
  return `COALESCE((SELECT SUM(r.quantity)::int
                      FROM stock_reservations r
                     WHERE r.variant_id = ${alias}.id
                       AND r.status = 'pending'
                       AND r.expires_at > NOW()
                       ${ignoreOwn}), 0)`;
}

// The ready-made version for queries where the sizes table is called v. Used by the
// public shop readers so a shopper sees stock minus holds.
export const HELD_QTY_SQL = heldQtySql('v');

// trackedLines(lines): the lines that have a size row, i.e. stock we count.
// A line with variantId null is "stock not tracked" and is never held or reduced.
const trackedLines = (lines) => lines.filter((l) => l.variantId);

// -----------------------------------------------------------------------------
// readLineAvailability(db, variantIds, { forUpdate, excludeOrderId })
//   One query for all the sizes in the basket.
//   Returns Map variantId -> { stock, held, available }.
//   forUpdate      : true locks these size rows until COMMIT/ROLLBACK, so two shoppers
//                    asking at once take turns. Only use it inside a transaction.
//   excludeOrderId : ignore this order's own holds (when it re-checks itself).
//   ORDER BY v.id  : always lock in the same order, so two baskets can never wait on each
//                    other in a circle (a deadlock).
//   `$1::uuid[]`   : the whole list of ids as one value.
// -----------------------------------------------------------------------------
export async function readLineAvailability(db, variantIds, { forUpdate = false, excludeOrderId = null } = {}) {
  if (variantIds.length === 0) return new Map();

  // (FIX, Week 30 Day 3, after CI caught it) THE LOCK GETS ITS OWN STATEMENT.
  // Before, the lock and the count of held items were ONE statement. In Postgres a
  // statement reads the data as it was when the statement STARTED, even if it then waits
  // for a lock. So the second shopper waited for the first, but still counted holds as
  // they were BEFORE the first shopper's hold was saved, and both got in (about 1 run in
  // 12 in the race test). Now: statement 1 only takes the locks (waiting if needed).
  // Statement 2 starts AFTER the wait, so it sees the first shopper's committed hold.
  // REAL LIFE: first take the fitting-room key (wait in the queue if needed), and only
  // THEN count the dresses left, never the other way round.
  if (forUpdate) {
    await db.query(
      `SELECT v.id
         FROM product_variants v
        WHERE v.id = ANY($1::uuid[]) AND v.deleted_at IS NULL
        ORDER BY v.id
          FOR UPDATE OF v`,
      [variantIds]
    );
  }

  const { rows } = await db.query(
    `SELECT v.id, v.stock, ${heldQtySql('v', '$2::uuid')} AS held
       FROM product_variants v
      WHERE v.id = ANY($1::uuid[]) AND v.deleted_at IS NULL
      ORDER BY v.id`,
    [variantIds, excludeOrderId]
  );

  const out = new Map();
  for (const r of rows) {
    // Never negative: if holds exceed stock (they should not), show 0, not -1.
    out.set(r.id, { stock: r.stock, held: r.held, available: Math.max(0, r.stock - r.held) });
  }
  return out;
}

// -----------------------------------------------------------------------------
// findAvailabilityProblems(db, lines, options)
//   The database shell around the pure check in checkoutStock.service.js.
//   Returns [] when everything is available, otherwise the problems (sold_out,
//   not_enough) keyed by line key, ready for problemsToDetails.
//   A size that disappeared since the shopper loaded the page is not in the Map, and
//   checkLinesStock counts it as 0 available.
// -----------------------------------------------------------------------------
export async function findAvailabilityProblems(db, lines, options = {}) {
  const tracked = trackedLines(lines);
  const availability = await readLineAvailability(db, tracked.map((l) => l.variantId), options);
  return checkLinesStock(lines, availability);
}

// -----------------------------------------------------------------------------
// expireStaleHolds(db) -> number of holds tidied
//   Marks this shop's pending holds whose time ran out as 'expired'. They no longer
//   count anyway (readers compare expires_at); this only keeps the table tidy.
//   Runs under the shop lock, so it only ever touches this shop's rows.
// -----------------------------------------------------------------------------
export async function expireStaleHolds(db) {
  const res = await db.query(
    `UPDATE stock_reservations
        SET status = 'expired'
      WHERE status = 'pending' AND expires_at <= NOW()`
  );
  return res.rowCount;
}

// -----------------------------------------------------------------------------
// placeHolds(db, orderId, lines)
//   Writes one hold per tracked line, for holdMinutes() from now.
//   ON CONFLICT ... DO UPDATE: if this order already has a pending hold for the size,
//   extend it and set the quantity (the unique index from migration 036 makes this
//   the only possible shape). No second row, no double hold.
//   tenant_id comes from the shop lock itself (current_setting), so the code cannot
//   pass the wrong shop; the row level security policy checks it again.
// -----------------------------------------------------------------------------
export async function placeHolds(db, orderId, lines) {
  const minutes = holdMinutes();
  for (const line of trackedLines(lines)) {
    await db.query(
      `INSERT INTO stock_reservations
              (tenant_id, variant_id, order_id, quantity, status, expires_at)
       VALUES (current_setting('app.current_tenant', TRUE)::UUID,
               $1, $2, $3, 'pending', NOW() + make_interval(mins => $4))
       ON CONFLICT (order_id, variant_id) WHERE status = 'pending' AND order_id IS NOT NULL
       DO UPDATE SET quantity = EXCLUDED.quantity, expires_at = EXCLUDED.expires_at`,
      [line.variantId, orderId, line.quantity, minutes]
    );
  }
}

// -----------------------------------------------------------------------------
// readOrderLines(db, orderId)
//   Rebuilds the tracked lines of an existing order from order_items (the receipt),
//   grouped per size. The key is the size id: the pay step only needs a stable key.
// -----------------------------------------------------------------------------
async function readOrderLines(db, orderId) {
  const { rows } = await db.query(
    `SELECT variant_id, SUM(quantity)::int AS quantity,
            MIN(product_name) AS product_name, MIN(variant_label) AS variant_label
       FROM order_items
      WHERE order_id = $1 AND variant_id IS NOT NULL
      GROUP BY variant_id
      ORDER BY variant_id`,
    [orderId]
  );
  return rows.map((r) => ({
    key: r.variant_id,
    productId: null,
    variantId: r.variant_id,
    sized: Boolean(r.variant_label),
    name: r.product_name,
    variantLabel: r.variant_label || '',
    quantity: r.quantity,
  }));
}

// -----------------------------------------------------------------------------
// ensureOrderHold(db, orderId) -> problems[] ([] = the order is held and ready to pay)
//   Called when the shopper taps Pay. The order may have been created minutes ago, so
//   the hold may have expired. This re-checks the stock (ignoring the order's own
//   holds), and either refreshes the hold for another full period or reports what is
//   gone. Must run inside BEGIN ... COMMIT on the shop-locked connection.
//   Real life: "You took your time, let me check the dress is still here... yes, I'll
//   keep it another five minutes."
// -----------------------------------------------------------------------------
export async function ensureOrderHold(db, orderId) {
  await expireStaleHolds(db);
  const lines = await readOrderLines(db, orderId);
  if (lines.length === 0) return []; // nothing tracked: nothing to hold

  const problems = await findAvailabilityProblems(db, lines, { forUpdate: true, excludeOrderId: orderId });
  if (problems.length > 0) return problems;

  await placeHolds(db, orderId, lines);
  return [];
}

// -----------------------------------------------------------------------------
// releaseOrderHold(db, orderId) -> number of holds released
//   Puts the items back on the shelf after a FAILED payment. Stock itself never
//   changed, so only the hold rows change. RULE 6: if another payment for this order is
//   still pending, keep the hold (that payment may still succeed).
// -----------------------------------------------------------------------------
export async function releaseOrderHold(db, orderId) {
  const res = await db.query(
    `UPDATE stock_reservations
        SET status = 'released'
      WHERE order_id = $1 AND status = 'pending'
        AND NOT EXISTS (
              SELECT 1 FROM payment_attempts p
               WHERE p.order_id = $1 AND p.status = 'pending')`,
    [orderId]
  );
  return res.rowCount;
}

// -----------------------------------------------------------------------------
// confirmOrderStock(db, orderId) -> [{ variantId, quantity, name }]  (the SHORT lines)
//   THE SALE. Called inside the payment transaction, right after the order becomes paid.
//   For each size on the order:
//     UPDATE product_variants SET stock = stock - qty WHERE id = ... AND stock >= qty
//   The WHERE makes it atomic: if two payments confirm at the same moment, the database
//   serialises them and only one finds enough stock. A success also writes a 'sale'
//   movement (negative quantity) so the owner can see why the number changed.
//   If a size has too little stock (a late payment after the hold expired and the item
//   went to someone else), it is NOT reduced, the line is returned as SHORT, and the
//   order gets a stock_issue note. It never throws for stock reasons: the money is real.
//   Finally the order's pending holds become 'confirmed'.
// -----------------------------------------------------------------------------
export async function confirmOrderStock(db, orderId) {
  // The order's tracked lines, in id order (the same lock order everywhere).
  const lines = await readOrderLines(db, orderId);
  const short = [];

  for (const line of lines) {
    // THE ATOMIC STEP. rowCount 1 = we took the stock; 0 = not enough was left.
    const taken = await db.query(
      `UPDATE product_variants
          SET stock = stock - $2, updated_at = NOW()
        WHERE id = $1 AND stock >= $2`,
      [line.variantId, line.quantity]
    );

    if (taken.rowCount === 1) {
      // The audit trail: negative = stock removed. reference_id ties it to the order.
      await db.query(
        `INSERT INTO inventory_movements
                (tenant_id, variant_id, type, quantity, reference_id, note)
         VALUES (current_setting('app.current_tenant', TRUE)::UUID,
                 $1, 'sale', $2, $3, 'sold by checkout')`,
        [line.variantId, -line.quantity, orderId]
      );
    } else {
      short.push({ variantId: line.variantId, quantity: line.quantity, name: displayName(line) });
    }
  }

  // The holds have done their job. (Also covers holds that were never created.)
  await db.query(
    `UPDATE stock_reservations SET status = 'confirmed'
      WHERE order_id = $1 AND status = 'pending'`,
    [orderId]
  );

  // Leave a lasting note for the shop owner. Kept in stock_issue (not the delivery note,
  // which the shopper can overwrite).
  if (short.length > 0) {
    const text = 'STOCK SHORT after payment: ' + short.map((s) => `${s.quantity} x ${s.name}`).join(', ');
    await db.query('UPDATE orders SET stock_issue = $2 WHERE id = $1', [orderId, text]);
  }

  return short;
}
