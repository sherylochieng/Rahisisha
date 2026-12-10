# trackEvent.js

**FILE: apps/web/src/lib/trackEvent.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [src/lib/trackEvent.js](../../../src/lib/trackEvent.js) : the code itself.
- [apps/web/docs/src/lib/trackEvent.md](trackEvent.md) : .. the guide for this file
- [apps/web/tests/trackEvent.test.mjs](../../../tests/trackEvent.test.mjs) : .. tests every rule here
- [apps/web/src/hooks/useTrackEvent.js](../../../src/hooks/useTrackEvent.js) : .. the hook that keeps the memory (localStorage) and calls these rules
- [apps/web/src/components/shop/TrackView.js](../../../src/components/shop/TrackView.js) : .. fires visit and product_view when a shop page opens
- [apps/web/src/components/shop/ContactButtons.js](../../../src/components/shop/ContactButtons.js) : .. gives the tapped button id to kindForButton
- [apps/api/src/services/shopEventParams.js](../../../../api/src/services/shopEventParams.js) : .. the API twin: the same four kind words, checked again on the server
- [apps/api/src/controllers/shopEvents.controller.js](../../../../api/src/controllers/shopEvents.controller.js) : .. answers POST /v1/storefront/:slug/events

## WHY THIS FILE EXISTS

The owner wants to know how many people look at the shop and how many tap WhatsApp or Call. Someone has to decide, on the shopper's phone, WHEN to tell the API. This file holds those rules as plain functions: the four kind words, the "do not count the same thing twice" rules, the address and the body of the message, and a sender that can never break the page.

## WHY IMPORTANT

Without the throttle one shopper pressing refresh ten times would look like ten visitors and the report would lie. Without a never-throw sender a slow network would break the shop page for the shopper. Without matching kind words the API would answer 400 and nothing would be counted.

## DANGER

1. If the kind words here drift from apps/api/src/services/shopEventParams.js the API answers 400 and the report stays at zero (you would notice: Interest and visits shows 0 while people clearly visit).
  2. If sendEvent ever threw, a failed count would break the product page; it must swallow every error.
  3. If personal data were added to the body (name, phone) it would break the promise that only taps and visits are counted.

## WHAT IT SOLVES

Real life: Wanjiru opens Bree Shoes at 9:00, taps WhatsApp at 9:01 and again at 9:01:20 by mistake. The report must show 1 visit and 1 WhatsApp tap, not 3 things. These rules give exactly that.

## SYSTEM DESIGN PRINCIPLE

Functional core, imperative shell (rules here, storage in the hook). Single source of truth for the four kind words on the web side. Defence in depth (the API checks the kind again). Privacy by minimum: only a word and an optional product id leave the phone.

## SYSTEM DESIGN

Architecture: functional core (this file, no screen, no storage) with a thin shell (the hook) around it. Layer: lib.
  Flow: Shopper phone -> page / button -> [trackEvent rules] <- useTrackEvent (memory) -> POST /v1/storefront/:slug/events -> shopEvents.controller -> shopEvents.service -> shop_events table.
  In: slug, kind, optional product id, the memory object, the clock. Out: true/false (send or not), the address, the body.
  Must never: touch the page, throw, or send personal data.
  Scaling: one tiny POST per real action; the API door has its own limit of 60 a minute per address, so 10,000 shops or a bot cannot flood it. Two taps at once: the second sees the first in memory and is skipped.

## RULES

- Only four kinds: visit, whatsapp_tap, call_tap, product_view.
  - visit: once per shopper per Nairobi day.
  - whatsapp_tap and call_tap: at most once a minute per shop and product.
  - product_view: at most once every 30 minutes per product.
  - A visit never carries a product id. Nothing personal is ever sent.
  - sendEvent never throws and never waits for the answer.

## WHY IT IS USED

Called by useTrackEvent (the hook) and read by TrackView and the contact buttons through it. Without it each button would repeat the same throttle code.

## PRACTICAL EXAMPLE

shouldSend({}, 'bree|visit|', 'visit', Date.parse('2026-12-10T06:00:00Z')) -> true.
  Ask again an hour later with the memory marked -> false; ask the next morning -> true.

