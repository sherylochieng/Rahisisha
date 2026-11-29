// =============================================================================
// FILE: apps/api/src/utils/orderSource.js   (Week 30 Day 3, Batch 2: safe stock at payment)
// =============================================================================
//
// RELATED FILES
//   explained in : apps/api/docs/src/utils/orderSource.md
//   used by      : apps/api/src/controllers/checkout.controller.js (writes orders.source)
//   mirrors      : sql/migrations/036_stock_holds_and_order_source.sql (the CHECK list)
//   tested by    : apps/api/tests/orderLines.test.js (it also covers this file)
//   decision     : capstone/adr/ADR-0004-safe-stock-at-payment.md
//
// WHY THIS FILE EXISTS
//   Every order now records the door it came through: the shop's own link ('shop') or
//   the public marketplace ('marketplace'). The list of doors and the default live
//   here, once, so the marketplace batches add a door in one place.
//
// WHY IMPORTANT
//   Fees ("this sale came from the marketplace") and shop reports ("where do my sales
//   come from") depend on this being right from the very first order.
//
// DANGER (what breaks without it)
//   Each controller would invent its own string ('Marketplace', 'market', 'mkt'). The
//   database CHECK would then refuse the order at the worst moment: when a shopper pays.
//
// WHAT IT SOLVES
//   normalizeOrderSource('marketplace') -> 'marketplace'
//   normalizeOrderSource('anything odd') -> 'shop'   (the safe default, never a crash)
//
// SYSTEM DESIGN
//   Layer: utils (pure). Flow: route/controller -> normalizeOrderSource -> INSERT orders.
//   Must never: touch the database, or return a value outside ORDER_SOURCES.
//
// SYSTEM DESIGN PRINCIPLE
//   Single source of truth for an allowed-values list; defence in depth (the same list is
//   enforced by the database CHECK in migration 036).
//
// RULES
//   1. ORDER_SOURCES must always equal the CHECK in migration 036.
//   2. Unknown or missing input becomes 'shop'. We never trust a value from the browser
//      as a door (the marketplace route will set it itself on the server).
//
// WHY IT IS USED
//   checkout.controller.js calls it when it inserts the order.
//
// PRACTICAL EXAMPLE
//   A shopper on the shop link: source 'shop'. Later, the marketplace route sets
//   req.orderSource = 'marketplace', and the very same checkout code stores it.
//
// DECISIONS
//   - Rejected: reading the source from the request body. A shopper could claim any
//     door. It is set by the route on the server.
//
// WHERE USED
//   apps/api/src/controllers/checkout.controller.js
//
// TRADEOFFS
//   + Tiny and obvious. - A new door needs a migration AND an edit here (on purpose: the
//     database and the code must agree).
//
// HOW TO USE
//   import { normalizeOrderSource } from '../utils/orderSource.js';
//   const source = normalizeOrderSource(req.orderSource);   // 'shop' unless a route set it
//
// REUSE IN FUTURE PROJECTS
//   (a) A salon app: booking source 'walk_in', 'app', 'whatsapp'.
//   (b) A school fee tracker: payment channel 'mpesa', 'bank', 'cash'.
//   Copy the file, change the list, change the matching database CHECK.
//   Specific to Rahisisha: the two door names. General: the pattern.
//
// WHEN SOMETHING GOES WRONG
//   - Symptom: "new row violates check constraint orders_source_chk". Cause: the code
//     sent a value that is not in the list. Fix: use normalizeOrderSource, and keep the
//     list equal to the migration.
// =============================================================================

// EXPLAINED PIECE BY PIECE
//   ORDER_SOURCES / DEFAULT_ORDER_SOURCE = the allowed doors and the fallback.
//   normalizeOrderSource                  = the only way a value becomes a source.

// The doors an order can come through. Must match orders_source_chk in migration 036.
export const ORDER_SOURCES = ['shop', 'marketplace'];

// The door used when nobody said otherwise (every order before the marketplace exists).
export const DEFAULT_ORDER_SOURCE = 'shop';

// normalizeOrderSource(value) -> 'shop' | 'marketplace'
//   Returns the value if it is a known door, otherwise the default. Never throws.
//   Real life: the post office stamps a parcel with one of its known counters, never a
//   counter that does not exist.
export function normalizeOrderSource(value) {
  return ORDER_SOURCES.includes(value) ? value : DEFAULT_ORDER_SOURCE;
}
