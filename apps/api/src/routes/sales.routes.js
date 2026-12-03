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
// WHEN SOMETHING GOES WRONG: 404 = the router is not mounted in app.js.
// =============================================================================

import { Router } from 'express';

import { getSales } from '../controllers/sales.controller.js';
import { asyncHandler } from '../middleware/asyncHandler.js';

const router = Router();

// GET /v1/sales?period=7d : the Sales page.
router.get('/', asyncHandler(getSales));

export default router;
