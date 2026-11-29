// =============================================================================
// FILE: apps/api/src/services/checkoutStock.service.js   (Week 30 Day 3, Batch 4c-5a)
// =============================================================================
//
// WHY THIS FILE EXISTS
//   Until now a shopper could put 5 dresses in the basket, pay, and only then would the
//   owner discover she had 2. This file is the "is it really on the shelf?" check that
//   runs when the shopper presses Pay, BEFORE an order slip is written and before any
//   M-Pesa prompt is sent.
//   Real life: the shop assistant glances at the shelf before writing the sale slip:
//   "Sorry, we only have 2 left" is a kind thing to hear BEFORE you have paid.
//
// WHY IMPORTANT
//   1. It protects the shopper (no payment for goods that are not there).
//   2. It protects the owner (no refunds, no angry messages, no lost trust).
//   3. It makes the stock numbers the owner types in the sizes table actually mean
//      something: they now change what shoppers are allowed to buy.
//
// DANGER
//   1. THIS IS A PRE-CHECK, NOT A RESERVATION. Stock is not reduced when an order is made
//      (that arrives with reservations and atomic decrement in Batch 5, ADR-007). Two
//      shoppers pressing Pay in the same second for the last item can both pass this check.
//      It stops the common mistake (buying what is clearly gone), not the exact race.
//   2. NEVER LEAK EXACT STOCK. The public rule is: labels only, and the real number only when
//      it is low (3 or fewer, LOW_STOCK_AT). A shopper asking for 11 when 10 are left must be
//      told "not enough", not "10 left", or anyone could read a shop's exact stock by probing.
//   3. A product with NO size rows means "stock not tracked" and must ALWAYS be allowed.
//      Otherwise every product made before the sizes feature would become unbuyable.
//   4. Always pass req.db (the shop-locked connection) so row level security applies.
//
// WHAT IT SOLVES
//   Input : wanted = Map { productId => quantity }, a Map of known product names
//   Output: [] when everything can be bought, or a list of problems like
//           [{ productId, name, reason: 'sold_out' | 'not_enough', left: 2 | null }]
//
// SYSTEM DESIGN PRINCIPLE
//   "Functional core, imperative shell". findStockProblems() is pure (numbers in, problems
//   out, no database). checkStockForOrder() is the thin shell that reads the stock with the
//   EXISTING readStockSummaries() (one query for the whole basket, DRY: we do not write a
//   second stock query) and hands the result to the pure part.
//
// RULES
//   1. No stock rows for the product (not in the summaries)  -> allowed.
//   2. Total stock 0 or less                                   -> problem 'sold_out'.
//   3. Requested quantity bigger than the total                -> problem 'not_enough'.
//   4. 'left' is the real total ONLY when it is LOW_STOCK_AT or fewer; otherwise null.
//   5. Stock is checked per PRODUCT (all sizes added up). Choosing one size at checkout
//      arrives in Batch 5 together with the required variantId.
//   6. ONE query per basket, however many products.
//
// PRACTICAL EXAMPLE
//   Basket: 3 x Kitenge dress (stock S=1, M=1 -> total 2) and 1 x Soda (not tracked).
//   -> [{ name: 'Kitenge dress', reason: 'not_enough', left: 2 }]. The soda is fine.
//
// DECISIONS (and what we rejected)
//   - Rejected: refusing at the shop page only. A shopper can keep an old page open for an
//     hour; the server must be the one that says no.
//   - Rejected: writing the order and checking later. A refused order would leave a stray
//     slip in the owner's list.
//   - Chosen: refuse the WHOLE basket with a clear list, so the shopper fixes it once.
//
// WHERE USED
//   controllers/checkout.controller.js (createCheckout).
//   Tested in tests/checkoutStock.service.test.js and tests/checkout.stock.test.js.
//
// TRADEOFFS
//   - Not race-proof (see DANGER 1). Accepted for now; Batch 5 closes it.
//   - Per-product, not per-size. Accepted because the shop page does not yet send which size.
//
// HOW TO USE
//   const problems = await checkStockForOrder(db, wanted, byId);
//   if (problems.length) { ROLLBACK; reply 409 with problemsToDetails(problems) }
// =============================================================================

