# **useOrderProgress.js**

**FILE:** `apps/web/src/hooks/useOrderProgress.js`

## RELATED FILES

- [src/hooks/useOrderProgress.js](../../../src/hooks/useOrderProgress.js) : the code itself
- [src/lib/orderProgress.js](../../../src/lib/orderProgress.js) : the rules
- [src/lib/checkoutApi.js](../../../src/lib/checkoutApi.js) : lookupOrders
- [src/components/market/MyOrdersView.js](../../../src/components/market/MyOrdersView.js) : orders page uses it
- [src/components/shop/ReceiptProgress.js](../../../src/components/shop/ReceiptProgress.js) : receipt uses it
- [tests/orderProgress.test.mjs](../../../tests/orderProgress.test.mjs) : tests the rules it calls

## IF YOU ONLY READ THIS PART

Give it rows, get the same rows back with `orderStatus` and `deliveryFeeCents` refreshed from the shop on mount, on becoming visible, and every minute. Failures change nothing.

## THE HEADER, EXPLAINED

Everything below is the header comment of the file, in the same words, so this guide can be used alone.

FILE: apps/web/src/hooks/useOrderProgress.js   (Delivery tracker: fresh delivery status for remembered paid orders)


### RELATED FILES

  apps/web/docs/src/hooks/useOrderProgress.md  (its guide, line by line)
  apps/web/src/lib/orderProgress.js  (idsBySlug and applyAnswers: every rule; this hook only fetches and wires state)
  apps/web/src/lib/orderSteps.js  (the words and sections for the statuses this hook brings back)
  apps/web/src/lib/checkoutApi.js  (lookupOrders: the shop's public answer for up to 20 order ids)
  apps/web/src/hooks/useMyOrders.js  (gives the remembered rows this hook refreshes)
  apps/web/src/components/market/MyOrdersView.js  (orders page: uses it for all paid rows)
  apps/web/src/components/shop/ReceiptProgress.js  (the receipt: uses it for the single order on screen)
  apps/web/tests/orderProgress.test.mjs  (tests the rules this hook calls)
  apps/api/src/controllers/orderTracking.controller.js  (the lookup endpoint)


### WHY THIS FILE EXISTS

  Two screens (receipt and orders page) need the same thing: "what step is this paid order on now?". That is state,
  timers and network work, so it lives in one hook and both screens stay thin pictures.


### WHY IMPORTANT

  Without it the shopper would keep seeing "Paid" after the shop sent the parcel, and would not know when to expect it.


### DANGER

  1. A failed call must change nothing: the shopper keeps seeing the stored "Paid" instead of an error.
  2. Calls must not pile up or keep running after the screen closes (a state change on a gone page).
  3. Never send more than 20 ids per call (orderProgress.idsBySlug already splits them).


### WHAT IT SOLVES

  Wanjiru opens "My orders" on Friday. The shop packed her order on Thursday. The hook asks Amina's till once and the row
  now says "Packed, step 2 of 4".


### SYSTEM DESIGN

  Architecture: custom hook as the imperative shell around the functional core in orderProgress.js. Layer: hook.
  Flow: rows -> idsBySlug -> lookupOrders (one call per shop and group of 20) -> answers by order id -> applyAnswers -> rows.
  In: the rows from useMyOrders (or a one-row list on the receipt). Out: the same rows with orderStatus and deliveryFeeCents.
  Must never: change the stored lists, or decide anything about money.
  Scaling: one call per shop per round; rounds are one minute apart and only while the page is visible.


### SYSTEM DESIGN PRINCIPLE

  Functional core and imperative shell, fail soft, DRY (one hook for two screens), least privilege (only order ids go out).


### RULES

  1. Ask on mount, when the page becomes visible again, and every 60 seconds while visible.
  2. Only rows with state 'paid' are asked about.
  3. A refused or failed call leaves the earlier answers in place.
  4. Delivered orders are still included once, so the page can show them in "Delivered".


### DECISIONS

  60 seconds, not 20: a parcel does not change by the second, and this saves the shop's till from lots of calls.


### WHERE USED

  MyOrdersView.js and ReceiptProgress.js.


### TRADEOFFS

  Gain: always fairly fresh. Cost: a small request per shop each minute while the page is open.


### HOW TO USE

  const fresh = useOrderProgress(rows);    // rows from useMyOrders()
  fresh[0].orderStatus  // 'paid' | 'packed' | 'sent' | 'delivered'
  On the receipt: useOrderProgress([{ orderId, slug, state: 'paid' }])[0]


### REUSE IN FUTURE PROJECTS

  1. Salon app: refresh the state of remembered bookings per salon. Swap lookupOrders for lookupBookings.
  2. Farm marketplace: refresh remembered orders per farm. Same shape.
  Checklist: copy hook + orderProgress.js + its test, change the API helper, keep one call per seller.


### WHEN SOMETHING GOES WRONG

  - Symptom: status never changes. Cause: the lookup call fails (offline, wrong slug). Fix: open the browser Network tab and
    look for POST .../orders/lookup.
  - Symptom: the page flickers. Cause: rows are recreated every render and the key changes. The hook uses a text key of ids
    to avoid that; check the key.


### EXPLAINED PIECE BY PIECE

  key: a short text of all paid ids, so we only re-ask when the list really changes.
  load: asks every shop, merges the answers.
  effect: runs load now, on visible, and every minute; cleans up when the screen goes away.
  useMemo: applies the answers to the rows only when rows or answers change.

## LINE BY LINE

Each block is a piece of the file, followed by what it does, why it is there and a real-life picture.

```js
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { applyAnswers, idsBySlug } from '../lib/orderProgress';
import { lookupOrders } from '../lib/checkoutApi';
```

In plain words: Part of the piece above: it continues the same job, line by line as written.

```js
const REFRESH_MS = 60000;
```

In plain words: How often to ask again while the page is open and visible (one minute).

```js
export function useOrderProgress(rows) {
  const [answers, setAnswers] = useState({});
  const latest = useRef(rows);
  latest.current = rows;
```

In plain words: useOrderProgress(rows): see HOW TO USE above. answers: { [orderId]: { orderStatus, deliveryFeeCents } } from the shops. The newest rows, readable inside load() without making load change every render.

```js
  const key = (Array.isArray(rows) ? rows : [])
    .filter((r) => r && r.state === 'paid')
    .map((r) => `${r.slug}:${r.orderId}`)
    .sort()
    .join(',');
```

In plain words: key: changes only when the set of paid orders changes (not on every render).

```js
  const load = useCallback(async () => {
    const jobs = idsBySlug(latest.current);
    const found = {};
    for (const slug of Object.keys(jobs)) {
      for (const group of jobs[slug]) {
        try {
          const res = await lookupOrders(slug, group);
          if (res && res.ok && Array.isArray(res.data)) {
            for (const a of res.data) if (a && a.orderId) found[a.orderId] = a;
          }
        } catch {
        }
      }
    }
    if (Object.keys(found).length > 0) setAnswers((old) => ({ ...old, ...found }));
  }, []);
```

In plain words: load(): ask every shop about its paid orders and merge what comes back. Never throws. eslint-disable-next-line no-await-in-loop offline: keep what we had

```js
  useEffect(() => {
    if (!key) return undefined;
    let alive = true;
    const run = () => { if (alive) load(); };
    run();
    const onVisible = () => { if (document.visibilityState === 'visible') run(); };
    document.addEventListener('visibilitychange', onVisible);
    const timer = setInterval(() => { if (document.visibilityState === 'visible') run(); }, REFRESH_MS);
    return () => {
      alive = false;
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [key, load]);
```

In plain words: Part of the piece above: it continues the same job, line by line as written.

```js
  return useMemo(() => applyAnswers(rows, answers), [rows, answers]);
}
```

In plain words: Part of the piece above: it continues the same job, line by line as written.

## WHEN SOMETHING GOES WRONG

- Symptom: status never changes. Cause: lookup failing (offline, wrong slug). Fix: Network tab, POST .../orders/lookup.
- Symptom: flicker. Cause: key changing every render. Fix: check the key text of ids.
