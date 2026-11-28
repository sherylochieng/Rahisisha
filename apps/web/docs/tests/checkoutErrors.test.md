# checkoutErrors.test.mjs: 5 tests for the sold-out lines

**FILE:** `apps/web/tests/checkoutErrors.test.mjs`   **Added in:** Week 30 Day 3, Batch 4c-5b

## 1-3. WHY, IMPORTANT, DANGER
Locks `lib/checkoutErrors.js`. The "odd shapes" test matters most: a checkout screen must never crash while a shopper is trying to pay.

## 4-10. WHAT, PRINCIPLE, RULES, EXAMPLE, DECISIONS, WHERE, TRADEOFFS
Pure functions in, arrays and booleans out. Imports end in `.js` (Node needs full file names).

## 11. HOW TO RUN
`cd apps/web && npm test`   Expect: **32 passed** (27 from the sizes table tests plus these 5).

## 12. PIECE BY PIECE
1 one line per product in API order | 2 other errors and odd shapes (null, undefined, text instead of object, missing details) give no lines | 3 only non-empty text is kept | 4 at most 30 lines | 5 the shop link appears for `out_of_stock` and `items_unavailable` only.
