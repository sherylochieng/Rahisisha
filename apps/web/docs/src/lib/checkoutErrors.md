# checkoutErrors.js: turning "sold out" answers into lines on the checkout screen

**FILE:** `apps/web/src/lib/checkoutErrors.js`   **Added in:** Week 30 Day 3, Batch 4c-5b
**Tests:** `apps/web/tests/checkoutErrors.test.mjs` (5 tests)

## 1. WHY THIS FILE EXISTS
The API now refuses Pay with `409 out_of_stock` and one sentence per product in `error.details` (keyed by product id). This file converts that into the list of lines the red box shows, and decides which errors get the "Back to the shop" link.

## 2. WHY IMPORTANT
The wording lives on the API in one place. The screen shows it as it is, and must never crash if the answer is odd (old API, a proxy error page, missing details).

## 3. DANGER
Show the sentences only as plain text (React escapes them); never as HTML. Never create numbers here: if the API said "not enough in stock" the shopper must not see a made-up count (the API hides the real number on purpose, to stop people reading a shop's stock).

## 4. WHAT IT SOLVES
`outOfStockLines({code:'out_of_stock', details:{a:'Dress: only 2 left'}})` gives `['Dress: only 2 left']`. Any other error gives `[]`.

## 5. SYSTEM DESIGN PRINCIPLE
Pure functions with no React, so `node --test` can check them. The screen only draws.

## 6. RULES
Only `out_of_stock` has lines. Only non-empty text values are kept. At most 30 lines. `needsShopLink` is true for `items_unavailable` and `out_of_stock`.

## 7. PRACTICAL EXAMPLE
Three dresses in the basket, two left: the red box says "Some items are sold out or low on stock...", lists "Kitenge dress: only 2 left" and links back to the shop to change the amount.

## 8. DECISIONS
Show the API's own sentences (rejected: rebuilding sentences from codes here, which would put the wording in two places).

## 9. WHERE USED
`components/shop/CheckoutForm.js`.

## 10. TRADEOFFS
Lines follow the API's object order (basket order). Per-product, not per-size, until Batch 5.

## 11. HOW TO USE
`const lines = outOfStockLines(formError); const showLink = needsShopLink(formError);`

## 12. PIECE BY PIECE
`MAX_LINES` (30, the API's basket limit) | `outOfStockLines(error)`: guards for null/odd shapes, takes `Object.values(details)`, keeps non-empty strings, cuts at 30 | `needsShopLink(error)`: true for the two "fix your basket" codes.
