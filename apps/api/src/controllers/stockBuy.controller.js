/**
 * FILE: apps/api/src/controllers/stockBuy.controller.js   (Week 31 Day 2, Stock report tab C "What to buy")
 *
 * RELATED FILES:
 *  - apps/api/docs/src/controllers/stockBuy.controller.md : the guide for this file.
 *  - apps/api/src/routes/reports.routes.js : mounts it at GET /stock/buy.
 *  - apps/api/src/services/stockBuyParams.js, stockBuy.service.js : the checks and the work.
 *  - apps/api/tests/stockBuy.happy-path.test.js : proves it end to end.
 *
 * WHY THIS FILE EXISTS: the small HTTP shell of tab C: read the address, ask the service, send { data, error }.
 * WHY IMPORTANT / DANGER: the line between the outside world and the database. Never pass req.query straight to the service; req.db must be
 *      the tenant connection (withTenant sets it).
 * WHAT IT SOLVES: GET /v1/reports/stock/buy?filter=out returns { data: { totals, items, shown, capped }, error: null }.
 * SYSTEM DESIGN: layer = controller. Flow: owner phone -> web page -> [controller] -> params -> service -> Postgres (RLS). Never SQL or rules.
 * SYSTEM DESIGN PRINCIPLE: thin controller; validate at the edge.
 * RULES: bad words never error (defaults), so there is no 400.
 * HOW TO USE: router.get('/stock/buy', asyncHandler(getStockBuy));
 * REUSE IN FUTURE PROJECTS: any read-only report endpoint: parse, call the service, wrap.
 * WHEN SOMETHING GOES WRONG: empty data for a busy shop -> the mount lost withTenant. 401 -> not signed in.
 */

import { parseStockBuyQuery } from '../services/stockBuyParams.js';
import { readStockBuy } from '../services/stockBuy.service.js';

// getStockBuy: read the address words, ask the service, send the answer.
export async function getStockBuy(req, res) {
  const data = await readStockBuy(req.db, parseStockBuyQuery(req.query));
  res.json({ data, error: null });
}
