**FILE: apps/web/src/lib/myOrders.js**

## RELATED FILES

- [apps/web/src/lib/myOrders.js](../../../src/lib/myOrders.js) (the code this guide explains)
- apps/web/docs/src/lib/myOrders.md (its guide, line by line)
- [apps/web/tests/myOrders.test.mjs](../../../tests/myOrders.test.mjs) (tests every rule in this file)
- [apps/web/src/lib/paidOrders.js](../../../src/lib/paidOrders.js) (the PAID receipt list this file reads; recordPaidOrder is reused, not copied)
- [apps/web/src/lib/cart.js](../../../src/lib/cart.js) (toCheckoutItems: what a basket looks like to the till; the basket is cleared with clearCart)
- [apps/web/src/hooks/useMyOrders.js](../../../src/hooks/useMyOrders.js) (the hook that reads, refreshes and writes using these rules)
- [apps/web/src/components/market/MyOrdersView.js](../../../src/components/market/MyOrdersView.js) (draws the rows these rules build)
- [apps/web/src/components/shop/CheckoutFlow.js](../../../src/components/shop/CheckoutFlow.js) (calls recordWaitingOrder the moment a payment starts)
- [apps/web/src/components/shop/PaymentStatus.js](../../../src/components/shop/PaymentStatus.js) (calls dropWaitingOrder when the payment is confirmed)
- [apps/web/src/lib/checkoutApi.js](../../../src/lib/checkoutApi.js) (fetchOrderStatus: the public answer classifyOrderStatus reads)

## WHY THIS FILE EXISTS

Today an order exists in the shopper's browser only while the payment screen is open. A shopper who pays, then closes the
tab, or whose payment arrives late, finds an empty basket and no trace of the order: nowhere to add delivery details, nowhere
to see "was it paid?". This file holds the pure rules of a small second list, the WAITING orders (payment started, not yet
confirmed), and the rules that merge it with the PAID receipt list into one "My orders" list.

## WHY IMPORTANT

An order is money. A shopper who cannot find a paid order cannot give a delivery address, and the shop packs nothing.
A shopper who cannot find a waiting order may pay twice. These rules make sure every order started on this phone can be found.

## DANGER

1. Everything stored here is for SHOWING only. Prices, names and states in the browser are never trusted by the server; the
   server decides what was paid. classifyOrderStatus only reads the server's answer, it never invents one.
2. A waiting order turns into a paid one ONLY when the server's answer says paid. Never record a paid order from anything else.
3. The basket is emptied when a waiting order turns paid ONLY if the basket is still exactly what was paid for
   (shouldClearBasket). Otherwise a shopper who added a new item meanwhile would lose it.
4. Storage can be full or blocked (private tabs). Every function survives that and never throws.

## WHAT IT SOLVES

Real life: Amina presses pay at Zawadi, enters her PIN, and her phone locks. M-Pesa confirms a minute later. She opens My
orders from the bag icon. The page asks the shop, hears "paid", writes the receipt, empties the Zawadi basket (it is still the
same dress she paid for) and says "Add delivery details".

## SYSTEM DESIGN

Architecture: functional core (pure functions over a store object and plain data); the hook and the view are the shell. Layer: lib.
Flow: CheckoutFlow -> recordWaitingOrder -> localStorage('rahisisha-waiting-orders')
      My orders page -> useMyOrders -> fetchOrderStatus (public API) -> classifyOrderStatus -> recordPaidOrder / dropWaitingOrder
      -> buildOrderRows(waiting, paid) -> MyOrdersView draws.
In: a store (localStorage or a fake), plain order objects, the server's order-status answer. Out: lists, rows, small booleans.
Must never: call the network, touch React, decide money.
Scaling: at most 10 waiting lines and 30 paid lines per phone; sorting that is nothing. 1 shop or 10,000 shops makes no
difference because the lists live on the shopper's phone, not on our server. Bad input becomes an empty list, not a crash.
Where it sits in Rahisisha: the buyer side of the marketplace, next to baskets.js (baskets) and paidOrders.js (receipts).

## SYSTEM DESIGN PRINCIPLE

