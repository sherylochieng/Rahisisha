# **buying.controller.js** (guide)


**FILE:** `apps/api/src/controllers/buying.controller.js`


## RELATED FILES
- [apps/api/src/controllers/buying.controller.js](../../../src/controllers/buying.controller.js) (the code this guide explains)
- [apps/api/docs/src/controllers/buying.controller.md](buying.controller.md): its own guide
- [apps/api/src/services/buying.service.js](../../../src/services/buying.service.js): does the database work
- [apps/api/src/services/buyingParams.js](../../../src/services/buyingParams.js): checks the body
- [apps/api/src/routes/buying.routes.js](../../../src/routes/buying.routes.js): GET and PUT /v1/buying (owner)
- [apps/api/src/routes/checkout.routes.js](../../../src/routes/checkout.routes.js): GET /v1/storefront/:slug/buying (public)
- [apps/api/tests/buying.happy-path.test.js](../../../tests/buying.happy-path.test.js): tests both

## WHY THIS FILE EXISTS
The thin doorway between the web address and the service: read the request, call the rules, answer in the { data, error } shape.

## WHY IMPORTANT
It is where a bad body becomes a kind 400 instead of a 500, and where the public answer is kept to the minimum.

## DANGER
getPublicBuying is reachable without logging in. It must call readPublicBuying only. Returning readBuying there would expose the shop's till number to anyone.

## WHAT IT SOLVES
Real life: Zawadi taps Save on "How customers buy"; a shopper opens a product page. Two doors, two controllers, one service.

## SYSTEM DESIGN
Architecture: layered. Layer: controller. Flow: web -> route -> [this controller] -> buyingParams + buying.service -> Postgres.
In: req (db locked to one shop, tenantId, body). Out: JSON { data, error }. Must never: build SQL, trust the body, return pay details publicly.
Dependants: the owner settings page and the product page. Scale: stateless, cost is one row read or write. Safety: bad input gets 400 with details.
Position: sits beside setup.controller.js.

## SYSTEM DESIGN PRINCIPLE
Separation of concerns (HTTP here, rules in buyingParams, SQL in the service), least privilege on the public answer.

## RULES
Every answer is { data, error }. A refused body is 400 code "validation" with details per field. No-store cache header on the owner read so the settings page never shows a stale choice.

## WHY IT IS USED
The routes point at these two functions. Without them there is no URL.

## PRACTICAL EXAMPLE
PUT /v1/buying { checkout:false, inquiry:true, call:true } -> 200 { data: { checkout:false, inquiry:true, call:true, pay:null, ... }, error:null }

## DECISIONS
One controller for both owner and public answers because they are two views of the same setting; they use different routes so the guards differ.

## WHERE USED
buying.routes.js and checkout.routes.js.

## TRADEOFFS
Gain: small and obvious. Cost: two guards must stay correct in the routes file; test 'public answer has no pay details' protects that.

## HOW TO USE
router.get('/', asyncHandler(getBuying)); router.put('/', asyncHandler(putBuying));  // owner
router.get('/buying', asyncHandler(getPublicBuying));                               // public

## REUSE IN FUTURE PROJECTS
1. Salon booking app: same two doors for "how clients book". 2. Farm marketplace: "how buyers order". Copy, rename, keep the public door tiny.
Specific: nothing Kenyan here. First test to run: the public-answer test.

## WHEN SOMETHING GOES WRONG
Symptom: 400 with details.inquiry "Add a WhatsApp number". Cause: no WhatsApp number saved. Fix: add it in Shop profile.
Symptom: the public route answers 404. Cause: the shop slug is wrong. Fix: check the slug.

## EXPLAINED PIECE BY PIECE
PIECE 1 getBuying (owner reads)  PIECE 2 putBuying (owner saves)  PIECE 3 getPublicBuying (shopper reads)

## LINE BY LINE
Each block of code is quoted, followed by the explanation written above it in the file.

```js
import { parseBuyingOptions } from '../services/buyingParams.js';
import { readBuying, saveBuying, readPublicBuying } from '../services/buying.service.js';
```
**In plain words:** (no comment above this piece; it continues the piece before it)

```js
const refuse = (res, details) =>
  res.status(400).json({ data: null, error: { code: 'validation', message: 'Request validation failed', details } });
```
**In plain words:** A refused body, one shape for both refusal kinds.

```js
export async function getBuying(req, res) {
  res.set('Cache-Control', 'no-store');
  res.json({ data: await readBuying(req.db), error: null });
}
```
**In plain words:** PIECE 1: the owner reads. Real life: opening the "How customers buy" page.

```js
export async function putBuying(req, res) {
  const parsed = parseBuyingOptions(req.body);
  if (!parsed.ok) return refuse(res, parsed.details);
  const saved = await saveBuying(req.db, req.tenantId, parsed.value);
  if (!saved.ok) return refuse(res, saved.details);
  res.json({ data: saved.data, error: null });
}
```
**In plain words:** PIECE 2: the owner saves. Real life: tapping Save.

```js
export async function getPublicBuying(req, res) {
  res.json({ data: await readPublicBuying(req.db), error: null });
}
```
**In plain words:** PIECE 3: a shopper reads (no login). Real life: the product page asks which buttons to draw.


## If you only read this part
- **What it is:** The thin doorway between the web address and the service: read the request, call the rules, answer in the { data, error } shape.
- **What breaks without it:** It is where a bad body becomes a kind 400 instead of a 500, and where the public answer is kept to the minimum.
- **Danger:** getPublicBuying is reachable without logging in. It must call readPublicBuying only. Returning readBuying there would expose the shop's till number to anyone.
- **Rules:** Every answer is { data, error }. A refused body is 400 code "validation" with details per field. No-store cache header on the owner read so the settings page never shows a stale choice.
- **If something goes wrong:** Symptom: 400 with details.inquiry "Add a WhatsApp number". Cause: no WhatsApp number saved. Fix: add it in Shop profile. Symptom: the public route answers 404. Cause: the shop slug is wrong. Fix: check the slug.

## Week 31 Day 3 additions (shopper side of How customers buy)

`putBuying` now asks `hasMpesaKeys(req.db)` and passes it to the parser. `getBuying` also returns `hasMpesaKeys` so the owner form knows the till is optional. Public answer (`getPublicBuying`) now also carries `whatsappNumber`, but only while Ask on WhatsApp is on and the number is saved.
