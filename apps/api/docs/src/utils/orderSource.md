# orderSource.js: where did this order come from (shop link or marketplace)?

**FILE:** `apps/api/src/utils/orderSource.js`   **Added in:** Week 30 Day 3, Batch 2
**RELATED FILES:** Code [orderSource.js](../../../src/utils/orderSource.js) · used by [checkout.controller.js](../../../src/controllers/checkout.controller.js) ([guide](../controllers/checkout.controller.md)) · column from [migration 036](../../../../../sql/migrations/036_stock_holds_and_order_source.sql) ([guide](../../../../../docs/sql/migrations/036_stock_holds_and_order_source.md)) · tests inside [orderLines.test.js](../../../tests/orderLines.test.js) (test 22) · [ADR-0004](../../../../../capstone/adr/ADR-0004-safe-stock-at-payment.md)

## 1. WHY THIS FILE EXISTS
Soon orders will come from two doors: the shop's own link, and the marketplace. The order must say which. This file knows the two allowed words.

## 2. WHY IMPORTANT
The marketplace charges and reports differently. If the word is wrong or missing, the report counts a marketplace order as a shop one.

## 3. DANGER IF YOU OMIT IT
The controller would trust whatever text arrives, and a typo like `"marketpalce"` would be rejected by the database CHECK at the worst moment (mid-checkout) instead of being safely turned into `shop`.

## 4. WHAT IT SOLVES
`normalizeOrderSource(value)` returns `'shop'` or `'marketplace'`. Anything else becomes `'shop'`.

## 5. SYSTEM DESIGN PRINCIPLE
**Allow-list at the edge** plus **single source of truth**: the list is defined once, and the SQL CHECK repeats it as a last safety net.

## 6. RULES
1. Only `shop` and `marketplace` are known.
2. Unknown, empty, wrong type: `shop`.
3. The shopper can never choose it: it comes from the route (`req.orderSource`), not from the request body.

## 7. PRACTICAL EXAMPLE
```js
normalizeOrderSource('marketplace'); // 'marketplace'
normalizeOrderSource('Marketplace'); // 'shop' (case matters; unknown words are not guessed)
normalizeOrderSource(undefined);     // 'shop'
```

## 8. DECISIONS
Default to `shop` (the safe, existing behaviour), so every route that existed before keeps working with no change.

## 9. WHERE USED
`checkout.controller.js` order insert (`source` column).

## 10. TRADEOFFS
+ Cannot store a bad word. - Adding a third door (for example `whatsapp`) means editing the list here AND the CHECK in SQL (migration 036 explains how).

## 11. HOW TO USE
When the marketplace checkout route arrives (Batch 4), its router sets `req.orderSource = 'marketplace'` before the shared checkout handler runs. Nothing else changes.

## 12. WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS
| Symptom | Likely cause | Where to look | Fix |
|---|---|---|---|
| orderLines test 22 fails | The list or default changed | `ORDER_SOURCES`, `DEFAULT_ORDER_SOURCE` | Restore |
| Checkout 500 "orders_source_chk" | A word reached SQL that the CHECK does not allow | The list here vs migration 036 | Keep both lists equal |

## 13. REUSE IN FUTURE PROJECTS
Any "channel" or "status" word: order channel (web, app, ussd), ticket priority, payment method. Same shape: a list, a default, a normalize function.

## PIECE BY PIECE
| Part | Real-life picture |
|---|---|
| `ORDER_SOURCES` | The two boxes on the order slip: "walk-in shop" and "marketplace". |
| `normalizeOrderSource` | The clerk who ticks "shop" when the customer scribbles something unreadable. |
