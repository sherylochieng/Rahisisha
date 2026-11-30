**FILE: apps/web/src/components/market/ThanksView.js**

## RELATED FILES

- apps/web/docs/src/components/market/ThanksView.md (its guide, line by line)
- [apps/web/src/hooks/usePaidOrders.js](../../../../src/hooks/usePaidOrders.js) (the receipts and what still needs delivery details)
- [apps/web/src/hooks/useAllBaskets.js](../../../../src/hooks/useAllBaskets.js) (are other baskets still waiting?)
- [apps/web/src/lib/paidOrders.js](../../../../src/lib/paidOrders.js) (buildDeliveryNote, checkDelivery: the sentence and its checks)
- [apps/web/src/lib/checkoutApi.js](../../../../src/lib/checkoutApi.js) (saveDeliveryNote: the existing API that stores the note on each order)
- [apps/web/src/lib/cart.js](../../../../src/lib/cart.js) (loadCustomer: pre-fills the name)
- [apps/web/src/lib/format.js](../../../../src/lib/format.js) (formatNairobiTime) and apps/web/src/lib/marketplaceView.js (kesWords)
- [apps/web/src/app/(market)/thanks/page.js](../../../../src/app/%28market%29/thanks/page.js) (the page that places it)
- [apps/web/src/components/shop/NextToPay.js](../../../../src/components/shop/NextToPay.js) (the card that leads here)

## WHY THIS FILE EXISTS

The end of a shopping trip. After paying several shops, one page shows every receipt and asks for the delivery details ONCE
(name, area, extra details), then sends that sentence to each shop that is missing it. The shopper may also choose a
different place for each shop.

## WHY IMPORTANT

Each shop needs to know where to deliver, but the shopper should not type the same address three times. This page is what
makes buying from many shops feel like one purchase, and it makes sure every seller gets the details.

## DANGER

The delivery words go to each shop through the EXISTING delivery-note API, which accepts a note only for a paid order and
only up to 300 characters. If one shop's save fails, the others must still be saved and the failed one must stay marked as
missing, with a clear message and a retry (never a silent loss). The receipts shown here come from the phone's own list and
are for convenience; the shop's own record is the real one.

## WHAT IT SOLVES

Real life: Amina paid two shops. She sees both receipts, types "Amina Wanjiru", "Kilimani", "Argwings Kodhek Road, gate 3",
keeps "Same place for all shops" ticked and taps Save. Both shops now have "Amina Wanjiru, Kilimani, Argwings Kodhek Road, gate 3".

## SYSTEM DESIGN

Architecture: client component (state in the browser) inside a thin server page. Layer: component (client).
Flow: usePaidOrders -> receipts + pending -> form -> checkDelivery -> buildDeliveryNote -> saveDeliveryNote per order
      (in parallel) -> markSaved for the ones that worked -> screen updates.
In: nothing. Out: markup and one PATCH per pending order. Must never: take payment, or send anything except the note.
Scaling: at most 30 orders on a phone, usually 2 to 5; calls run in parallel so three shops take about as long as one.
Bad input: required fields checked before any call; a 300-character limit shown before saving.
Where it sits: market components, used only by /thanks.

## SYSTEM DESIGN PRINCIPLE

Reuse the existing API and endpoint (one place that stores a delivery note), partial failure handling (settle every call,
keep the successes), idempotent retry (saving the same note again is harmless), thin shell over pure rules.

## RULES

1. Name and area are required, details optional; the finished sentence must fit 300 characters.
2. "Same place for all shops" is on by default; turning it off asks for an area and details per shop.
3. Only orders still missing delivery details are sent; saved ones are shown with a tick.
4. A failed shop shows its own message and stays pending; "Save" can be pressed again for just the failed ones.
5. If other baskets are still waiting, say so at the top with a link to them.

## DECISIONS

Alternative: ask for delivery at each shop's checkout. Rejected (decided with Sheryl, Week 30 Day 3): the shopper would
type it again for every shop. Alternative: a new "save many" API. Rejected: one tested endpoint per order already exists,
and parallel calls are fast enough.

## WHERE USED

(market)/thanks/page.js.

## TRADEOFFS

Gain: one form for many shops, reuse of tested API. Cost: several small requests (one per shop) instead of one.

## HOW TO USE (worked example)

```js
<ThanksView />   // no props, inside the (market) layout
```

## REUSE IN FUTURE PROJECTS

Example 1, a salon booking app: one "where to find you" form for bookings at several salons. Example 2, a farm produce market:
one drop-off point for several farms. Change the words and the save function. Copy checklist: this file, usePaidOrders,
paidOrders.js and its test. First test to run: the paidOrders tests.

## WHEN SOMETHING GOES WRONG

Symptom: "No recent payments" right after paying. Cause: another browser or private window; the list is per browser, and
lasts 72 hours. Symptom: one shop shows "could not save". Cause: that order is not yet marked paid on the server (wait a few
seconds) or the connection dropped; press Save again. Symptom: the form says too long. Cause: the three fields together are over 300 characters.

## LINE BY LINE

```js
const { ready, orders, pending, markSaved } = usePaidOrders();
const baskets = useAllBaskets();
const [name, setName] = useState(''); const [same, setSame] = useState(true);
const [area, setArea] = useState(''); const [details, setDetails] = useState('');
const [perShop, setPerShop] = useState({}); const [errors, setErrors] = useState({});
const [failed, setFailed] = useState({}); const [saving, setSaving] = useState(false);
```
Receipts and pending orders from the ledger, the baskets still waiting, and the form: one name, a "same place for all shops" switch (on), the shared area and details, a place per shop, field errors, per-shop failure messages and a saving flag.

```js
useEffect(() => { setName((n) => n || loadCustomer().name); }, []);
```
Pre-fills the name the shopper typed at checkout, once.

Before the list is read: a calm "Looking for your payments…". With no recent orders: "No recent payments on this phone" and two links.

```js
const fieldsFor = (order) => (same ? { area, details } : perShop[order.orderId] || { area: '', details: '' });
```
Which area and details belong to an order: the shared ones, or that shop's own.

```js
async function handleSave(event) { ... }
```
1. Checks every pending order's form with `checkDelivery` and stops with field errors if any is wrong, before any shop is contacted.
2. Sends one `saveDeliveryNote(order.slug, order.orderId, buildDeliveryNote(...))` per pending order, all at the same time (`Promise.all`), so three shops take about as long as one.
3. Keeps every success (`markSaved`) and records a message for each failure, which stays pending. Pressing Save again sends only the shops still pending, and saving the same note twice is harmless.

The page: a heading ("Everything is paid" when no basket is waiting, otherwise "Your payments so far" with a link to the baskets), one receipt card per shop (shop name, total, items and time in Nairobi, the M-Pesa receipt code, a green tick or "Delivery details needed", and any failure message), then the delivery form while any order still needs it (a checkbox for "same place" only when there are two or more; per-shop fields otherwise).

## WHEN SOMETHING GOES WRONG, RECAP

See the WHEN SOMETHING GOES WRONG section above: read the symptom, check the cause, then the file named there.

## IF YOU ONLY READ THIS PART

`ThanksView` is the end of the trip: every receipt, and one delivery form that sends "Name, area, details" to each shop through the existing delivery-note API. A failed shop never blocks the others and stays pending with a message.
