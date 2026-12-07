/**
 * FILE: apps/api/src/controllers/stockValue.controller.js   (Week 31 Day 2, Stock report tab A "Money in stock")
 *
 * RELATED FILES:
 *  - apps/api/docs/src/controllers/stockValue.controller.md : the guide for this file.
 *  - apps/api/src/routes/reports.routes.js : mounts it as GET /v1/reports/stock/value.
 *  - apps/api/src/services/stockValueParams.js : parseStockValueQuery.
 *  - apps/api/src/services/stockValue.service.js : readStockValue.
 *  - apps/api/tests/stockValue.happy-path.test.js : proves it through the real route.
 *
 * WHY THIS FILE EXISTS: the small HTTP shell of tab A: read the address, ask the service, send { data, error }.
 * WHY IMPORTANT: the line between the outside world and the database.
 * DANGER: never pass req.query straight to the service; req.db must be the tenant connection (the route is mounted behind withTenant).
 * WHAT IT SOLVES: GET /v1/reports/stock/value?sort=units -> { data: { totals, items, list, categories }, error: null }.
 * SYSTEM DESIGN: layer = controller. Flow: owner phone -> web page -> [controller] -> params -> service -> Postgres (RLS). Never SQL or rules.
 * SYSTEM DESIGN PRINCIPLE: thin controller, validate at the edge, one answer shape for the whole API.
 * RULES: bad words never error (they fall back to defaults), so this route has no 400.
 * HOW TO USE: router.get('/stock/value', asyncHandler(getStockValue));
 * REUSE IN FUTURE PROJECTS: any read-only report endpoint: parse, call the service, wrap.
 * WHEN SOMETHING GOES WRONG: empty data for a busy shop -> the mount lost withTenant; 401 -> not signed in.
 */

import { parseStockValueQuery } from '../services/stockValueParams.js';
import { readStockValue } from '../services/stockValue.service.js';

// getStockValue: the "Money in stock" tab.
export async function getStockValue(req, res) {
  const data = await readStockValue(req.db, parseStockValueQuery(req.query));
  res.json({ data, error: null });
}
