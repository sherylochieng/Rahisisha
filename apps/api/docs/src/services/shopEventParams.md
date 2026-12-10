# shopEventParams.js

**FILE: apps/api/src/services/shopEventParams.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [src/services/shopEventParams.js](../../../src/services/shopEventParams.js) : the code itself.
- [apps/api/docs/src/services/shopEventParams.md](shopEventParams.md) : its own guide
- [apps/api/src/services/shopEvents.service.js](../../../src/services/shopEvents.service.js) : saves what this file accepts
- [apps/api/src/controllers/shopEvents.controller.js](../../../src/controllers/shopEvents.controller.js) : calls it and answers 400 or 204
- [apps/api/tests/shopEventParams.test.js](../../../tests/shopEventParams.test.js) : tests every rule
- [apps/web/src/lib/trackEvent.js](../../../../web/src/lib/trackEvent.js) : the web twin: the same four kind words
- sql/migrations/046_shop_events.sql  the database CHECK that backs the kinds up

## WHY THIS FILE EXISTS

The public tracking door accepts a tiny message: what happened and, optionally, which product. This file decides whether the message is acceptable.

## WHY IMPORTANT

The door has no login, so anyone on the internet can call it. Strict rules keep junk out of the table.

## DANGER

If a rule is loosened, bad kinds reach the database CHECK (a 500 instead of a kind 400), or a stranger could attach any text to an event.

## WHAT IT SOLVES

Real life: a shopper taps WhatsApp on the black heels. The page sends { kind: "whatsapp_tap", productId: "..." } and this file says ok.

## SYSTEM DESIGN PRINCIPLE

Functional core (pure and fast to test); defence in depth (this check, then the database CHECK); data minimisation (only a kind and a product id are accepted, nothing personal).

## SYSTEM DESIGN

Layer: service helper, pure (no database, no Express). Flow: shopper phone -> POST /events -> controller -> [shopEventParams] -> service -> Postgres.
  In: the raw body. Out: { ok: true, value } or { ok: false, message }. Must never: read the database, throw for bad input, trust the body shape.

## RULES

1. kind must be exactly visit, whatsapp_tap, call_tap or product_view. 2. productId is optional; when present it must be a UUID. 3. A visit never carries a product (it is dropped). 4. Extra fields are ignored.

## WHY IT IS USED

Called by the events controller for every tracking request.

## PRACTICAL EXAMPLE

parseEventBody({ kind: "call_tap", productId: "3f2c..." }) -> { ok: true, value: { kind: "call_tap", productId: "3f2c..." } }

## DECISIONS

Pure function instead of zod in the controller: the same rules are tested in milliseconds without a server.

## WHERE USED

See RELATED FILES.

## TRADEOFFS

Gain: tiny and easy to test. Cost: a new kind needs a change here, in the web twin and in the migration CHECK. That is deliberate.

## HOW TO USE

const r = parseEventBody(req.body); if (!r.ok) return res.status(400)...; await recordShopEvent(req.db, req.tenantId, r.value);

## REUSE IN FUTURE PROJECTS

1. A salon booking app: count taps on Book and Call and the bookings made. 2. A farm produce marketplace: count taps on Contact farmer and orders. Copy the file, rename the event words.

## WHEN SOMETHING GOES WRONG

Symptom: every tracking call answers 400. Cause: the web sends a kind this file does not know (the two lists drifted). Fix: make apps/web/src/lib/trackEvent.js and EVENT_KINDS equal.

## EXPLAINED PIECE BY PIECE

EVENT_KINDS lists the four words; isUuid checks the product id; parseEventBody applies the rules.

EVENT_KINDS: the only four things the shop window may report. A test keeps this list equal to the web twin and the database CHECK.

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
export const EVENT_KINDS = Object.freeze(['visit', 'whatsapp_tap', 'call_tap', 'product_view']);
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
```

A UUID looks like 3f2c1a9e-0b7d-4c1e-9a55-1d2e3f4a5b6c. Anything else is refused before it can reach the database.

```js
export function parseEventBody(body) {
  // A missing or non-object body (null, an array, a string) is never valid.
  if (!body || typeof body !== 'object' || Array.isArray(body)) return { ok: false, message: 'Send a JSON object with a kind.' };
  const { kind, productId } = body;
  // The kind must be exactly one of the four known words.
  if (typeof kind !== 'string' || !EVENT_KINDS.includes(kind)) return { ok: false, message: 'Unknown kind.' };
  // A visit is about the whole shop, so any product is ignored.
  if (kind === 'visit') return { ok: true, value: { kind, productId: null } };
  // No product is fine (a tap on the shop's Contact tab).
  if (productId === undefined || productId === null || productId === '') return { ok: true, value: { kind, productId: null } };
  // A product id must be a real UUID.
  if (typeof productId !== 'string' || !UUID.test(productId)) return { ok: false, message: 'productId must be a UUID.' };
  return { ok: true, value: { kind, productId: productId.toLowerCase() } };
}
```

parseEventBody(body) -> { ok: true, value: { kind, productId } } | { ok: false, message }. Real life: { kind: 'product_view', productId: '<uuid>' } is ok; { kind: 'hack' } is refused; { kind: 'visit', productId: '<uuid>' } is ok but the product is dropped.

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Symptom: every tracking call answers 400. Cause: the web sends a kind this file does not know (the two lists drifted). Fix: make apps/web/src/lib/trackEvent.js and EVENT_KINDS equal.

## If you only read this part

- **Why This File Exists:**   The public tracking door accepts a tiny message: what happened and, optionally, which product. This file decides whether the message is acceptable.
- **What It Solves:**   Real life: a shopper taps WhatsApp on the black heels. The page sends { kind: "whatsapp_tap", productId: "..." } and this file says ok.
- **How To Use:**   const r = parseEventBody(req.body); if (!r.ok) return res.status(400)...; await recordShopEvent(req.db, req.tenantId, r.value);
