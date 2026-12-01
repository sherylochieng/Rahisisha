# **orderProgress.js**

**FILE:** `apps/web/src/lib/orderProgress.js`

## RELATED FILES

- [src/lib/orderProgress.js](../../../src/lib/orderProgress.js) : the code itself
- [tests/orderProgress.test.mjs](../../../tests/orderProgress.test.mjs) : tests
- [src/lib/orderSteps.js](../../../src/lib/orderSteps.js) : step rules used here
- [src/hooks/useOrderProgress.js](../../../src/hooks/useOrderProgress.js) : fetches and calls applyAnswers
- [src/lib/checkoutApi.js](../../../src/lib/checkoutApi.js) : lookupOrders
- [src/components/market/MyOrdersView.js](../../../src/components/market/MyOrdersView.js) : draws the sections

## IF YOU ONLY READ THIS PART

Remembered paid orders are asked about per shop in groups of 20 (`idsBySlug`), the answers are written on the rows (`applyAnswers`), then rows are sorted into attention / awaiting / delivered (`groupOrderRows`).

## THE HEADER, EXPLAINED

Everything below is the header comment of the file, in the same words, so this guide can be used alone.

FILE: apps/web/src/lib/orderProgress.js

### RELATED FILES

- apps/web/docs/src/lib/orderProgress.md : the guide for this file
- apps/web/tests/orderProgress.test.mjs : tests for every rule
- apps/web/src/lib/orderSteps.js : the step words and the awaiting/delivered rules used here
- apps/web/src/lib/myOrders.js : builds the rows this file reads (state waiting|failed|paid)
- apps/web/src/hooks/useOrderProgress.js : asks the API (lookupOrders) and calls applyAnswers
- apps/web/src/lib/checkoutApi.js : lookupOrders helper that returns the answers
- apps/web/src/components/market/MyOrdersView.js : draws the three sections from groupOrderRows
- apps/api/src/controllers/orderTracking.controller.js : the lookup endpoint (max 20 ids per call)


### WHY THIS FILE EXISTS

The shopper's phone remembers paid orders as "Paid". The shop may since have packed,
sent or delivered them. This file takes the remembered rows plus the API's fresh
answers and produces rows with the real status, then sorts them into the sections
of the orders page: needs attention, awaiting delivery, delivered.


### WHY IMPORTANT

It is the join between local memory and the server. Getting it wrong means a
delivered order still shows as "Paid", or a waiting payment is hidden.


### DANGER

- Waiting/failed payment rows must stay on top untouched (the shopper may need to pay again).
- An answer for an unknown order id must be ignored, never invent a row.
- More than 20 ids in one API call is refused (400), so ids are split into groups of 20.


### WHAT IT SOLVES

Real life: Wanjiru bought from Amina's boutique and from a hardware shop. The page makes
one call per shop (not one per order) and shows "Awaiting delivery (1)" and "Delivered (1)".


### SYSTEM DESIGN

Architecture: functional core. Layer: lib.
Flow: localStorage -> buildOrderRows -> rows -> [idsBySlug] -> hook -> API lookup ->
      [applyAnswers] -> [groupOrderRows] -> MyOrdersView
In: rows and answers. Out: new rows / groups. Never mutates its inputs, never fetches.
Scaling: a shopper with 200 paid orders gets 10 calls per shop at most; the
server does the work per shop slug so no shop sees another shop's orders.
Bad input: non-arrays give empty results; junk answers are skipped.


### SYSTEM DESIGN PRINCIPLE

Functional core / imperative shell, immutability (copy, never edit), fail-soft
(no answer = keep showing the stored "Paid"), least privilege (only ids, per shop).


### RULES

- Only rows with state 'paid' are looked up.
- The status comes from the answer's orderStatus; no answer keeps 'paid'.
- deliveryFeeCents is copied only when it is a whole number >= 0.
- Order inside a section: newest first (by whenIso).


### DECISIONS

Alternative: one call for all shops. Rejected: the API is per shop and guarded by
that shop's row security, so one call per shop slug is the safe shape.


### WHERE USED

useOrderProgress hook, MyOrdersView.


### TRADEOFFS

+ Pure, easy to test. - Needs the hook to fetch; this file alone shows nothing.


### HOW TO USE

  const jobs = idsBySlug(rows);              // { 'aminas': [['id1','id2']] }
  const answers = { id1: { orderStatus:'sent', deliveryFeeCents: 20000 } };
  const fresh = applyAnswers(rows, answers);  // rows with orderStatus + deliveryFeeCents
  const { attention, awaiting, delivered } = groupOrderRows(fresh);