## DECISIONS

Memory in the browser (localStorage) rather than a cookie: no cookie banner, nothing sent to the server. Rough count rather than exact unique visitors: it is simple, private and good enough to see "people are looking". A real unique-visitor id would need tracking people, which you decided not to do.

## WHERE USED

useTrackEvent.js, TrackView.js (shop page and product page), ContactButtons.js and ShopContactButtons.js (through the hook).

## TRADEOFFS

Gain: private, cheap, simple. Cost: someone clearing the browser, or using two phones, counts twice; a shopper with storage blocked counts every time they open (the API door limit still protects you). Change when you want exact unique visitors.

## HOW TO USE

const seen = {}; const key = eventKey('bree', 'whatsapp_tap', 'p1');
  if (shouldSend(seen, key, 'whatsapp_tap', Date.now())) { sendEvent('bree', 'whatsapp_tap', 'p1'); seen = markSent(seen, key, Date.now()); }
  In the app you do not do this by hand: call useTrackEvent(slug).track('whatsapp_tap', productId).

## REUSE IN FUTURE PROJECTS

1. Salon booking app: the visitors-and-taps idea becomes "page views and Book-now taps". Copy this file, rename the four kind words to your own (page_view, book_tap, call_tap), keep the same throttle rules.
  2. School fee tracker: count how many parents open the fees page and tap "Pay by M-Pesa", to see who needs a reminder.
  Copy checklist: this file + its test + the API twin (shopEventParams.js) so the kind words match; env NEXT_PUBLIC_API_URL; first test to run: node --test tests/trackEvent.test.mjs.
  Rahisisha-specific: Nairobi day (UTC+3) and the storefront address. General: the throttle and never-throw sender.

## WHEN SOMETHING GOES WRONG

Symptom: report shows zeros but the shop is visited. Cause: API not redeployed, migration 046 not run on Neon, or kind words differ. Where: browser Network tab, POST .../events; 404 = old API, 400 = kind words, 500 = migration missing. Fix: deploy API after the migration.
  Symptom: counts too high. Cause: the memory could not be saved (private mode). Fix: acceptable, or lower the limit.

## EXPLAINED PIECE BY PIECE

