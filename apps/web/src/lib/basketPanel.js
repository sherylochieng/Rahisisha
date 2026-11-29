// ═══════════════════════════════════════════════════════════
// FILE: apps/web/src/lib/basketPanel.js
// ═══════════════════════════════════════════════════════════
//
// WHY THIS FILE EXISTS
//   The small calculations behind the BASKET PANEL (the sheet that opens
//   when the shopper taps the bar at the bottom): a line's total, the words
//   "1 item" / "3 items", the name with its size, and what the "−" button
//   should do.
//
// WHY IMPORTANT
//   The shopper reads these numbers just before paying. A wrong total or a
//   wrong "−" action (removing instead of reducing) costs trust. In plain
//   functions they are tested in milliseconds.
//
// DANGER
//   Totals here are for SHOWING. The server recalculates the real total at
//   checkout from its own prices.
//
// WHAT IT SOLVES
//   lineTotalCents(line)        -> price x quantity of one basket line
//   itemsLabel(count)           -> "1 item" / "3 items"
//   lineName(line)              -> "Ankara dress" or "Ankara dress, M"
//   minusAction(line)           -> 'reduce' (quantity above 1) or 'remove' (at 1)
//   plusDisabled(line)          -> true at the quantity limit
//
// SYSTEM DESIGN PRINCIPLE
//   Functional core, imperative shell: BasketPanel.js only draws and
//   forwards taps; the decisions are here.
//
// RULES
//   1. Pure functions, no browser, no React.
//   2. "−" at quantity 1 REMOVES the line. This is the same behaviour as the
//      small − 1 + control on a shop card, so the two never disagree.
//   3. "+" stops at MAX_QUANTITY (the same limit the server enforces).
//
// PRACTICAL EXAMPLE
//   lineTotalCents({ priceCents: 250000, quantity: 2 }) -> 500000
//   minusAction({ quantity: 1 }) -> 'remove'
//
// DECISIONS
//   - A separate small file (not inside cart.js): cart.js holds the basket
//     DATA rules; this holds only how the panel PRESENTS them.
//   - Imports end in .js so plain `node --test` can load this file.
//
// WHERE USED
//   components/shop/BasketPanel.js. Tested in tests/basketPanel.test.mjs.
//
// TRADEOFFS
//   + Tiny and exact. - One more small file.
//
// HOW TO USE
//   import { lineTotalCents, minusAction } from '../../lib/basketPanel';
//
// PIECE BY PIECE (real life: the order slip)
//   lineTotalCents = the vendor's "2 dresses x 2,500 = 5,000".
//   itemsLabel     = "1 item" or "3 items" on the slip.
//   lineName       = "dress, M" written on the slip.
//   minusAction    = "take one away, or the last one: take the line off".
//   plusDisabled   = "that is all I can pack".
// ═══════════════════════════════════════════════════════════

import { MAX_QUANTITY } from './cart.js';

// Price x quantity of one line, in cents.
export function lineTotalCents(line) {
  return line.priceCents * line.quantity;
}

// "1 item" or "3 items" (a count of 0 reads "0 items").
export function itemsLabel(count) {
  return count === 1 ? '1 item' : `${count} items`;
}

// The name with its size when there is one: "Ankara dress, M".
export function lineName(line) {
  return line.variantLabel ? `${line.name}, ${line.variantLabel}` : line.name;
}

// What "−" does: one less, or take the line out when it is the last one.
export function minusAction(line) {
  return line.quantity <= 1 ? 'remove' : 'reduce';
}

// "+" is greyed out at the limit so a tap never does nothing silently.
export function plusDisabled(line) {
  return line.quantity >= MAX_QUANTITY;
}
