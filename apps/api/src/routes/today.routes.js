/**
 * FILE: apps/api/src/routes/today.routes.js   (Week 31 Day 1, the "Needs you today" page, API part)
 *
 * RELATED FILES:
 *  - apps/api/docs/src/routes/today.routes.md : the guide for this file.
 *  - apps/api/src/controllers/today.controller.js : getToday.
 *  - apps/api/src/app.js : mounts this router at /v1/today behind requireAuth and withTenant.
 *  - apps/api/src/routes/sales.routes.js : the sibling router this one is modelled on.
 *
 * WHY THIS FILE EXISTS: it lists the one URL of this feature. WHY IMPORTANT: app.js adds the login check and the shop
 *      connection around it, so this file stays a plain list.
 * DANGER: if it is mounted WITHOUT requireAuth and withTenant, anyone could ask for a shop's orders. The mount line in
 *      app.js is part of the feature; the isolation test (401 without a cookie) protects it.
 * WHAT IT SOLVES: GET /v1/today.
 * SYSTEM DESIGN: layer = route. Flow: app.js (requireAuth, withTenant) -> [today.routes] -> getToday. No logic here.
 * SYSTEM DESIGN PRINCIPLE: separation of concerns; defence in depth (login check, shop connection, database rule).
 * RULES: GET only. No path or query parameters.
 * DECISIONS: asyncHandler so a thrown error becomes the standard error answer instead of a hung request.
 * WHERE USED: apps/api/src/app.js. TRADEOFFS: none.
 * HOW TO USE: app.use('/v1/today', requireAuth, withTenant, todayRouter);
 * REUSE IN FUTURE PROJECTS: copy for any single-read endpoint; checklist: route, controller, service, app.js line.
 * WHEN SOMETHING GOES WRONG: 404 -> the app.js mount line is missing; 401 -> not logged in.
 * EXPLAINED PIECE BY PIECE: create a router, add one GET, export it.
 */

import { Router } from 'express';

import { getToday } from '../controllers/today.controller.js';
import { asyncHandler } from '../middleware/asyncHandler.js';

const router = Router();

// GET /v1/today : the counts and rows behind "Needs you today".
router.get('/', asyncHandler(getToday));

export default router;
