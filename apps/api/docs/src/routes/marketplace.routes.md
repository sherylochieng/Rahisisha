# marketplace.routes.js: the three public marketplace addresses

**FILE:** `apps/api/src/routes/marketplace.routes.js`   **Added in:** Week 30 Day 3, marketplace data API (step 3)
**RELATED FILES:** [marketplace.routes.md](marketplace.routes.md) its own guide · [marketplace.controller.js](../../../src/controllers/marketplace.controller.js) handlers · [publicRateLimit.js](../../../src/middleware/publicRateLimit.js) the brake it is mounted behind · [app.js](../../../src/app.js) mounts this router · [marketplace.routes.test.js](../../../tests/marketplace.routes.test.js) tests it

## 1. WHY THIS FILE EXISTS
Declares the three addresses: GET /products, GET /categories, GET /shops, and which handler answers each.

## 2. WHY IMPORTANT
Routes are the map of the API. Mounted in app.js with only the rate limiter, this file is what makes the marketplace public.

## 3. DANGER
1. If a requireAuth were added here by mistake, strangers would get 401 and the marketplace would be empty for them.
2. If a write route (POST/PATCH/DELETE) were added, it would be public too. Never add one here.
3. If asyncHandler were removed, errors would hang requests.

## 4. WHAT IT SOLVES
Real life: the signboard at the market gate that points to three stalls.

## 5. SYSTEM DESIGN
Layer: route.
Buyer phone -> web page (later step) -> GET /v1/marketplace/products
  -> publicRateLimit (brake) -> [[ marketplace.routes ]] -> marketplace.controller (checks input, sets cache)
  -> marketplace.service (the SQL) -> marketplaceSession (opens the read-only window)
  -> Postgres policies "marketplace_read" (migration 038) -> only listed rows come back
In: HTTP GET. Out: handler responses. Must never: add login, writes, or a shop lock.
Scale: no state. Neighbours: app.js mounts it behind createPublicRateLimit.

## 6. SYSTEM DESIGN PRINCIPLE
Separation of concerns, least privilege (GET only), explicit public surface.

## 7. RULES
- GET only.
- Every handler wrapped in asyncHandler.
- No requireAuth/withTenant: the window is opened in the service instead.

## 8. WHY IT IS USED
Mounted in app.js at /v1/marketplace.

## 9. PRACTICAL EXAMPLE
GET /v1/marketplace/categories -> [{slug,name,count}].

## 10. DECISIONS
- Three small routes instead of one with a "type" parameter: simpler to cache and document.

## 11. WHERE USED
Used by app.js. Tested by marketplace.routes.test.js.

## 12. TRADEOFFS
Gain: tiny, obvious. Cost: none. Change when: adding a route such as /products/:id (public product page) in a later step.

## 13. HOW TO USE
Add router.get('/new-thing', asyncHandler(handler)); keep it GET only.

## 14. REUSE IN FUTURE PROJECTS
Example 1, school fees app: GET /public/schools. Example 2, farm market: GET /public/produce.
Rahisisha-specific: the /v1/marketplace prefix. General: public GET router mounted behind a rate limiter.
Checklist: copy file; mount in app.js with a limiter.

## 15. WHEN SOMETHING GOES WRONG
Symptom: 404 on /v1/marketplace/products. Cause: not mounted in app.js, or server not restarted.
Symptom: 401. Cause: auth middleware got applied before this mount; keep the mount before authed routes.

## 16. LINE BY LINE
See the comments above each route.

```js
import { Router } from 'express';
import {
  getMarketplaceProducts,
  getMarketplaceCategories,
  getMarketplaceShops,
} from '../controllers/marketplace.controller.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
```
In plain words: Router groups the three addresses; the handlers come from the controller; asyncHandler turns a thrown error into a proper error answer instead of a hung request.

```js
const router = Router();
```
In plain words: The router object the three routes below are attached to.

```js
router.get('/products', asyncHandler(getMarketplaceProducts));
```
In plain words: GET /v1/marketplace/products   one page of listed products (search, category, shop, town, sort, paging)

```js
router.get('/categories', asyncHandler(getMarketplaceCategories));
```
In plain words: GET /v1/marketplace/categories the categories that have listed products, with counts

```js
router.get('/shops', asyncHandler(getMarketplaceShops));
```
In plain words: GET /v1/marketplace/shops      shops that have listed products, newest first

```js
export default router;
```
In plain words: app.js mounts this with ONLY the rate limiter: no login, no shop lock (it reads every shop through the read-only marketplace window, see services/marketplaceSession.js).

## 17. IF YOU ONLY READ THIS PART
Three GET routes, no login, behind a rate limit.


## ADDED (Week 30 Day 3, marketplace shops filters): two routes

`GET /v1/marketplace/shops/search` and `GET /v1/marketplace/shops/towns` were added under the existing `/shops` route. Like the others they have no login and sit behind the 120-per-minute limiter set in app.js. `/shops` itself is unchanged.