EVENT_KINDS is the list of allowed words. kindForButton turns a button id into a kind. eventKey makes the memory label. nairobiDay turns a time into the shop's calendar day. shouldSend says yes or no. markSent writes down that it was sent and forgets old entries. eventPath and eventBody build the message. sendEvent posts it quietly.
The four things we count. The same words live in apps/api/src/services/shopEventParams.js.
Real life: "visit" = someone opened the shop; "whatsapp_tap" = they tapped Ask on WhatsApp.

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
export const EVENT_KINDS = Object.freeze(['visit', 'whatsapp_tap', 'call_tap', 'product_view']);
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
const BUTTON_KIND = Object.freeze({ inquiry: 'whatsapp_tap', call: 'call_tap' });
```

Which button id means which kind. The ids come from shopperBuying.js contactButtons(): "inquiry" is Ask on WhatsApp, "call" is Call shop. Real life: the Call shop button has id "call", so tapping it counts as call_tap. Any other id counts as nothing.

```js
export function kindForButton(id) {
  return Object.prototype.hasOwnProperty.call(BUTTON_KIND, id) ? BUTTON_KIND[id] : null;
}
```

kindForButton(id) -> a kind word, or null when the button is not one we count.

```js
const MINUTE = 60 * 1000;
const WAIT = Object.freeze({ visit: 'day', whatsapp_tap: MINUTE, call_tap: MINUTE, product_view: 30 * MINUTE });
```

How long before the same thing may be counted again, in milliseconds. 'day' means once per Nairobi calendar day. Real life: two accidental double taps within a minute count once; a real second tap an hour later counts again.

```js
export function nairobiDay(ms) {
  return new Date(ms + 3 * 60 * MINUTE).toISOString().slice(0, 10);
}
```

nairobiDay(ms) -> "2026-12-10". Nairobi is UTC+3 with no daylight saving, so adding 3 hours then reading the UTC date is exact. Real life: 22:30 UTC on 9 December is already 10 December in Nairobi.

```js
export function eventKey(slug, kind, productId) {
  return `${slug}|${kind}|${productId || ''}`;
}
```

eventKey(slug, kind, productId) -> the label used in the memory. A missing product id is an empty string so a visit has one label.

```js
export function shouldSend(seen, key, kind, nowMs) {
  const wait = WAIT[kind];
  if (!wait) return false;
  const last = seen && typeof seen === 'object' ? seen[key] : undefined;
  if (!Number.isFinite(last)) return true;
  if (wait === 'day') return nairobiDay(last) !== nairobiDay(nowMs);
  return nowMs - last >= wait;
}
```

shouldSend(seen, key, kind, nowMs) -> true when this should be sent now. Unknown kinds are never sent. seen is a plain object { label: lastSentMs }. Real life: seen['bree|visit|'] was set this morning -> false until tomorrow.

```js
export function markSent(seen, key, nowMs) {
  const next = {};
  const old = seen && typeof seen === 'object' ? seen : {};
  for (const k of Object.keys(old)) {
    if (Number.isFinite(old[k]) && nowMs - old[k] < 2 * 24 * 60 * MINUTE) next[k] = old[k];
  }
  next[key] = nowMs;
  return next;
}
```

markSent(seen, key, nowMs) -> a NEW memory object with this label set to now. Entries older than two days are dropped so the memory in the phone never grows without end. The old object is not changed (safe to use with React state).

```js
export function eventPath(slug) {
  return `/storefront/${encodeURIComponent(slug)}/events`;
}
```

eventPath(slug) -> "/storefront/bree-shoes/events", added after the API address (which already ends in /v1).

```js
export function eventBody(kind, productId) {
  const body = { kind };
  if (kind !== 'visit' && typeof productId === 'string' && productId) body.productId = productId;
  return JSON.stringify(body);
}
```

eventBody(kind, productId) -> the JSON text sent. Only the kind and, for taps and product views, the product id. A visit has no product.

```js
export function sendEvent(slug, kind, productId, fetchFn = globalThis.fetch, base = process.env.NEXT_PUBLIC_API_URL) {
  try {
    if (!slug || typeof fetchFn !== 'function') return;
    const result = fetchFn(`${base}${eventPath(slug)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: eventBody(kind, productId),
      keepalive: true,
    });
    if (result && typeof result.catch === 'function') result.catch(() => {});
  } catch {
    // A failed count must never break the shop page.
  }
}
```

sendEvent(slug, kind, productId) -> posts the message and forgets it. It NEVER throws and does not wait for the answer. keepalive lets the post finish even when the tap opens WhatsApp and the page goes away. fetchFn and base can be swapped in tests. Real life: the network is down in Kibera -> the catch swallows it, the shopper sees nothing wrong.

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Symptom: report shows zeros but the shop is visited. Cause: API not redeployed, migration 046 not run on Neon, or kind words differ. Where: browser Network tab, POST .../events; 404 = old API, 400 = kind words, 500 = migration missing. Fix: deploy API after the migration.
  Symptom: counts too high. Cause: the memory could not be saved (private mode). Fix: acceptable, or lower the limit.

## If you only read this part

- **Why This File Exists:**   The owner wants to know how many people look at the shop and how many tap WhatsApp or Call. Someone has to decide, on the shopper's phone, WHEN to tell the API. This file holds those rules as plain functions: the four kind words, the "do not count the same thing twice" rules, the address and the body of the message, and a sender that can never break the page.
- **What It Solves:**   Real life: Wanjiru opens Bree Shoes at 9:00, taps WhatsApp at 9:01 and again at 9:01:20 by mistake. The report must show 1 visit and 1 WhatsApp tap, not 3 things. These rules give exactly that.
- **How To Use:**   const seen = {}; const key = eventKey('bree', 'whatsapp_tap', 'p1');   if (shouldSend(seen, key, 'whatsapp_tap', Date.now())) { sendEvent('bree', 'whatsapp_tap', 'p1'); seen = markSent(seen, key, Date.now()); }   In the app you do not do this by hand: call useTrackEvent(slug).track('whatsapp_tap', productId).