import { readStockSummaries } from './stockSummary.service.js';
import { LOW_STOCK_AT } from '../utils/stockLabel.js';
// (Batch 2) displayName gives "Ankara dress, M" for messages about one size.
import { displayName } from '../utils/orderLines.js';

// -----------------------------------------------------------------------------
// findStockProblems(wanted, summaries, byId)   (PURE: no database in here)
//   wanted    : Map  productId -> quantity the shopper asked for
//   summaries : Map  productId -> { stock_total, ... } (from readStockSummaries)
//   byId      : object productId -> { name } (the products already loaded by checkout)
// Real life: going down the shopper's list with a pen, ticking what is on the shelf and
// circling what is not.
// -----------------------------------------------------------------------------
export function findStockProblems(wanted, summaries, byId) {
  const problems = [];

  for (const [productId, quantity] of wanted) {
    const summary = summaries.get(productId);

    // RULE 1: no size rows = stock never counted = allowed. (Never treat as zero.)
    if (!summary) continue;

    const total = summary.stock_total;
    const name = byId[productId]?.name ?? 'This item';

    // Show the real number only when it is low (public rule). Otherwise stay quiet.
    const left = total <= LOW_STOCK_AT ? Math.max(0, total) : null;

    if (total <= 0) {
      // RULE 2: nothing at all.
      problems.push({ productId, name, reason: 'sold_out', left: 0 });
    } else if (quantity > total) {
      // RULE 3: she asked for more than exists.
      problems.push({ productId, name, reason: 'not_enough', left });
    }
  }

  return problems;
}

// -----------------------------------------------------------------------------
// problemsToDetails(problems)
//   Turns the problem list into the "details" object the API error already uses
//   (one short sentence per product, keyed by product id), so the website can show each
//   line without knowing anything about our rules.
//   Real life: the assistant writing a short note beside each item on the slip.
// -----------------------------------------------------------------------------
export function problemsToDetails(problems) {
  const details = {};
  for (const p of problems) {
    if (p.reason === 'sold_out') details[p.productId] = `${p.name}: sold out`;
    else if (p.left !== null) details[p.productId] = `${p.name}: only ${p.left} left`;
    else details[p.productId] = `${p.name}: not enough in stock`;
  }
  return details;
}

// -----------------------------------------------------------------------------
// checkStockForOrder(db, wanted, byId)   (the thin shell)
//   ONE query for the whole basket (readStockSummaries), then the pure check.
// -----------------------------------------------------------------------------
export async function checkStockForOrder(db, wanted, byId) {
  const summaries = await readStockSummaries(db, [...wanted.keys()]);
  return findStockProblems(wanted, summaries, byId);
}

// -----------------------------------------------------------------------------
// checkLinesStock(lines, availability)   (Batch 2: PURE, no database)
//   The size-aware check. Checkout now works in LINES (one per size), not per product.
//   lines        : trusted lines from resolveOrderLines ({ key, variantId, quantity, ... })
//   availability : Map variantId -> { available } from readLineAvailability
//                  (stock minus other shoppers' live holds)
//   It REUSES findStockProblems above (DRY): we only translate lines into the Maps that
//   function already understands, using the line KEY instead of the product id.
//     - a line with no variantId is "stock not tracked": left out, so it is allowed
//       (the same RULE 1 as before: never treat uncounted stock as zero)
//     - a size missing from `availability` (removed since the page loaded) counts as 0
//   Returns the same problems list, so problemsToDetails works unchanged and the
//   details are keyed by the same key as the shopper's basket row.
//   Real life: the assistant checks each SIZE on the shelf, not just the dress rail.
// -----------------------------------------------------------------------------
export function checkLinesStock(lines, availability) {
  const wanted = new Map();
  const summaries = new Map();
  const byId = {};

  for (const line of lines) {
    if (!line.variantId) continue; // not tracked
    wanted.set(line.key, line.quantity);
    summaries.set(line.key, { stock_total: availability.get(line.variantId)?.available ?? 0 });
    byId[line.key] = { name: displayName(line) };
  }

  return findStockProblems(wanted, summaries, byId);
}
