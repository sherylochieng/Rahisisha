/**
 * FILE: apps/api/src/routes/reports.routes.js   (Week 31 Day 2, Reports: Stock report)
 *
 * RELATED FILES:
 *  - apps/api/docs/src/routes/reports.routes.md : the guide for this file.
 *  - apps/api/src/controllers/stockValue.controller.js : getStockValue (tab A).
 *  - apps/api/src/controllers/stockMoved.controller.js : getStockMoved (tab B, added Week 31 Day 2).
 *  - apps/api/src/controllers/stockBuy.controller.js : getStockBuy (tab C, added Week 31 Day 2).
 *  - apps/api/src/app.js : mounts this router at /v1/reports behind requireAuth and withTenant.
 *  - apps/api/src/routes/today.routes.js : the sibling this one is modelled on.
 *
 * WHY THIS FILE EXISTS: one home for every report URL. Tabs B (what moved) and C (what to buy) will add their lines here.
 * WHY IMPORTANT: the safety lives in the mount line; this file stays a plain list.
 * DANGER: mounted without requireAuth and withTenant, anyone could read a shop's stock and costs. The isolation test (401) protects it.
 * WHAT IT SOLVES: GET /v1/reports/stock/value.
 * SYSTEM DESIGN: layer = route. app.js (requireAuth, withTenant) -> [reports.routes] -> controller. Principle: separation of concerns, defence in depth.
 * RULES: read only; asyncHandler so a thrown error becomes a normal error reply.
 * HOW TO USE: app.use('/v1/reports', requireAuth, withTenant, reportsRouter);
 * REUSE IN FUTURE PROJECTS: any app with several reports: one router, one line per report.
 * WHEN SOMETHING GOES WRONG: 404 -> the mount line is missing in app.js; 401 -> no cookie.
 */

import { Router } from 'express';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { getStockValue } from '../controllers/stockValue.controller.js';
import { getStockMoved } from '../controllers/stockMoved.controller.js'; // (Week 31 Day 2) tab B
import { getStockBuy } from '../controllers/stockBuy.controller.js'; // (Week 31 Day 2) tab C

const router = Router();

// GET /v1/reports/stock/value : tab A, money in stock.
router.get('/stock/value', asyncHandler(getStockValue));

// GET /v1/reports/stock/moved : tab B, what moved (added, sold, lost, counted) in a period.
router.get('/stock/moved', asyncHandler(getStockMoved));

// GET /v1/reports/stock/buy : tab C, what to buy (sold out or running low sizes that sell, with a suggested quantity).
router.get('/stock/buy', asyncHandler(getStockBuy));

export default router;
