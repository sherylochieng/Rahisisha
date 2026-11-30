# marketplace.controller.js: HTTP handlers for the three marketplace endpoints

**FILE:** `apps/api/src/controllers/marketplace.controller.js`   **Added in:** Week 30 Day 3, marketplace data API (step 3)
**RELATED FILES:** [marketplace.controller.md](marketplace.controller.md) its own guide · [marketplace.routes.js](../../../src/routes/marketplace.routes.js) mounts these handlers · [marketplaceFilters.js](../../../src/services/marketplaceFilters.js) validation · [marketplace.service.js](../../../src/services/marketplace.service.js) data · [marketplace.routes.test.js](../../../tests/marketplace.routes.test.js) tests it

## 1. WHY THIS FILE EXISTS
Turns an HTTP request into a service call and the answer back into the standard Rahisisha shape ({data, error}). It validates, calls the service, and sets the cache header.

## 2. WHY IMPORTANT
It is the layer that decides status codes: 400 for bad input, 200 with cache for good. Keeping it thin keeps the rules in the filters and service.

## 3. DANGER
1. If validation were skipped, bad input becomes a 500 instead of a clear 400.
2. If the cache header were wrong (private or missing), every visitor hits the database; if set too long, a takedown would take minutes to show. 60 seconds is the balance.
3. If an error is not wrapped by asyncHandler (in the routes file), a failed query hangs the request.

## 4. WHAT IT SOLVES
Real life: the front-desk clerk reads your request, rejects nonsense politely, fetches the answer and hands it over with a "valid for one minute" stamp.

## 5. SYSTEM DESIGN
Layer: controller.
Buyer phone -> web page (later step) -> GET /v1/marketplace/products
  -> publicRateLimit (brake) -> marketplace.routes -> [[ marketplace.controller ]] (checks input, sets cache)
  -> marketplace.service (the SQL) -> marketplaceSession (opens the read-only window)
  -> Postgres policies "marketplace_read" (migration 038) -> only listed rows come back
In: req (query). Out: JSON {data, error}. Must never: contain SQL or private data.
Scale: no state; caching in front means a busy marketplace sends one request per minute to the database per distinct query. Two requests at once: independent.
Neighbours: routes file mounts it; filters validates; service answers.

## 6. SYSTEM DESIGN PRINCIPLE
Separation of concerns (HTTP here, rules in filters, SQL in service), consistent response envelope, cache-friendly public reads.

## 7. RULES
- Bad input: 400 {data:null, error:{code:'validation', message:'Invalid filters', details}}.
- Good: 200 {data, error:null} plus Cache-Control: public, max-age=60, stale-while-revalidate=300.
- Shops limit: 1 to 24, default 12.

## 8. WHY IT IS USED
Called by Express through marketplace.routes.js.

## 9. PRACTICAL EXAMPLE
GET /v1/marketplace/products?category=clothing&limit=12 -> 200 {data:{products:[...],nextCursor:null},error:null}. GET ...?limit=0 -> 400 with details.limit.

## 10. DECISIONS
- 60 seconds of caching: fresh enough for takedowns, light enough for load.
- Shops limit check inline (one tiny rule) instead of a new filters function.

## 11. WHERE USED
Used by: marketplace.routes.js. Tested by: marketplace.routes.test.js.

## 12. TRADEOFFS
Gain: thin and readable. Cost: the shops limit check is not shared. Change it when: more endpoints need the same check, then move it to marketplaceFilters.js.

## 13. HOW TO USE
Add a new endpoint: write the service function, add a handler here that validates, calls, caches and returns {data,error}, then add one line in the routes file.

## 14. REUSE IN FUTURE PROJECTS
Example 1, a school fees app: GET /schools returns a cached public list. Same handler shape.
Example 2, a farm market: GET /produce with filters. Same.
Rahisisha-specific: the envelope {data,error}. General: validate, call, cache, respond.
Checklist: copy file, routes, test. First test: "answers can be cached for a minute".

## 15. WHEN SOMETHING GOES WRONG
Symptom: 400 for a normal-looking request. Read error.details, it names the field.
Symptom: stale data after takedown. Cause: up to 60 s cache (+300 s stale-while-revalidate). Wait or change cache().
Symptom: 500. Look in the API log for the SQL error; usually migration 038 missing.

## 16. LINE BY LINE
See the comments above each piece.

```js
import { parseMarketplaceQuery, DEFAULT_LIMIT, MAX_LIMIT } from '../services/marketplaceFilters.js';
import {
  listMarketplaceProducts,
  listMarketplaceCategories,
  listMarketplaceShops,
} from '../services/marketplace.service.js';
```
In plain words: The checker for what a buyer asks for, and the paging limits. Real life: the guard's rule book at the market gate.

```js
function cache(res) {
  res.set('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');
}
```
In plain words: Everything here is public and the same for every visitor, so the browser or the host in front of us may keep the answer for a minute (and show a slightly old one for five more while it fetches a fresh one). Real life: the notice board in the market hall is repainted every minute, not for every passer-by.

```js
export async function getMarketplaceProducts(req, res) {
  const parsed = parseMarketplaceQuery(req.query);
  if (!parsed.ok) {
    return res.status(400).json({
      data: null,
      error: { code: 'validation', message: 'Invalid filters', details: parsed.details },
    });
  }
  const data = await listMarketplaceProducts(parsed.params);
  cache(res);
  res.json({ data, error: null });
}
```
In plain words: GET /v1/marketplace/products

```js
export async function getMarketplaceCategories(req, res) {
  const data = await listMarketplaceCategories();
  cache(res);
  res.json({ data, error: null });
}
```
In plain words: GET /v1/marketplace/categories

```js
export async function getMarketplaceShops(req, res) {
  const raw = req.query.limit;
  let limit = 12;
  if (raw !== undefined && raw !== '') {
    const n = typeof raw === 'string' && /^\d{1,3}$/.test(raw) ? Number(raw) : NaN;
    if (!(n >= 1 && n <= 24)) {
      return res.status(400).json({
        data: null,
        error: { code: 'validation', message: 'Invalid filters', details: { limit: 'Use a number from 1 to 24' } },
      });
    }
    limit = n;
  }
  const data = await listMarketplaceShops(limit);
  cache(res);
  res.json({ data, error: null });
}
```
In plain words: GET /v1/marketplace/shops?limit=12 A tiny check of its own: 1 to 24 shops, default 12.

## 17. IF YOU ONLY READ THIS PART
Validate, call, cache, respond. No SQL, no private data.


## ADDED (Week 30 Day 3, marketplace shops filters): two handlers

`getMarketplaceShopSearch` runs `parseShopsQuery`, answers 400 with the named fields when something is wrong, otherwise calls `searchMarketplaceShops` and sets the same 60-second cache header as the other handlers. `getMarketplaceShopTowns` takes no input and returns the town list. `getMarketplaceShops` is unchanged.

## UPDATED (Week 30 Day 3, filters that scale): getMarketplaceShopTowns reads filters

`getMarketplaceShopTowns` used to take no input. It now runs `parseShopsQuery(req.query)` (the same gate as the shops search), then passes only `likeQ`, `category` and `verified` to `listMarketplaceShopTowns`. `town`, `sort`, `limit` and `cursor` are accepted but ignored. A bad value, such as `sort=bogus`, returns `400` with `details`, exactly like the search. With no query it returns the same answer as before.

Real life: the Explore shops page asks `/shops/towns?q=dress` so the town chips match the shops list.
