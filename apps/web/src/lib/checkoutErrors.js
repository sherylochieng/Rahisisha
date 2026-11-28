// =============================================================================
// FILE: apps/web/src/lib/checkoutErrors.js   (Week 30 Day 3, Batch 4c-5b)
// =============================================================================
//
// WHY THIS FILE EXISTS
//   When a shopper presses Pay and an item is sold out or low, the API answers 409
//   "out_of_stock" with one short sentence per product (Batch 4c-5a):
//     { code: 'out_of_stock', details: { '<productId>': 'Kitenge dress: only 2 left' } }
//   This file turns that answer into the list of lines the checkout screen shows, and
//   decides which errors deserve a "Back to the shop" link.
//
// WHY IMPORTANT
//   The wording lives on the API (one place). The screen must show it without
//   re-inventing it, and must never crash if the answer is shaped oddly (an old API,
//   a proxy error page).
//
// DANGER
//   1. Show ONLY text values, as plain text (React escapes it). Never insert them as HTML.
//   2. Never build numbers here. If the API said "not enough in stock", the shopper must
//      not see a made-up count.
//
// WHAT IT SOLVES
//   outOfStockLines({ code:'out_of_stock', details:{a:'Dress: only 2 left'} }) -> ['Dress: only 2 left']
//   outOfStockLines({ code:'items_unavailable' })                              -> []
//
// SYSTEM DESIGN PRINCIPLE
//   Pure functions, no React, so `node --test` can check them. The screen only draws.
//
// RULES
//   1. Only the 'out_of_stock' error has lines. Anything else gives [].
//   2. Only string values are kept; empty strings are dropped; at most 30 lines.
//   3. needsShopLink() is true for the two "go and fix your basket" errors.
//
// PRACTICAL EXAMPLE
//   Shopper has 3 dresses in the basket, 2 are left: the red box says "Some items are sold
//   out or low on stock...", then the line "Kitenge dress: only 2 left", then the link
//   "Back to the shop" where she changes the amount.
//
// DECISIONS
//   Show the API's sentences as they are (rejected: rebuilding sentences from codes here,
//   which would put the wording in two places).
//
// WHERE USED   components/shop/CheckoutForm.js.   TESTS   tests/checkoutErrors.test.mjs.
// TRADEOFFS    The lines come in object order, which is basket order on the API side.
// HOW TO USE   const lines = outOfStockLines(formError); const link = needsShopLink(formError);
// =============================================================================

// The most lines we will ever draw (the API allows at most 30 products in a basket).
const MAX_LINES = 30;

// outOfStockLines(error) : the sentences to list under the main message.
// Real life: reading out the assistant's note beside each item on the slip.
export function outOfStockLines(error) {
  if (!error || error.code !== 'out_of_stock') return [];
  const details = error.details;
  if (!details || typeof details !== 'object') return [];

  return Object.values(details)
    .filter((line) => typeof line === 'string' && line.trim() !== '')
    .slice(0, MAX_LINES);
}

// needsShopLink(error) : should the red box offer "Back to the shop"?
// Both errors mean "something in your basket must change", and the shop page is where
// the basket is changed. (items_unavailable existed before; out_of_stock is new.)
export function needsShopLink(error) {
  return error?.code === 'items_unavailable' || error?.code === 'out_of_stock';
}
