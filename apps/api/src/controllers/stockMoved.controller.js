/**
 * FILE: apps/api/src/controllers/stockMoved.controller.js   (Week 31 Day 2, Stock report tab B "What moved")
 *
 * RELATED FILES:
 *  - apps/api/docs/src/controllers/stockMoved.controller.md : the guide for this file.
 *  - apps/api/src/routes/reports.routes.js : mounts it as GET /v1/reports/stock/moved.
 *  - apps/api/src/services/stockMovedParams.js : parseStockMovedQuery.
 *  - apps/api/src/services/stockMoved.service.js : readStockMoved.
 *  - apps/api/tests/stockMoved.happy-path.test.js : proves it through the real route.
 *
 * WHY THIS FILE EXISTS: the small HTTP shell of tab B: read the address, ask the service, send { data, error }.
 * WHY IMPORTANT / DANGER: the line between the outside world and the database. Never pass req.query straight to the service;
 *      req.db must be the tenant connection (the route is mounted behind withTenant).
 * WHAT IT SOLVES: GET /v1/reports/stock/moved?period=30d -> { data: { period, totals, reasons, items, list, categories }, error: null }.
 * SYSTEM DESIGN: layer = controller. Flow: owner phone -> web page -> [controller] -> params -> service -> Postgres (RLS). Never SQL or rules.
 * SYSTEM DESIGN PRINCIPLE: thin controller, validate at the edge, one answer shape.
 * RULES: bad words never error (they fall back to defaults), so this route has no 400.
 * HOW TO USE: router.get('/stock/moved', asyncHandler(getStockMoved));
 * REUSE IN FUTURE PROJECTS: any read-only report endpoint: parse, call the service, wrap.
 * WHEN SOMETHING GOES WRONG: empty data for a busy shop -> the mount lost withTenant; 401 -> not signed in.
 */

import { parseStockMovedQuery } from '../services/stockMovedParams.js';
import { readStockMoved } from '../services/stockMoved.service.js';

// getStockMoved: the "What moved" tab.
export async function getStockMoved(req, res) {
  const data = await readStockMoved(req.db, parseStockMovedQuery(req.query));
  res.json({ data, error: null });
}
