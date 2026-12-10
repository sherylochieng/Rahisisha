# shopEvents.controller.js

**FILE: apps/api/src/controllers/shopEvents.controller.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [src/controllers/shopEvents.controller.js](../../../src/controllers/shopEvents.controller.js) : the code itself.
- [apps/api/docs/src/controllers/shopEvents.controller.md](shopEvents.controller.md) : its own guide
- [apps/api/src/services/shopEventParams.js](../../../src/services/shopEventParams.js) : checks the body
- [apps/api/src/services/shopEvents.service.js](../../../src/services/shopEvents.service.js) : saves the row
- [apps/api/src/routes/checkout.routes.js](../../../src/routes/checkout.routes.js) : mounts POST /events (with a rate limit)
- [apps/api/tests/interest.happy-path.test.js](../../../tests/interest.happy-path.test.js) : tests it
- [apps/web/src/lib/trackEvent.js](../../../../web/src/lib/trackEvent.js) : the shop pages that call it

## WHY THIS FILE EXISTS

The one public door that records a visit, a WhatsApp tap, a Call tap or a product opened.

## WHY IMPORTANT

It feeds the Interest and visits report.

## DANGER

The door has no login. It must stay tiny: validate, save, answer 204. It must never return data, and a failure here must never stop the shopper from using the shop.

## WHAT IT SOLVES

Real life: Wanjiru opens the shop; her phone sends { kind: "visit" } and the shop owner later sees 1 visit.

## SYSTEM DESIGN PRINCIPLE

Least privilege (answers nothing), defence in depth (a rate limit, strict params, row level security).

## SYSTEM DESIGN

Layer: controller. Flow: shopper -> /v1/storefront/:slug/events -> resolveShopBySlug + withTenant -> rate limit -> [postShopEvent] -> params -> service -> Postgres.
  In: req.body, req.db, req.tenantId. Out: 204 or 400. Must never: return rows, expose other shops, or require a login.

## RULES

204 on success. 400 with a plain message on a bad body. A save failure is passed on as a normal error.

## WHY IT IS USED

Called by the shop pages through trackEvent.js.

## PRACTICAL EXAMPLE

POST /v1/storefront/zawadi/events  { "kind": "whatsapp_tap", "productId": "..." }  ->  204

## DECISIONS

204 No Content instead of an echo: nothing to leak and nothing to parse.

## WHERE USED

See RELATED FILES.

## TRADEOFFS

Gain: cheap and safe. Cost: counts are rough (no visitor identity).

## HOW TO USE

router.post("/events", limiter, asyncHandler(postShopEvent));

## REUSE IN FUTURE PROJECTS

1. A salon booking app: count taps on Book and Call and the bookings made. 2. A farm produce marketplace: count taps on Contact farmer and orders. Copy the file, rename the event words.

## WHEN SOMETHING GOES WRONG

Symptom: 429. Cause: the rate limit (too many events from one address). Fix: normal shoppers never hit it; check for a loop in the page.

## EXPLAINED PIECE BY PIECE

Parse the body, refuse a bad one, save, answer 204.

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import { parseEventBody } from '../services/shopEventParams.js';
import { recordShopEvent } from '../services/shopEvents.service.js';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
export async function postShopEvent(req, res) {
  // Step 1: check the body. A bad body is a kind 400, never a 500.
  const parsed = parseEventBody(req.body);
  if (!parsed.ok) {
    return res.status(400).json({ data: null, error: { code: 'validation', message: parsed.message } });
  }
  // Step 2: save one row for THIS shop (req.db is locked to it).
  await recordShopEvent(req.db, req.tenantId, parsed.value);
  // Step 3: answer with nothing. The shopper page does not wait for or read this.
  return res.status(204).end();
}
```

postShopEvent: POST /v1/storefront/:slug/events. PUBLIC (no login); the shop comes from the address word.

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Symptom: 429. Cause: the rate limit (too many events from one address). Fix: normal shoppers never hit it; check for a loop in the page.

## If you only read this part

- **Why This File Exists:**   The one public door that records a visit, a WhatsApp tap, a Call tap or a product opened.
- **What It Solves:**   Real life: Wanjiru opens the shop; her phone sends { kind: "visit" } and the shop owner later sees 1 visit.
- **How To Use:**   router.post("/events", limiter, asyncHandler(postShopEvent));
