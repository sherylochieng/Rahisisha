# ADR-0004 - Safe stock: hold while paying, take stock when paid

**Date:** 29 November 2026  
**Status:** Accepted (builds on ADR-007, reserve-then-confirm)  
**Decider:** Sheryl Ochieng  

---

## Context
Two shoppers could see "1 left", both order, and the shop would owe two dresses. Checkout only looked at stock. Sizes also needed their own stock and price on the order.

## Options considered
1. **Lower stock when the order is created.** Simple, but abandoned baskets lock items until someone cleans up, and a failed payment needs a manual give-back.
2. **Hold, then lower stock when paid (chosen).** A short courtesy hold (5 minutes) while the shopper pays; stock drops only when the money arrives.
3. **Check at payment only, no hold.** The shopper pays and then learns the item is gone: worst experience.

## Decision
Option 2.
- Holds live in `stock_reservations` with `order_id` (migration 036). They never change `stock`.
- A hold counts only while `status='pending' AND expires_at > NOW()` (lazy expiry). **No timer job**, because free Render sleeps. This replaces the timer first planned.
- Stock drops in `confirmOrderStock` with `UPDATE ... WHERE stock >= qty` (atomic) plus the table CHECK.
- Availability is checked with row locks in id order, so two checkouts queue and never deadlock.
- Paid-but-short never throws (the money is received): the order stays paid and `orders.stock_issue` is flagged for a manual refund or restock.
- A failed payment releases the hold only when no other attempt is pending.
- Hold length is one setting: `STOCK_HOLD_MINUTES` (default 5, range 1 to 30), in `utils/stockHold.js`.
- The website sends each size as its own line (`variantId`); price is the size's own price else the product's.

## DRY: where each thing lives
Hold time: `utils/stockHold.js`. Line keys, sizes, prices, limits: `utils/orderLines.js`. Held-quantity SQL: `stockReservation.service.js`. "Order is paid": `orderPayment.service.js`. Order sources: `utils/orderSource.js`.

## Consequences
+ Cannot oversell (proved by tests and by 8 deliberate breakages that the tests caught).
+ No background job.
- Late payment after the hold ended and the item sold: needs a manual refund (flagged).
- Old cached web pages send no size: sized products answer a clear 400 "choose a size".
- API and web must be deployed together.

## How to change it later
Longer or shorter hold: the setting. Another payment channel: call `markOrderPaid`. Another sales door: add to `orderSource.js` and the CHECK in SQL.


## Addendum, same day: what CI taught us
The row locks alone were not enough. The lock and the held-count shared one statement, and Postgres reads data as of the start of the statement, so a shopper who waited for the lock could still miss the hold the first shopper had just saved. About 1 run in 12 let two checkouts take the last item. The lock now has its own statement before the count (test 21 proves it every time). The money step was never at risk: stock still only drops with the atomic `stock >= qty` update.