Functional core and imperative shell; single source of truth (one place decides what "waiting", "paid" and "stale" mean);
idempotency (recording the same order twice is one line); defence in depth (the server stays the only authority on money, a
basket is cleared only when it matches what was paid).

## RULES

1. A waiting line is written when the payment starts, once per order id (safe to repeat).
2. A waiting line older than 120 minutes is hidden and dropped: the shop releases the held items by then, so an old line would
   only confuse.
3. The server's answer decides: paid (payment says paid, or the order is paid or packed or sent or delivered), closed (the
   order is cancelled), failed (the payment failed, the shopper may try again), otherwise still waiting.
4. A paid order is never shown twice: if an order is in both lists, the paid line wins.
5. Rows are newest first.

## DECISIONS

Alternative: put waiting orders into the existing paid receipt list with a flag (rejected: the paid list feeds the Everything
is paid page and the delivery form, and a flag would have touched every one of those rules and tests).
Alternative: keep orders on the server per shopper (rejected for now: shoppers have no login; an account is a later feature).
Chosen: a small second list, merged only for display.

## WHERE USED

useMyOrders.js, MyOrdersView.js, CheckoutFlow.js, PaymentStatus.js, tests/myOrders.test.mjs.

## TRADEOFFS

Gain: nothing lost, small, testable, no server change. Cost: orders live on one phone and one browser only, and are lost when
the shopper clears site data. Change it when: shoppers get accounts, then My orders can come from the server.

## HOW TO USE (worked example)

```js
import { recordWaitingOrder, loadWaitingOrders, dropWaitingOrder, activeWaiting, classifyOrderStatus,
         buildOrderRows, shouldClearBasket, basketKeyOf, agoWords } from '../lib/myOrders';
recordWaitingOrder(window.localStorage, { orderId, slug, shopName, totalCents, itemCount, basketKey }, new Date());
classifyOrderStatus({ orderStatus: 'created', payment: { status: 'paid' } })   // 'paid'
buildOrderRows(activeWaiting(loadWaitingOrders(store), now), paidEntries, now)  // rows for the page
```

## REUSE IN FUTURE PROJECTS

Example 1, a salon booking app: "My bookings" for guests with no login: record a booking line when it is made, ask the server
later whether the deposit was paid, merge with confirmed bookings. Rename orderId to bookingId and the status words.
Example 2, a school fees app: "My payments" for a parent who is not logged in. Same list, same merge, same stale rule.
Rahisisha specific: the status words and the basket matching. General: record at start, ask the server later, merge, hide stale.
Copy checklist: this file, myOrders.test.mjs, a localStorage key name, and the one public "order status" call. First test to
run: "recording the same waiting order twice leaves one line".

## WHEN SOMETHING GOES WRONG

Symptom: a waiting order never turns paid. Cause: the status call fails (offline) or the server says not paid; look at the
Network tab for GET .../orders/<id>. Symptom: a paid order shows twice. Cause: orderId differs between the two lists; look at
what was recorded. Symptom: the basket was not emptied after payment. Cause: it changed since (correct: shouldClearBasket is
false) or the line had no basketKey. Symptom: nothing is listed. Cause: storage blocked or the line is older than 120 minutes.

## LINE BY LINE

Read this beside the code. Every piece is explained in plain words with a real-life picture.

### The constants
```js
export const WAITING_KEY = 'rahisisha-waiting-orders';
export const MAX_WAITING = 10;
export const WAITING_MINUTES = 120;
export const WAITING_CHANGED_EVENT = 'rahisisha:waiting-orders-changed';
```
`WAITING_KEY` is the name of the notebook page in the phone's storage (like a label on a drawer). `MAX_WAITING` stops the list growing forever: nobody starts ten payments at once. `WAITING_MINUTES` is how long a waiting line stays useful: after two hours the shop puts the held dress back on the shelf, so the line would only confuse. `WAITING_CHANGED_EVENT` is a shout on the same page ("the notebook changed"); the browser's own `storage` event only reaches OTHER tabs.

### announceWaitingChanged()
```js
window.dispatchEvent(new Event(WAITING_CHANGED_EVENT));
```
Shouts the event so the hook re-reads. Wrapped in try/catch because a server render has no `window`. Real life: ringing the shop bell so the assistant looks up from the till.

