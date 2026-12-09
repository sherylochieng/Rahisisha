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


---
## ADDED (Week 30 Day 3, Batch 2: safe stock at payment)
**Related:** [orderLines.js](../utils/orderLines.md) · [stockReservation.service.js](../services/stockReservation.service.md) · [stockHold.js](../utils/stockHold.md) · [orderSource.js](../utils/orderSource.md) · [checkout.holds.test.js](../../tests/checkout.holds.test.md) · [ADR-0004](../../../../../capstone/adr/ADR-0004-safe-stock-at-payment.md)

**What changed in `checkout.controller.js`:** each basket item may carry a `variantId` (size). Checkout now reads the live sizes, builds trusted order lines (`resolveOrderLines`), checks stock under row locks, saves `variant_id`, `variant_label` and the size price on each order line, writes a 5-minute hold (`placeHolds`) and records `source`. The pay step renews an expired hold (`ensureOrderHold`) or answers 409 `out_of_stock`.

**Real life:** the till assistant now writes "dress M x1" and sticks a "reserved 5 min" note on that exact size.

**How to use:** send `{ productId, variantId, quantity }`; sizeless products omit `variantId`.

**When something goes wrong:**
| Symptom | Cause | Fix |
|---|---|---|
| 400 "choose a size" | Product has named sizes and no `variantId` was sent (often an old cached web page) | Refresh the page; the new web sends it |
| 409 out_of_stock with details | Size short or held by another shopper | Wait a few minutes or choose another size |
| Order created but no hold | `placeHolds` skipped | The line is untracked (no size rows) or the code path changed |

**Nothing important removed.** Deliberate replacements: the per-product map and 50 check (now `resolveOrderLines`), the total loop (now `totalCents`), the sizeless order_items insert (now saves the size), and the import of `checkStockForOrder` (the function still exists and is tested; it is no longer called here; clean-up candidate in Batch 9).


## UPDATED (Week 30 Day 3, payment screen): the "too many attempts" message says how long to wait

Additive change to `payCheckoutOrder`; nothing was removed.

- **Before:** the 429 said "Please wait a few minutes and try again".
- **Now:** the same count query also works out `wait_minutes`: the time until the oldest try in the 10-minute window falls out of it (rounded UP, at least 1, at most 10). The answer is `429 too_many_attempts`, message "Too many payment tries for this number. Please wait about N minutes, or use a different number", and `error.details.retryAfterMinutes = N`.
- **Why "or use a different number":** the limit is per NUMBER (3 prompts in 10 minutes), so another number is a fair way out. The payment screen offers it ([ChangeNumberForm](../../../../web/docs/src/components/shop/ChangeNumberForm.md)).
- **Unchanged and now tested:** the same order can be paid to a different number after a failed try (isolation test 20), and a prompt to another number is refused with `409 payment_in_progress` while the first may still be paid (isolation test 21). That refusal is what makes the "different number" button safe.
- **Where to look when it fails:** `tests/isolation/checkout.cross-tenant.test.js` checks 7, 20 and 21.

## ADDED (shop profile)

The order status answer carries `shopContacts`: the shop's numbers and delivery rules, **only when the payment is paid** (and the owner allows it). Unpaid or failed orders get null.

## ADDED (order delivery steps)

- `loadOrderStatus` (the receipt answer, used by the status route and by check-payment) now also reads `delivery_fee_cents` and `delivery_phone` and returns `deliveryFeeCents` (cents or null) and `deliveryPhone` (2547XXXXXXXX or null).
- Both belong to the shopper who holds the order id, so the receipt page can show them. Nothing else in the answer changed.
- The two new public doors (save a delivery number, look up several orders) are in [orderTracking.controller.js](orderTracking.controller.md), not here, because this file is already large.
- When something goes wrong: the receipt answers 500 on a new database -> migration 040 was not run. Proved by `tests/orderTracking.routes.test.js` tests 7 and 8.

## UPDATE (Week 30 Day 7, Batch C2: cost price per size)
**What changed:** the sizes SELECT now also reads `cost_cents`, and the `order_items` INSERT writes `cost_cents` (parameters are now $1 to $8).

**LINE BY LINE (only the new pieces):**
```js
SELECT ..., cost_cents FROM product_variants ...
```
Reads each size's cost inside the same transaction as the sale, so the number copied is the one that existed at that moment.
```js
line.costCents ?? null
```
Saves the snapshot; null when the shop never set a cost. The buyer's answer does not include it.

**Owner-created orders** (`orders.controller.js`) have no size, so their cost stays null (documented decision).

### When something goes wrong (cost price)
| Symptom | Likely cause | Where to look | Fix |
|---|---|---|---|
| Cost vanishes after saving sizes from an older page | The page sent `costCents: null` instead of leaving it out | the PUT body in the browser network tab | Leave `costCents` out to keep; send `null` only to clear |
| Cost shows as 0 on old sales | `costForLine` returned 0 instead of null | `tests/orderLines.test.js` tests 28 to 31 | A missing cost must stay `null`, never 0 |
| Buyer can see the cost | A storefront query selected `cost_cents` | `tests/variants.cost.test.js` privacy test | Remove the column from that SELECT |

**If you only read this part:** checkout copies the cost onto the sale line; buyers never see it. Test: `tests/checkout.cost.test.js`.

## Week 31 Day 3 addition (how customers buy)
Three small additions (the old behaviour for shops with M-Pesa keys is unchanged):
1. **STEP 0 in createCheckout:** if the shop has Order now switched off, answer 409 `checkout_off` before anything is written (via isCheckoutOn in buying.service.js).
2. **Manual branch in payCheckoutOrder:** a shop with NO M-Pesa keys that has saved a till, paybill or number now gets 200 `{ mode: 'manual', payTo, amountCents, orderRef, shopName }` instead of the old "not set up" answer. The stock hold is placed first, and the order starts "waiting for payment". A shop with no keys and no pay details still gets the old answer.
3. **JOB 6 sayCheckoutPaid:** POST .../said-paid leaves a note for the owner; it never marks the order paid.
- **Where tested:** apps/api/tests/manualPayment.happy-path.test.js (tests 1 to 5, 15) and buying.happy-path.test.js (test 10).
- **If something goes wrong:** a shopper stuck on "not set up" means the owner has no till saved (How customers buy). A 409 `checkout_off` means the owner turned Order now off on purpose.

## Week 31 Day 3 follow-up (the saved till wins over M-Pesa keys)

The pay step (`payCheckoutOrder`) now shows the Pay to card when the shop has saved manual pay details (`hasManualPay`) OR has no M-Pesa keys. A shop with keys and no saved till keeps the M-Pesa prompt unchanged. Tested by test 17 in tests/manualPayment.happy-path.test.js.
