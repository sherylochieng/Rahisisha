// =============================================================================
// FILE: apps/api/src/routes/marketplace.routes.js   (Week 30 Day 3, marketplace data API (step 3))
// =============================================================================
//
// RELATED FILES
//   apps/api/docs/src/routes/marketplace.routes.md  its own guide
//   apps/api/src/controllers/marketplace.controller.js  handlers
//   apps/api/src/middleware/publicRateLimit.js  the brake it is mounted behind
//   apps/api/src/app.js  mounts this router
//   apps/api/tests/marketplace.routes.test.js  tests it
//
// WHY THIS FILE EXISTS
//   Declares the three addresses: GET /products, GET /categories, GET /shops, and which handler answers each.
//
// WHY IMPORTANT
//   Routes are the map of the API. Mounted in app.js with only the rate limiter, this file is what makes the marketplace public.
//
// DANGER
//   1. If a requireAuth were added here by mistake, strangers would get 401 and the marketplace would be empty for them.
//   2. If a write route (POST/PATCH/DELETE) were added, it would be public too. Never add one here.
//   3. If asyncHandler were removed, errors would hang requests.
//
// WHAT IT SOLVES
//   Real life: the signboard at the market gate that points to three stalls.
//
// SYSTEM DESIGN
//   Layer: route.
//   Buyer phone -> web page (later step) -> GET /v1/marketplace/products
//     -> publicRateLimit (brake) -> [[ marketplace.routes ]] -> marketplace.controller (checks input, sets cache)
//     -> marketplace.service (the SQL) -> marketplaceSession (opens the read-only window)
//     -> Postgres policies "marketplace_read" (migration 038) -> only listed rows come back
//   In: HTTP GET. Out: handler responses. Must never: add login, writes, or a shop lock.
//   Scale: no state. Neighbours: app.js mounts it behind createPublicRateLimit.
//
// SYSTEM DESIGN PRINCIPLE
//   Separation of concerns, least privilege (GET only), explicit public surface.
//
// RULES
//   - GET only.
//   - Every handler wrapped in asyncHandler.
//   - No requireAuth/withTenant: the window is opened in the service instead.
//
// WHY IT IS USED
//   Mounted in app.js at /v1/marketplace.
//
// PRACTICAL EXAMPLE
//   GET /v1/marketplace/categories -> [{slug,name,count}].
//
// DECISIONS
//   - Three small routes instead of one with a "type" parameter: simpler to cache and document.
//
// WHERE USED
//   Used by app.js. Tested by marketplace.routes.test.js.
//
// TRADEOFFS
//   Gain: tiny, obvious. Cost: none. Change when: adding a route such as /products/:id (public product page) in a later step.
//
// HOW TO USE
//   Add router.get('/new-thing', asyncHandler(handler)); keep it GET only.
//
// REUSE IN FUTURE PROJECTS
//   Example 1, school fees app: GET /public/schools. Example 2, farm market: GET /public/produce.
//   Rahisisha-specific: the /v1/marketplace prefix. General: public GET router mounted behind a rate limiter.
//   Checklist: copy file; mount in app.js with a limiter.
//
// WHEN SOMETHING GOES WRONG
//   Symptom: 404 on /v1/marketplace/products. Cause: not mounted in app.js, or server not restarted.
//   Symptom: 401. Cause: auth middleware got applied before this mount; keep the mount before authed routes.
//
// =============================================================================
// EXPLAINED PIECE BY PIECE
//   Each router.get line connects an address to its handler; the final comment records how app.js mounts it.
// =============================================================================


// Router groups the three addresses; the handlers come from the controller; asyncHandler turns a thrown error into a proper error answer instead of a hung request.
import { Router } from 'express';
import {
  getMarketplaceProducts,
  getMarketplaceCategories,
  getMarketplaceShops,
  getMarketplaceShopSearch,
  getMarketplaceShopTowns,
} from '../controllers/marketplace.controller.js';
import { asyncHandler } from '../middleware/asyncHandler.js';

// The router object the three routes below are attached to.
const router = Router();

// GET /v1/marketplace/products   one page of listed products (search, category, shop, town, sort, paging)
router.get('/products', asyncHandler(getMarketplaceProducts));

// GET /v1/marketplace/categories the categories that have listed products, with counts
router.get('/categories', asyncHandler(getMarketplaceCategories));

// GET /v1/marketplace/shops      shops that have listed products, newest first
router.get('/shops', asyncHandler(getMarketplaceShops));

// GET /v1/marketplace/shops/search  (Week 30 Day 3) shops with search, category, town, verified, sort and paging
router.get('/shops/search', asyncHandler(getMarketplaceShopSearch));

// GET /v1/marketplace/shops/towns   (Week 30 Day 3) the towns that have listed shops, with counts
router.get('/shops/towns', asyncHandler(getMarketplaceShopTowns));

// app.js mounts this with ONLY the rate limiter: no login, no shop lock (it reads every shop through the
// read-only marketplace window, see services/marketplaceSession.js).
export default router;
