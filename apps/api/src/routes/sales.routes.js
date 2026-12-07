// =============================================================================
// FILE: apps/api/src/routes/sales.routes.js   (Week 30 Day 5, Sales page)
// =============================================================================
// RELATED FILES: apps/api/docs/src/routes/sales.routes.md (guide); apps/api/src/controllers/sales.controller.js (getSales);
//   apps/api/src/app.js (mounts this at /v1/sales behind requireAuth and withTenant);
//   apps/api/tests/sales.happy-path.test.js (tested).
// WHY THIS FILE EXISTS: it joins the address GET /v1/sales to its handler, in one small file, like the other routes.
// DANGER: mounting it without requireAuth and withTenant would let anyone read money numbers. app.js adds both.
// SYSTEM DESIGN: route layer. browser -> app.js (/v1/sales, requireAuth, withTenant) -> this router -> getSales.
// RULES: read only; asyncHandler so a thrown error becomes a normal error reply.
// REUSE IN FUTURE PROJECTS: copy for any new read-only report route.
// UPDATE (Week 30 Day 7, Batch C3): also serves GET /v1/sales/profit through profit.controller.js (tests: profit.happy-path.test.js).
// WHEN SOMETHING GOES WRONG: 404 = the router is not mounted in app.js.
// =============================================================================

import { Router } from 'express';

import { getSales } from '../controllers/sales.controller.js';
import { getSalesProducts } from '../controllers/salesProducts.controller.js';   // (Week 31 Day 1) the Sales products table
import { getProfit } from '../controllers/profit.controller.js';   // (Week 30 Day 7, Batch C3) profit and best earners
import { asyncHandler } from '../middleware/asyncHandler.js';

const router = Router();

// GET /v1/sales?period=7d : the Sales page.
router.get('/', asyncHandler(getSales));

// (Week 30 Day 7, Batch C3) GET /v1/sales/profit?period=month&limit=5 : profit and the best earners (owner only, same guards).
router.get('/profit', asyncHandler(getProfit));

// (Week 31 Day 1, Sales page) GET /v1/sales/products: the products table (search, sort, category, pages) for a period.
router.get('/products', asyncHandler(getSalesProducts));

export default router;
