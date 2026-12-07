/**
 * FILE: apps/api/src/controllers/customers.controller.js   (Week 31 Day 2, Customers page)
 *
 * RELATED FILES:
 *  - apps/api/docs/src/controllers/customers.controller.md : the guide for this file.
 *  - apps/api/src/routes/customers.routes.js : mounts it at GET / and GET /:id.
 *  - apps/api/src/services/customersParams.js, customers.service.js : the checks and the work.
 *  - apps/api/tests/customers.happy-path.test.js : proves it end to end.
 *
 * WHY THIS FILE EXISTS: the small HTTP shell of the Customers page: read the address, ask the service, send { data, error }.
 * WHY IMPORTANT / DANGER: the line between the outside world and the database. Never pass req.query or req.params straight to the service;
 *      req.db must be the tenant connection. A bad or other-shop id is a 404, never a database error.
 * WHAT IT SOLVES: GET /v1/customers?filter=quiet returns { data: { totals, items, list }, error: null }; GET /v1/customers/:id returns one
 *      customer with their orders, or 404.
 * SYSTEM DESIGN: layer = controller. Flow: owner phone -> web page -> [controller] -> params -> service -> Postgres (RLS). Never SQL or rules.
 * SYSTEM DESIGN PRINCIPLE: thin controller; validate at the edge.
 * RULES: bad list words never error (defaults); a bad id is 404 with { data: null, error: { code: 'not_found', message } }.
 * HOW TO USE: router.get('/', asyncHandler(listCustomers)); router.get('/:id', asyncHandler(getCustomer));
 * REUSE IN FUTURE PROJECTS: any read-only list plus detail endpoint pair.
 * WHEN SOMETHING GOES WRONG: empty data for a busy shop -> the mount lost withTenant. 404 for a real customer -> they belong to another shop.
 */

import { parseCustomersQuery, isCustomerId } from '../services/customersParams.js';
import { readCustomers, readCustomer } from '../services/customers.service.js';

// listCustomers: the list with the four tile numbers.
export async function listCustomers(req, res) {
  const data = await readCustomers(req.db, parseCustomersQuery(req.query));
  res.json({ data, error: null });
}

// getCustomer: one customer with their latest orders, or 404.
export async function getCustomer(req, res) {
  const notFound = () => res.status(404).json({ data: null, error: { code: 'not_found', message: 'That customer was not found' } });
  if (!isCustomerId(req.params.id)) return notFound();
  const data = await readCustomer(req.db, req.params.id);
  if (!data) return notFound();
  return res.json({ data, error: null });
}
