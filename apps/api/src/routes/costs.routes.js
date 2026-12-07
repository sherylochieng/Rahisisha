/**
 * FILE: apps/api/src/routes/costs.routes.js   (Week 31 Day 2, "Add costs" quick list)
 *
 * RELATED FILES:
 *  - apps/api/docs/src/routes/costs.routes.md : the guide for this file.
 *  - apps/api/src/controllers/costs.controller.js : getMissingCosts, postCosts.
 *  - apps/api/src/app.js : mounts this router at /v1/costs behind requireAuth, withTenant and blockWritesWhenSuspended.
 *  - apps/api/src/routes/today.routes.js : the sibling router this one is modelled on.
 *
 * WHY THIS FILE EXISTS: it lists the two URLs of this feature. app.js adds the login check and the shop connection around it.
 * WHY IMPORTANT: so the file stays a plain list; the safety lives in the mount line.
 * DANGER: mounted WITHOUT requireAuth and withTenant, anyone could read or change a shop's costs. The isolation test (401 without a
 *      cookie) protects the mount line.
 * WHAT IT SOLVES: GET /v1/costs (the list) and POST /v1/costs (save).
 * SYSTEM DESIGN: layer = route. Flow: app.js (requireAuth, withTenant, blockWritesWhenSuspended) -> [costs.routes] -> controller. No logic here.
 * SYSTEM DESIGN PRINCIPLE: separation of concerns; defence in depth (login check, shop connection, database rule).
 * RULES: GET reads, POST writes; asyncHandler so a thrown error becomes a normal error reply.
 * HOW TO USE: app.use('/v1/costs', requireAuth, withTenant, blockWritesWhenSuspended, costsRouter);
 * REUSE IN FUTURE PROJECTS: any "list the gaps, then fill them" feature: one GET, one POST.
 * WHEN SOMETHING GOES WRONG: 404 -> the mount line is missing in app.js; 401 -> no cookie.
 */

import { Router } from 'express';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { getMissingCosts, postCosts } from '../controllers/costs.controller.js';

const router = Router();

// GET /v1/costs?page=2 : products sold without a cost price.
router.get('/', asyncHandler(getMissingCosts));

// POST /v1/costs : save typed costs, optionally fill past sales.
router.post('/', asyncHandler(postCosts));

export default router;