### cut(value, max)
A safe short text: anything that is not text becomes an empty string. Real life: a shop name field that somehow holds a number must not break the row.

### basketKeyOf(items)
```js
return JSON.stringify(toCheckoutItems(Array.isArray(items) ? items : []));
```
Turns a basket into a text of "product, size, quantity" only (no prices, because `toCheckoutItems` keeps just what the till needs). Two baskets with the same key hold the same things. Example: 2 dresses size M gives the same key tomorrow even if the shop changed the price. `null` becomes `'[]'`.

### parseWaiting(raw)
Reads the stored text safely. Broken text, a non-list, or lines without an order id, shop or whole-number total are dropped. Each kept line is rebuilt with cut strings, a valid date (or the year 1970, which `activeWaiting` hides) and `state` forced to `'waiting'` or `'failed'`. At most `MAX_WAITING` lines. Real life: damaged browser data shows an empty page, never a crash.

### loadWaitingOrders(store)
Reads and sorts newest first. No store, or a store that throws, gives `[]`.

### writeWaiting(store, entries)
Writes, and returns true or false. A full or blocked store only loses this convenience, never the payment.

### recordWaitingOrder(store, order, now)
Builds one clean line (through `parseWaiting`, so the same cleaning rules apply), returns the old list if the order id is already there (SAFE TO REPEAT), otherwise puts the new line on top. `now` is passed in so tests fix the time. Example: pressing pay, the page re-draws, record runs again: still one line.

### dropWaitingOrder(store, orderId)
Removes one order. Only writes when something changed. Used when the order turns paid or is cancelled.

### markWaitingFailed(store, orderId)
Marks that order `failed` so the row offers "Pay again" instead of "waiting" forever.

### activeWaiting(entries, now, minutes)
Keeps lines younger than `minutes`. The shop has released the items after that.

### classifyOrderStatus(answer)
Reads the server's answer. Paid when the payment says paid, or the order is paid, packed, sent or delivered. Cancelled is `closed`. A failed payment is `failed`. Everything else, including a missing or strange answer, is `waiting`. This is the safety rule: unknown never means paid.

### shouldClearBasket(paidKey, currentKey)
True only when the keys are equal and not empty or `[]`. Real life: she started paying for one dress, then added a second. The basket now differs, so it is kept.

### buildOrderRows(waiting, paid)
Merges both lists into display rows. Orders found in both lists show once, as paid. Paid rows carry `needsDelivery` (true until delivery details are saved). Sorted newest first by `whenIso`.

### agoWords(iso, now)
"just now", "5 min ago", "2 hours ago", "3 days ago". A bad date or a time in the future gives "just now".

### How to read the related edits
`CheckoutFlow.js` calls `recordWaitingOrder` the moment the payment starts; `PaymentStatus.js` calls `dropWaitingOrder` when paid; `useMyOrders.js` settles orders that turned paid while the shopper was away.

## WHEN SOMETHING GOES WRONG, RECAP

See the WHEN SOMETHING GOES WRONG section above: read the symptom, check the cause, then the file named there.

## IF YOU ONLY READ THIS PART

This file is the notebook rules for orders that are started but not yet confirmed. Record once, hide after two hours, believe only the server about "paid", empty the basket only if it still matches, and merge with the paid receipts so each order shows once.

## ADDED IN THE SINGLE-SHOP FLOW

New exports, nothing removed: `rowsForShop` (only this shop's rows), `defaultShopTab` (open on Baskets when something is unpaid), `shopTabLabel` ("Baskets (2)"). Tested in [myOrdersShop.test.mjs](../../../tests/myOrdersShop.test.mjs).

## ADDED (shop profile)

`buildOrderRows` passes a paid order's `contacts` to the order card when it has them.

## ADDED (Week 30 Day 4, item names on the card)

- `parseWaiting` now also keeps `itemsText` (for example `ankara top × 1`, cut at 160 characters). Older lines have none and show `''`.
- `buildOrderRows` passes `itemsText` on to every row, paid or waiting (`''` when absent), so the card can say what was bought and the search can match item names.
- Nothing else changed: the stale rule, the paid-wins rule and the row order are as before. See [myOrderInfo.md](myOrderInfo.md) for how the words are written.
