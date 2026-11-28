# checkout.controller.js: guide to the 4c-5a change (the stock guard)

**FILE:** `apps/api/src/controllers/checkout.controller.js`   **Updated in:** Week 30 Day 3, Batch 4c-5a
(This guide covers only the stock guard; the file header explains the rest of checkout.)

## WHAT CHANGED
`createCheckout` now asks `checkStockForOrder` about the whole basket right after the products are loaded and before the total is worked out. If anything is sold out or the shopper asked for more than exists, it does `ROLLBACK` and answers:

```
409  { data: null, error: { code: 'out_of_stock',
       message: 'Some items are sold out or low on stock. Please update your basket and try again',
       details: { '<productId>': 'Kitenge dress: only 2 left' } } }
```

## WHY INSIDE THE TRANSACTION
The customer row is written first in the same transaction, so the `ROLLBACK` also removes it. A refusal leaves **nothing behind**: no order, no lines, no stray customer (tested: the owner's orders list stays empty).

## WHY 409 AND A NEW CODE
404 `items_unavailable` already means "this product does not exist or is not on sale". 409 `out_of_stock` means "it exists, but the shelf cannot satisfy this request". The web shows different help for each.

## SAFETY
Products with no counted stock are always allowed. The exact stock number is shown only when 3 or fewer are left (public rule). It is a pre-check, not a reservation (Batch 5).

## NOTHING REMOVED
Validation, phone check, the 404 rule, totals, order and line inserts, payment, status and note handlers are unchanged. Two small additions: one import and one block of guard code, plus a closing comment.
