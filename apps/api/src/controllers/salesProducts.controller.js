/**
 * FILE: apps/api/src/controllers/salesProducts.controller.js   (Week 31 Day 1, Sales page: the products table)
 *
 * RELATED FILES:
 *  - apps/api/docs/src/controllers/salesProducts.controller.md : the guide for this file.
 *  - apps/api/src/routes/sales.routes.js : mounts it as GET /v1/sales/products.
 *  - apps/api/src/services/salesProductsParams.js : parseSalesProductsQuery (safe options, or an error for a bad period).
 *  - apps/api/src/services/salesProducts.service.js : readSalesProducts (the rows).
 *  - apps/api/src/controllers/sales.controller.js : the older controller beside it (same 400 shape for a bad period).
 *  - apps/api/tests/salesProducts.happy-path.test.js : proves the request end to end.
 *
 * WHY THIS FILE EXISTS: one small HTTP shell for the products table: read the address, ask the service, send the answer.
 * WHY IMPORTANT: it is the line between the outside world and the database. It must refuse a bad period and never build SQL.
 * DANGER: never pass req.query straight to the service. req.db must be the tenant connection (the route is mounted behind withTenant).
 * WHAT IT SOLVES: GET /v1/sales/products?period=30d&sort=profit -> { data: { period, items, list, categories }, error: null }.
 *
 * SYSTEM DESIGN: layer = controller. Flow: Owner phone -> web page -> [this controller] -> params -> service -> Postgres (RLS).
 *      In: req.query. Out: JSON { data, error } (400 for a bad period). Never: SQL, business rules, or reading the cookie itself.
 * SYSTEM DESIGN PRINCIPLE: thin controller over a pure parser and a service; consistent error shape with the other sales routes.
 * RULES: bad period -> 400 with the same message as /v1/sales; everything else falls back to defaults.
 * HOW TO USE: router.get('/products', asyncHandler(getSalesProducts)) inside sales.routes.js.
 * REUSE IN FUTURE PROJECTS: any report endpoint: parse, 400 on a bad required word, call the service, wrap in { data, error }.
 * WHEN SOMETHING GOES WRONG: 400 on a good address -> the period word is not in PERIODS; empty data for a busy shop -> the mount lost withTenant.
 */

import { parseSalesProductsQuery } from '../services/salesProductsParams.js';
import { readSalesProducts } from '../services/salesProducts.service.js';

// getSalesProducts: parse, refuse a bad period, read, answer.
export async function getSalesProducts(req, res) {
  const options = parseSalesProductsQuery(req.query);
  if (options.error) {
    return res.status(400).json({
      data: null,
      error: { code: 'validation', message: 'Request validation failed', details: { period: 'Use today, 7d, 30d, month or all' } },
    });
  }
  const data = await readSalesProducts(req.db, options);
  res.json({ data, error: null });
}
