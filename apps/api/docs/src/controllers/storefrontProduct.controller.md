# storefrontProduct.controller.js: GET /v1/storefront/:slug/products/:productId

**FILE:** `apps/api/src/controllers/storefrontProduct.controller.js`   **Added in:** Week 30 Day 3, Feature 3b
**Tests:** `apps/api/tests/storefrontProduct.routes.test.js` (13), `apps/api/tests/isolation/storefrontProduct.cross-tenant.test.js` (3)

## 1. WHY THIS FILE EXISTS
It answers the public product page: the one product a shopper tapped, with its shop's business card.

## 2. WHY IMPORTANT
A stranger calls this with no login. A wrong answer shows the wrong item, or someone else's.

## 3. DANGER
1. A garbage id must not reach the database as a type error (a 500). It is checked first and answered with a plain 404.
2. The answer must not reveal WHY a product is missing (draft? deleted? another shop's?). Every "no" is the same 404, so nobody can probe the shop.
3. It must use `req.db` (locked to the shop by `withTenant`), never the global pool.

## 4. WHAT IT SOLVES
`200 { data: { shop: { name, slug, town, description }, product }, error: null }`, or `404 { data: null, error: { code: 'not_found', message: 'Product not found' } }`.

## 5. SYSTEM DESIGN PRINCIPLE
A thin controller: check the id, ask the service, shape the envelope. The rules about WHAT may be shown live in the service. "Same answer for every kind of missing" avoids leaking information.

## 6. RULES
1. `req.db` only.
2. A bad id, a draft, a deleted product and another shop's product all give the SAME 404.
3. Never return the owner's phone number (`readPublicCard` never includes it).

## 7. PRACTICAL EXAMPLE
`GET /v1/storefront/brio-hardware/products/<id of Cement 50kg>` returns 200. `.../products/not-an-id` returns 404. `.../products/<a draft id>` returns 404.

## 8. DECISIONS
- The shop card (name, town, one line) rides along so the page needs one call to draw its header.
- The shop's name comes from `req.shop`, stamped by the slug guard, so there is no second lookup.

## 9. WHERE USED
`routes/storefront.routes.js`: `router.get('/products/:productId', asyncHandler(getStorefrontProduct))`.

## 10. TRADEOFFS
+ Tiny and uniform. - No caching headers yet (add them when traffic arrives).

## 11. HOW TO USE
Nothing to call: Express runs it for that address.

## PIECE BY PIECE
| Part | Real-life picture |
|---|---|
| `IdSchema` (uuid) | "Is this even a real ticket number?" Anything else is turned away at the door. |
| `readPublicProduct` | Asking the assistant. She brings the item or says "no". |
| `notFound(res)` | The one polite "no" used for every kind of missing. |
| `readPublicCard` | The shop's business card, never the phone number. |
