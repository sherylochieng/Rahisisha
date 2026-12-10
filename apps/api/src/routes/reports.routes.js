/**
 * FILE: apps/api/src/routes/reports.routes.js   (Week 31 Day 2, Reports: Stock report)
 *
 * RELATED FILES:
 *  - apps/api/docs/src/routes/reports.routes.md : the guide for this file.
 *  - apps/api/src/controllers/stockValue.controller.js : getStockValue (tab A).
 *  - apps/api/src/controllers/stockMoved.controller.js : getStockMoved (tab B, added Week 31 Day 2).
 *  - apps/api/src/controllers/stockBuy.controller.js : getStockBuy (tab C, added Week 31 Day 2).
 *  - apps/api/src/controllers/reportsMoney.controller.js : (Week 31 Day 4) getPaymentsReport, getUnpaidReport, getSalesCategories.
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
 *
 * ALSO (Week 31 Day 4, Reports and Payments search):
 *      Three new reads: GET /payments, /unpaid and /sales-categories, handled by apps/api/src/controllers/reportsMoney.controller.js. Tested by apps/api/tests/reportsMoney.happy-path.test.js. The web side is apps/web/src/lib/reportsView.js.
 *
 * SYSTEM DESIGN PRINCIPLE:
 *      Separation of concerns (the router is a list; each report has its own controller) and single source of truth.
 *
 * WHY IT IS USED:
 *      app.js mounts it at /v1/reports so the web app has one address space for reports.
 *
 * PRACTICAL EXAMPLE:
 *      GET /v1/reports/payments?period=last_month returns November's money received by day and by way of paying.
 *
 * DECISIONS:
 *      One router and one line per report instead of a router per report: reports are all read-only and share the same safety mount.
 *
 * WHERE USED:
 *      Mounted in apps/api/src/app.js.
 *
 * TRADEOFFS:
 *      Gain: easy to find. Cost: grows by a line per report; split by area if it passes about twenty.
 *
 * EXPLAINED PIECE BY PIECE:
 *      Each router.get line names one URL and the controller that answers it.
 *
 * UPDATE (Week 31 Day 4, Interest and visits):
 *      New route GET /v1/reports/interest (reportsInterest.controller.js): visits, taps and product asks for a period. Nothing was removed.
 */

import { Router } from 'express';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { getInterestReport } from '../controllers/reportsInterest.controller.js'; // (Week 31 Day 4) Interest and visits
import { getStockValue } from '../controllers/stockValue.controller.js';
import { getStockMoved } from '../controllers/stockMoved.controller.js'; // (Week 31 Day 2) tab B
import { getStockBuy } from '../controllers/stockBuy.controller.js'; // (Week 31 Day 2) tab C
import { getPaymentsReport, getUnpaidReport, getSalesCategories } from '../controllers/reportsMoney.controller.js'; // (Week 31 Day 4) money reports

const router = Router();

// GET /v1/reports/stock/value : tab A, money in stock.
router.get('/stock/value', asyncHandler(getStockValue));

// GET /v1/reports/stock/moved : tab B, what moved (added, sold, lost, counted) in a period.
router.get('/stock/moved', asyncHandler(getStockMoved));

// GET /v1/reports/stock/buy : tab C, what to buy (sold out or running low sizes that sell, with a suggested quantity).
router.get('/stock/buy', asyncHandler(getStockBuy));

// (Week 31 Day 4) Money reports. Payments and Unpaid orders also answer ?format=csv with a file.
router.get('/payments', asyncHandler(getPaymentsReport));
router.get('/unpaid', asyncHandler(getUnpaidReport));
router.get('/sales-categories', asyncHandler(getSalesCategories));
// (Week 31 Day 4) Interest and visits: visits, WhatsApp and Call taps, products asked about, orders.
router.get('/interest', asyncHandler(getInterestReport));

export default router;
