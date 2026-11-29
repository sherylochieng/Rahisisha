# checkoutStock.service.js: the "is it really on the shelf?" check at checkout

**FILE:** `apps/api/src/services/checkoutStock.service.js`   **Added in:** Week 30 Day 3, Batch 4c-5a
**Tests:** `tests/checkoutStock.service.test.js` (8, no database) and `tests/checkout.stock.test.js` (8, real database)

## 1. WHY THIS FILE EXISTS
Before this, a shopper could pay for 5 dresses when the owner had 2. This file runs when the shopper presses Pay, **before** the order slip is written and before any M-Pesa prompt. Real life: the shop assistant glances at the shelf before writing the sale slip. "We only have 2 left" is kind to hear before paying, and expensive to hear after.

## 2. WHY IMPORTANT
It protects shoppers (no payment for missing goods), owners (no refunds or angry calls) and the meaning of the stock numbers (what the owner types in the sizes table now changes what can be bought).

## 3. DANGER
1. **Not a reservation.** Stock is not reduced when an order is made (reservations and atomic decrement are Batch 5, ADR-007). Two shoppers pressing Pay in the same second for the last item can both pass. It stops the common mistake, not the exact race.
2. **Never leak exact stock.** The real number appears only when it is `LOW_STOCK_AT` (3) or fewer. Asking for 11 when 10 exist must say "not enough in stock", otherwise anyone could read a shop's stock by probing. Tests 4 (unit) and 6 (real database) lock this.
3. **No counted stock = always allowed.** A product with no size rows is "not tracked". Treating it as zero would make every older product unbuyable (test 5).
4. Always `req.db` (shop-locked connection) so row level security applies.

## 4. WHAT IT SOLVES
In: `wanted` (Map productId to quantity) and the loaded products. Out: `[]` or `[{productId, name, reason: 'sold_out'|'not_enough', left}]`.

## 5. SYSTEM DESIGN PRINCIPLE
**Functional core, imperative shell.** `findStockProblems` and `problemsToDetails` are pure. `checkStockForOrder` is the thin shell and reuses `readStockSummaries` (the owner list's query) so there is **one** stock query in the codebase (DRY).

## 6. RULES
1. Not in the summaries Map: allowed. 2. Total 0 or less: `sold_out`. 3. Quantity above total: `not_enough`. 4. `left` = real total only when 3 or fewer, else `null`. 5. Per product (all sizes added up); per-size choice arrives in Batch 5 with a required `variantId`. 6. One query per basket.

## 7. PRACTICAL EXAMPLE
Basket: 3 x Kitenge dress (S=1, M=1, total 2) and 1 x Soda (never counted). Result: one problem, "Kitenge dress: only 2 left". The soda is fine, but the **whole basket** is refused so the shopper fixes everything once.

## 8. DECISIONS
Rejected: checking only on the shop page (an old page can stay open for hours; the server must be the one that says no). Rejected: writing the order and checking later (a refused order would leave a stray slip in the owner's list). Chosen: check inside the checkout transaction, refuse with 409, roll back.

## 9. WHERE USED
`controllers/checkout.controller.js` `createCheckout`. Web side: `lib/checkoutErrors.js` and `CheckoutForm.js`.

## 10. TRADEOFFS
Not race-proof (DANGER 1) and per product not per size. Both accepted for now and closed in Batch 5.

## 11. HOW TO USE
```js
const problems = await checkStockForOrder(db, wanted, byId);
if (problems.length) { await db.query('ROLLBACK'); return fail(res, 409, 'out_of_stock', msg, problemsToDetails(problems)); }
```

## 12. PIECE BY PIECE
- `findStockProblems(wanted, summaries, byId)`: loops the basket; skips untracked; builds one problem per bad product. Real life: ticking items on the shopper's list.
- `problemsToDetails(problems)`: one short sentence per product keyed by product id: "Soda: sold out", "Dress: only 2 left", "Shoes: not enough in stock". Real life: a note beside each item.
- `checkStockForOrder(db, wanted, byId)`: ONE query via `readStockSummaries`, then the pure check.

## 13. REUSE
Any shop or booking system that needs a pre-payment availability check: pure rule function + one batched read + a refusal that rolls back and never reveals exact inventory.


---
## ADDED (Week 30 Day 3, Batch 2: safe stock at payment)
**Related:** [orderLines.js](../utils/orderLines.md) · [orderLines.test.js](../../tests/orderLines.test.md) tests 23 to 27 · [ADR-0004](../../../../../capstone/adr/ADR-0004-safe-stock-at-payment.md)

**What changed:** a pure `checkLinesStock(lines, availability)` that checks stock per size line, reusing `findStockProblems`. Untracked lines are skipped; a size missing from the availability list counts as 0. `checkStockForOrder` is kept and tested but checkout no longer calls it.

**When something goes wrong:** orderLines tests 23 to 27 fail -> the rule above changed.
