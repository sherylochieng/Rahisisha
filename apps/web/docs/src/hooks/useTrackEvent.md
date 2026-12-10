# useTrackEvent.js

**FILE: apps/web/src/hooks/useTrackEvent.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [src/hooks/useTrackEvent.js](../../../src/hooks/useTrackEvent.js) : the code itself.
- [apps/web/docs/src/hooks/useTrackEvent.md](useTrackEvent.md) : .. the guide for this file
- [apps/web/src/lib/trackEvent.js](../../../src/lib/trackEvent.js) : .. the rules this hook applies (throttle, address, sender)
- [apps/web/src/components/shop/TrackView.js](../../../src/components/shop/TrackView.js) : .. uses this hook to count a visit or product view on page open
- [apps/web/src/components/shop/ProductBuyBox.js](../../../src/components/shop/ProductBuyBox.js) : .. uses this hook for the WhatsApp and Call taps on a product page
- [apps/web/src/components/shop/ShopContactButtons.js](../../../src/components/shop/ShopContactButtons.js) : .. uses this hook for the taps on the Contact tab
- [apps/web/tests/trackEvent.test.mjs](../../../tests/trackEvent.test.mjs) : .. tests the rules; tests/interestLayout.test.mjs checks the wiring

## WHY THIS FILE EXISTS

One job: remember, on this phone, what was already counted, and call the rules in trackEvent.js. Three components need exactly this, so it lives in one hook instead of three copies.

## WHY IMPORTANT

It is the only place that touches localStorage for counting. If it were copied into each component, one copy would forget the try/catch and break the page for shoppers whose browser blocks storage.

## DANGER

If reading or writing the memory threw, the shop page would crash for shoppers in private mode. Every storage line is wrapped so the worst case is counting twice. If track changed identity on every render, effects using it would fire again and again.

## WHAT IT SOLVES

Real life: Wanjiru taps WhatsApp on a product. The button calls track('whatsapp_tap', productId). The hook checks her phone's memory, sends once, and writes the time down.

## SYSTEM DESIGN PRINCIPLE

Single responsibility (memory only). DRY (one hook for every counting spot). Fail quietly (counting is a bonus, never a requirement).

## SYSTEM DESIGN

Layer: hook (thin shell around the functional core trackEvent.js).
  Flow: component -> useTrackEvent(slug).track(kind, productId) -> localStorage memory + trackEvent rules -> sendEvent -> API.
  In: slug. Out: { track }. Must never: throw, render anything, send personal data.
  Scaling: one small object in each phone; no shared state between shoppers.

## RULES

- track is stable between renders (useCallback on slug).
  - Every storage read and write is inside try/catch.
  - No slug means nothing is sent.
  - Runs in the browser only (the file says use client).

## WHY IT IS USED

Without it the throttle and the memory would be repeated in TrackView, ProductBuyBox and ShopContactButtons.

## PRACTICAL EXAMPLE

const { track } = useTrackEvent('bree-shoes');
  <a href={wa} onClick={() => track('whatsapp_tap', product.id)}>Ask on WhatsApp</a>

## DECISIONS

localStorage rather than a cookie (no banner, nothing sent). A hook rather than a context provider: there is no shared state, each call reads the memory fresh so two tabs agree.

## WHERE USED

TrackView.js, ProductBuyBox.js, ShopContactButtons.js.

## TRADEOFFS

Reading localStorage on every tap costs microseconds; in return two open tabs never double count.

## HOW TO USE

1. import { useTrackEvent } from '../../hooks/useTrackEvent';
  2. const { track } = useTrackEvent(slug);
  3. call track('visit') in an effect, or track('call_tap', productId) in an onClick.

## REUSE IN FUTURE PROJECTS

1. Salon booking app: the visitors-and-taps idea becomes "page views and Book-now taps". Copy this file, rename the four kind words to your own (page_view, book_tap, call_tap), keep the same throttle rules.
  2. School fee tracker: count how many parents open the fees page and tap "Pay by M-Pesa", to see who needs a reminder.
  Copy checklist: this hook + trackEvent.js + its test + the API twin (shopEventParams.js) so the kind words match; env NEXT_PUBLIC_API_URL; first test to run: node --test tests/trackEvent.test.mjs.
  Rahisisha-specific: Nairobi day (UTC+3) and the storefront address. General: the throttle and never-throw sender.
  Ready-to-paste snippet in a salon app: const { track } = useTrackEvent('salon-amani'); <button onClick={() => track('book_tap', service.id)}>Book now</button>

## WHEN SOMETHING GOES WRONG

Symptom: every refresh counts a visit. Cause: storage blocked or STORAGE_KEY cleared. Where: Application tab -> Local Storage -> rahisisha:events. Fix: expected in private mode.
  Symptom: taps never counted. Cause: the component forgot to pass slug. Where: the button's onClick. Fix: pass slug.

## EXPLAINED PIECE BY PIECE

STORAGE_KEY names the box in the phone. readSeen and writeSeen open and save the box safely. useTrackEvent returns track, which asks the rules, sends, and saves.
'use client';

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import { useCallback } from 'react';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
import { eventKey, markSent, sendEvent, shouldSend } from '../lib/trackEvent';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
const STORAGE_KEY = 'rahisisha:events';
```

The name of the box in the shopper's phone where we remember what was already counted. Nothing in it is personal: labels and times only.

```js
function readSeen() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}
```

readSeen() -> the memory object, or {} when there is none or the browser blocks storage. Real life: a shopper in private mode gets {} every time, so they may be counted twice. That is acceptable.

```js
function writeSeen(seen) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seen));
  } catch {
    // Blocked or full: we may count this shopper again next time. Nothing else breaks.
  }
}
```

writeSeen(seen) -> saves the memory; silently does nothing when storage is blocked or full.

```js
export function useTrackEvent(slug) {
  const track = useCallback(
    (kind, productId = '') => {
      if (!slug) return;
      const now = Date.now();
      const key = eventKey(slug, kind, kind === 'visit' ? '' : productId);
      const seen = readSeen();
      if (!shouldSend(seen, key, kind, now)) return;
      // Write the memory FIRST so a second quick call (double tap) is already skipped, then send.
      writeSeen(markSent(seen, key, now));
      sendEvent(slug, kind, productId);
    },
    [slug],
  );
  return { track };
}
```

useTrackEvent(slug) -> { track(kind, productId) }. useCallback keeps track the same function between renders, so an effect that uses it runs once and not on every redraw.

```js
export default useTrackEvent;
```

Plain words: this block is explained by the comments written inside it (see the code above).

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Symptom: every refresh counts a visit. Cause: storage blocked or STORAGE_KEY cleared. Where: Application tab -> Local Storage -> rahisisha:events. Fix: expected in private mode.
  Symptom: taps never counted. Cause: the component forgot to pass slug. Where: the button's onClick. Fix: pass slug.

## If you only read this part

- **Why This File Exists:**   One job: remember, on this phone, what was already counted, and call the rules in trackEvent.js. Three components need exactly this, so it lives in one hook instead of three copies.
- **What It Solves:**   Real life: Wanjiru taps WhatsApp on a product. The button calls track('whatsapp_tap', productId). The hook checks her phone's memory, sends once, and writes the time down.
- **How To Use:**   1. import { useTrackEvent } from '../../hooks/useTrackEvent';   2. const { track } = useTrackEvent(slug);   3. call track('visit') in an effect, or track('call_tap', productId) in an onClick.
