/**
 * FILE: apps/api/src/controllers/costs.controller.js   (Week 31 Day 2, "Add costs" quick list)
 *
 * RELATED FILES:
 *  - apps/api/docs/src/controllers/costs.controller.md : the guide for this file.
 *  - apps/api/src/routes/costs.routes.js : mounts getMissingCosts (GET /) and postCosts (POST /).
 *  - apps/api/src/services/costsParams.js : parseCostsQuery, parseSaveCostsBody (the checks).
 *  - apps/api/src/services/costs.service.js : readMissingCosts, saveCosts (the work).
 *  - apps/api/tests/costs.happy-path.test.js : proves both endpoints through the real route.
 *
 * WHY THIS FILE EXISTS: the small HTTP shell of the Add costs page: read the request, check it, ask the service, send { data, error }.
 * WHY IMPORTANT: it is the line between the outside world and the database; it refuses bad lists with a normal 400.
 * DANGER: never read a shop id from the request (req.db is already scoped by withTenant). Never pass req.body straight to the service.
 * WHAT IT SOLVES: POST /v1/costs { items:[{name:'Floral dress',costCents:120000}], backfill:true } -> { data:{ results:[...] }, error:null }.
 *
 * SYSTEM DESIGN: layer = controller. Flow: owner phone -> /costs page -> [this controller] -> params -> service -> Postgres (RLS).
 *      In: req.query or req.body. Out: JSON { data, error } (400 validation). Never: SQL or business rules.
 * SYSTEM DESIGN PRINCIPLE: thin controller, validate at the edge, one error shape for the whole API.
 * RULES: bad body -> 400 'validation' with details; everything else is the service's answer.
 * HOW TO USE: router.get('/', asyncHandler(getMissingCosts)); router.post('/', asyncHandler(postCosts));
 * REUSE IN FUTURE PROJECTS: any bulk-update endpoint (salon prices, school fees): parse, 400 with details, call the service, wrap.
 * WHEN SOMETHING GOES WRONG: 400 -> read error.details (names the row). 401 -> not signed in. 403/423 on POST -> shop suspended
 *      (blockWritesWhenSuspended). 500 -> the transaction rolled back; read the server log.
 */

import { parseCostsQuery, parseSaveCostsBody } from '../services/costsParams.js';
import { readMissingCosts, saveCosts } from '../services/costs.service.js';

// getMissingCosts: the list of products sold without a cost, one page.
export async function getMissingCosts(req, res) {
  const { page } = parseCostsQuery(req.query);
  const data = await readMissingCosts(req.db, { page });
  res.json({ data, error: null });
}

// postCosts: save the typed costs (and, when asked, fill the past sales).
export async function postCosts(req, res) {
  const parsed = parseSaveCostsBody(req.body);
  if (!parsed.ok) {
    return res.status(400).json({
      data: null,
      error: { code: 'validation', message: 'Request validation failed', details: parsed.details },
    });
  }
  const data = await saveCosts(req.db, parsed.items, parsed.backfill);
  res.json({ data, error: null });
}
