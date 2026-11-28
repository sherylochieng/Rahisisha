// =============================================================================
// FILE: apps/web/src/lib/stockText.js   (Week 30 Day 3, Batch 4c-4a)
// =============================================================================
//
// WHY THIS FILE EXISTS
//   The API sends stock as a LABEL: "in_stock", "low" or "sold_out" (and, for a
//   single size that is low, the number left). The shopper must read WORDS:
//   "Sold out", "Only 3 left". This file is the one place that turns a label into
//   words and a colour family.
//
// WHY IMPORTANT
//   The same wording appears in several places: the badge on a product photo,
//   the size chips, and later the owner's Products list, the product page and the
//   checkout message. If each place wrote its own words, one would say "Sold out"
//   and another "Out of stock", and shoppers would wonder if they mean different
//   things. One file means one change applies everywhere (DRY).
//
// DANGER
//   1. This file only knows LABELS. It must never receive or print a raw stock
//      number: the API never sends one to strangers, and this file must not
//      invent one. The only number it can show is `left`, and only for "low".
//   2. Return null for "in_stock" on purpose. "In stock" is the normal state, and
//      a badge on every product would be visual noise that hides the important
//      "Sold out" and "Only 3 left" signals.
//   3. An unknown label (a typo, or a future label from a newer API) returns null,
//      so the page shows nothing rather than a wrong word.
//
// WHAT IT SOLVES
//   Input:  stockText('low', 3)       Output: { text: 'Only 3 left', tone: 'low' }
//   Input:  stockText('low', null)    Output: { text: 'Few left',    tone: 'low' }
//   Input:  stockText('sold_out')     Output: { text: 'Sold out',    tone: 'out' }
//   Input:  stockText('in_stock')     Output: null (show nothing)
//
// SYSTEM DESIGN PRINCIPLE
//   "Words in one place, looks in another." This file decides WHAT is said and
//   which tone ('low' or 'out'). The components (StockBadge, SizeChips) decide
//   how a tone LOOKS (colours). So a redesign changes the components, a wording
//   change touches only this file, and neither can break the other.
//
// RULES
//   1. Pure function: same input, same output, no React, no network.
//   2. "in_stock" and anything unknown give null (nothing to show).
//   3. `left` is used only when the label is "low" and it is a whole number
//      from 1 up. Anything else falls back to the general wording.
//   4. Tones are only 'low' and 'out'. Components map them to colours.
//
// PRACTICAL EXAMPLE
//   A wrap dress has S (3 left), M (sold out) and L (plenty).
//     S chip  -> stockText('low', 3)      -> "Only 3 left"
//     M chip  -> stockText('sold_out')    -> "Sold out"
//     L chip  -> stockText('in_stock')    -> null, so no extra words
//
// DECISIONS
//   - "Few left" (no number) for a product-level low label, because the API gives
//     the number per size, not per product. A product total would be misleading
//     ("Only 3 left" while one size has 3 and another has 2 is really 5).
//   - Plain Kenyan-English words, short enough for a small phone badge.
//   - Rejected: returning ready-made CSS classes here. It would tie wording to a
//     design and make a rebrand touch the wrong file.
//
// WHERE USED
//   components/shared/StockBadge.js and components/shop/SizeChips.js. Later: the
//   owner Products list and the product page.
//
// TRADEOFFS
//   + One source of wording; trivially testable (pure function).
//   - Only English for now. A Swahili option would be added here, in one place.
//
// HOW TO USE
//   import { stockText } from '../../lib/stockText';
//   const info = stockText(product.stock_label);        // null or { text, tone }
//
// =============================================================================

// Only these labels produce words. Written as a plain object so adding a new label
// later (for example "preorder") is one extra line, not a new if-branch.
const TEXT = {
  sold_out: { text: 'Sold out', tone: 'out' },
};

export function stockText(label, left = null) {
  // "Low": the one label that can carry a number. Real life: a shop assistant
  // saying "only 3 left" when she can count them, and "few left" when she cannot.
  if (label === 'low') {
    // Number.isInteger rejects null, undefined, 2.5 and "3" (a string); `left >= 1`
    // rejects 0 and negatives, because "Only 0 left" would be wrong (that is sold out).
    const known = Number.isInteger(left) && left >= 1;
    return { text: known ? `Only ${left} left` : 'Few left', tone: 'low' };
  }

  // Sold out: a fixed wording. `Object.hasOwn` makes sure a label like
  // "constructor" or "__proto__" cannot sneak through the object's inherited keys.
  if (Object.hasOwn(TEXT, label)) return TEXT[label];

  // "in_stock" (normal), or anything unknown: show nothing.
  return null;
}