### REUSE IN FUTURE PROJECTS

1. Salon app: remembered bookings on the phone, "lookup" asks the salon for the latest
   state of each booking id; same chunking by salon.
2. School fee tracker: parents' remembered payments refreshed per school.
Checklist: copy file + test, change the row field names, keep chunk size equal to the API limit.
Rahisisha-specific: row shape from myOrders.js. General: chunk, apply, group.


### WHEN SOMETHING GOES WRONG

- Symptom: delivered order stays under "Awaiting". Cause: answer missing for that id
  (API down or order from another shop slug). Fix: check the network call in the hook.
- Symptom: API 400 on lookup. Cause: more than 20 ids. Fix: keep LOOKUP_CHUNK at 20.

EXPLAINED PIECE BY PIECE (simple words)
- idsBySlug: makes the shopping list of questions for the API, grouped per shop.
- applyAnswers: writes the shop's answers onto the remembered rows.
- groupOrderRows: sorts rows into the sections of the page.

## LINE BY LINE

Each block is a piece of the file, followed by what it does, why it is there and a real-life picture.

```js
import { isAwaitingDelivery, isDelivered } from './orderSteps.js';
```

In plain words: Part of the piece above: it continues the same job, line by line as written.

```js
export const LOOKUP_CHUNK = 20;
```

In plain words: Same number as the API's MAX_LOOKUP_IDS: the most ids one call may carry.

```js
export function idsBySlug(rows) {
  const out = {};
  if (!Array.isArray(rows)) return out;
  for (const row of rows) {
    if (!row || row.state !== 'paid' || !row.slug || !row.orderId) continue;
    const groups = (out[row.slug] = out[row.slug] || [[]]);
    let last = groups[groups.length - 1];
    if (last.length >= LOOKUP_CHUNK) groups.push((last = []));
    if (!last.includes(row.orderId)) last.push(row.orderId);
  }
  return out;
}
```

In plain words: idsBySlug(rows) -> { slug: [[id x20], [id...]] } for paid rows only. Real life: 3 paid orders at Amina's -> { aminas: [[a,b,c]] }.

```js
export function applyAnswers(rows, answers) {
  if (!Array.isArray(rows)) return [];
  const known = answers && typeof answers === 'object' ? answers : {};
  return rows.map((row) => {
    if (!row || row.state !== 'paid') return row;
    const a = known[row.orderId];
    const fee = a && Number.isInteger(a.deliveryFeeCents) && a.deliveryFeeCents >= 0 ? a.deliveryFeeCents : null;
    const status = a && typeof a.orderStatus === 'string' ? a.orderStatus : 'paid';
    return { ...row, orderStatus: status, deliveryFeeCents: fee };
  });
}
```

In plain words: applyAnswers(rows, answers) -> new rows. `answers` is { [orderId]: { orderStatus, deliveryFeeCents } }. Paid rows get orderStatus (default 'paid') and deliveryFeeCents (number or null). Other rows pass through unchanged. Inputs are never edited.

```js
function newestFirst(a, b) {
  return String(b.whenIso || '').localeCompare(String(a.whenIso || ''));
}
```

In plain words: newestFirst(a, b): sort helper; later whenIso comes first. Missing dates sink to the end.

```js
export function groupOrderRows(rows) {
  const out = { attention: [], awaiting: [], delivered: [] };
  if (!Array.isArray(rows)) return out;
  for (const row of rows) {
    if (!row) continue;
    if (row.state !== 'paid') out.attention.push(row);
    else if (isDelivered(row.orderStatus)) out.delivered.push(row);
    else if (isAwaitingDelivery(row.orderStatus || 'paid')) out.awaiting.push(row);
  }
  out.attention.sort(newestFirst);
  out.awaiting.sort(newestFirst);
  out.delivered.sort(newestFirst);
  return out;
}
```

In plain words: groupOrderRows(rows) -> { attention, awaiting, delivered }. attention: waiting and failed payments. awaiting: paid/packed/sent. delivered: delivered. A paid row with no status yet counts as awaiting (the stored "Paid"). anything else (cancelled) is hidden from these sections on purpose

## WHEN SOMETHING GOES WRONG

- Symptom: delivered order stays under Awaiting. Cause: no answer for that id (offline or wrong shop). Fix: look at the lookup call in the Network tab.
- Symptom: API 400 on lookup. Cause: over 20 ids. Fix: keep LOOKUP_CHUNK = 20.
