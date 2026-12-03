**FILE: apps/web/src/lib/paidOrders.js**

## RELATED FILES

- apps/web/docs/src/lib/paidOrders.md (its guide, line by line)
- [apps/web/tests/paidOrders.test.mjs](../../../tests/paidOrders.test.mjs) (tests every rule in this file)
- [apps/web/src/lib/baskets.js](../../../src/lib/baskets.js) (shopNameFor gives the shop's name for a receipt)
- [apps/web/src/lib/cart.js](../../../src/lib/cart.js) (loadCustomer: the name the shopper typed at checkout)
- [apps/web/src/hooks/usePaidOrders.js](../../../src/hooks/usePaidOrders.js) (the hook that reads the ledger in the browser)
- [apps/web/src/components/shop/PaymentStatus.js](../../../src/components/shop/PaymentStatus.js) (records an order here the moment it is paid)
- [apps/web/src/components/shop/NextToPay.js](../../../src/components/shop/NextToPay.js) (offers the next shop to pay, or the thank-you page)
- [apps/web/src/components/market/ThanksView.js](../../../src/components/market/ThanksView.js) (the "Everything is paid" page body)
- [apps/web/src/lib/checkoutApi.js](../../../src/lib/checkoutApi.js) (saveDeliveryNote: where the delivery words finally go)

## WHY THIS FILE EXISTS

A shopper pays several shops, one M-Pesa payment each. Each payment screen only knows its own order. This file is the
shopper's own small receipt book on their phone: one line per paid order. It lets the "Everything is paid" page list all
receipts and ask for delivery details ONCE for all shops, and it builds the one short delivery sentence the shop will read.

## WHY IMPORTANT

Without it the shopper would type their name and address again at every shop, and would have no single place to see what
they paid. With it the trip ends neatly and every seller gets the delivery details.

## DANGER

The ledger is for convenience only. It is NEVER proof of payment and never used to decide anything on the server: the
server knows what was really paid. Anyone can edit their own phone's storage, so the ledger must never be trusted for money.
Also: it holds a name and an area on the phone, so it must never hold secrets (no PIN, no full phone number).
And recording an order twice (the payment screen can re-run) must not make two lines: recordPaidOrder is safe to repeat.

## WHAT IT SOLVES

Real life: Amina pays Zawadi Fashions (KES 5,000) and Mama Njeri Shoes (KES 600). The "Everything is paid" page shows both
M-Pesa receipts, she types "Amina Wanjiru, Kilimani, Argwings Kodhek Road gate 3" once, and both shops receive that sentence.

## SYSTEM DESIGN

Architecture: functional core over a storage-like object (length not needed: one key), tested with a plain fake.
Layer: lib.
Flow: PaymentStatus (paid) -> recordPaidOrder -> phone storage -> usePaidOrders -> ThanksView / NextToPay
      -> buildDeliveryNote -> saveDeliveryNote (existing API, one call per order) -> markDeliverySaved.
In: plain objects and the storage. Out: arrays and strings. Must never: call the network or touch React.
Scaling: at most MAX_ENTRIES (30) lines on one phone; independent of the number of shops on the platform.
Bad input: broken text gives an empty ledger, odd lines are dropped, strings are cut to safe lengths.
Where it sits in Rahisisha: marketplace web layer, next to cart.js (a basket before paying) and baskets.js (all baskets).

## SYSTEM DESIGN PRINCIPLE

Functional core and imperative shell. Idempotent writes (same order recorded twice = one line). Server is the only
authority for money; the browser keeps drafts and convenience. DRY: the delivery sentence is built in one place.

## RULES

1. One line per order id, newest first, at most 30 lines.
2. A line holds: orderId, slug, shopName, totalCents, itemCount, receipt (the M-Pesa code), paidAt, deliverySaved.
3. Only recent lines (default 72 hours) are shown on the thank-you page.
4. The delivery sentence is "Name, area, details": blanks skipped, at most 300 characters (the API's limit).
5. Area is required, name is required, details are optional.

## DECISIONS

Alternative: ask the server for "all my orders". Rejected for now: the shopper has no account; the phone's own list is
enough and costs nothing. Alternative: one delivery note shared by the server. Rejected: each shop only sees its own order.
Alternative: keep delivery fields in the basket. Rejected: they are asked only after payment (the API accepts a note only
for a paid order).

## WHERE USED

PaymentStatus.js (record), usePaidOrders.js (read), ThanksView.js and NextToPay.js (show), and the tests.

## TRADEOFFS

Gain: no login, no server cost, one delivery form for many shops. Cost: per browser; clearing browser data loses the list
(the shops still have the orders). Change it when: shoppers ask to see old orders on another device (then add accounts).

## HOW TO USE (worked example)

```js
recordPaidOrder(localStorage, { orderId, slug, shopName, totalCents, itemCount, receipt }, new Date());
const recent = recentOrders(loadPaidOrders(localStorage), new Date());
const note = buildDeliveryNote({ name: 'Amina', area: 'Kilimani', details: 'gate 3' });  // 'Amina, Kilimani, gate 3'
markDeliverySaved(localStorage, ['order-1', 'order-2']);
```

## REUSE IN FUTURE PROJECTS

Example 1, a salon booking app: a "paid bookings" ledger and one "where do we find you" form for several salons.
Example 2, a farm produce market: a ledger of paid farm orders and one drop-off point for all farms. Rename the key and
the fields. Rahisisha specific: the M-Pesa receipt field and the key name. General: everything else.
Copy checklist: this file, paidOrders.test.mjs, usePaidOrders.js. First test to run: "recording the same order twice
keeps one line".

## WHEN SOMETHING GOES WRONG

Symptom: the thank-you page is empty after paying. Cause: PaymentStatus did not record the order (the storage was blocked),
or 72 hours have passed. Symptom: two lines for one payment. Cause: orderId changed between records. Symptom: delivery save
fails with "up to 300 characters". Cause: name, area and details together are too long; buildDeliveryNote cuts, but the
form should warn first.

## LINE BY LINE

```js
export const LEDGER_KEY = 'rahisisha-paid-orders';
export const MAX_ENTRIES = 30;
export const RECENT_HOURS = 72;
export const NOTE_MAX = 300;
export const PAID_ORDERS_CHANGED_EVENT = 'rahisisha:paid-orders-changed';
```
The name the phone files the list under, the most orders kept (30), how long an order counts as "this trip" (72 hours), the longest delivery note the API accepts (300 characters), and our own small signal for this tab.

```js
export function announcePaidOrdersChanged() { window.dispatchEvent(new Event(...)) }
```
Tells screens in THIS tab that the list changed (the browser only tells other tabs). Wrapped in try/catch and a `window` check, so outside a browser it does nothing.

```js
const cut = (value, max) => (typeof value === 'string' ? value.trim().slice(0, max) : '');
```
A trimmed string no longer than `max`; anything that is not text becomes `''`.

```js
export function parseLedger(raw) { ... }
```
Reads the saved text safely. Broken text gives `[]`. A line is kept only if it has an `orderId`, a `slug` and a whole, non-negative `totalCents`. Strings are cut to safe lengths, `receipt` must be text, `paidAt` must be a real date (otherwise 1970, so it never shows as recent), and `deliverySaved` is forced to `true` or `false`. At most 30 lines.

```js
export function loadPaidOrders(store) { ... .sort(newest first) }
```
Reads through `parseLedger` and sorts newest first. A missing or blocked store gives `[]`.

```js
function writeLedger(store, entries) { ... }
```
Writes the list back (max 30) and swallows a full or blocked storage: the payment itself is fine, only the convenience list is lost.

```js
export function recordPaidOrder(store, order, now = new Date()) { ... }
```
Builds one clean line (through `parseLedger`, so the same rules apply), and if that order id is already in the list it returns the list unchanged. That is what makes it safe to repeat: a payment screen that runs its "paid" step twice makes no second line and does not undo a saved-delivery tick. `now` is a parameter so tests control time.

```js
export function recentOrders(entries, now, hours = 72) { ... }
export function pendingDelivery(entries) { return entries.filter((e) => !e.deliverySaved); }
```
Orders within the last 72 hours; and the orders that still have no delivery details.

```js
export function markDeliverySaved(store, orderIds) { ... }
```
Ticks the orders whose delivery note was saved, ignoring unknown ids, and writes the list back.

```js
export function buildDeliveryNote({ name, area, details }) { ... .join(', ').slice(0, NOTE_MAX) }
```
The one sentence a shop reads: parts are cleaned (extra spaces collapsed), blanks skipped, joined with commas and cut at 300 characters. Example: `Amina Wanjiru, Kilimani, Argwings Kodhek Road, gate 3`.

```js
export function checkDelivery({ name, area, details }) { ... return { ok, errors } }
```
Name and area are required (`Type your name`, `Type the area or town`). If the finished sentence would pass 300 characters, `details` gets a "Too long: N of 300" message, so the shopper is warned before pressing Save.

## WHEN SOMETHING GOES WRONG, RECAP

See the WHEN SOMETHING GOES WRONG section above: read the symptom, check the cause, then the file named there.

## IF YOU ONLY READ THIS PART

This file is the shopper's own receipt book on their phone: `recordPaidOrder` (once per order), `loadPaidOrders` / `recentOrders` / `pendingDelivery` (look at it), `markDeliverySaved` (tick off), `buildDeliveryNote` and `checkDelivery` (the one delivery sentence and its checks). It is a convenience list and never proof of payment: the server decides everything about money. Run `cd apps/web && npm test`; first look at "recording the same order twice keeps one line".

## ADDED (shop profile)

A paid receipt line can carry `contacts` (cleaned by `cleanContacts`: only good 254 numbers and short text). Old receipts have no such key. Tested in [paidContacts.test.mjs](../../tests/paidContacts.test.md).

## ADDED (Week 30 Day 4, item names on the card)

- `parseLedger` now also keeps `itemsText` (for example `ankara top × 1`, cut at 160 characters). A line saved earlier has none and shows `''`.
- `recordPaidOrder` is unchanged: it passes the whole order through `parseLedger`, so the new field is kept without any other edit. See [myOrderInfo.md](myOrderInfo.md).
