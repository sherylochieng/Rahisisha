/**
 * FILE: apps/api/src/controllers/setup.controller.js   (Week 31 Day 2, setup checklist: the three answers)
 *
 * RELATED FILES:
 *  - apps/api/docs/src/controllers/setup.controller.md : the guide for this file.
 *  - apps/api/src/routes/setup.routes.js : mounts the three handlers.
 *  - apps/api/src/services/setupParams.js, setup.service.js : the checks and the work.
 *  - apps/api/tests/setup.happy-path.test.js, isolation/setup.cross-tenant.test.js : prove it end to end.
 *
 * WHY THIS FILE EXISTS: the small HTTP shell of the setup checklist: read the request, ask the service, send { data, error }.
 * WHY IMPORTANT: the line between the outside world and the database.
 * DANGER: req.tenantId comes from the login, never from the body. Never pass req.body straight to the service: it goes through parsePaymentChoice. req.db must be the shop connection.
 * WHAT IT SOLVES: GET /v1/setup, PUT /v1/setup/payment and POST /v1/setup/shared.
 * SYSTEM DESIGN: layer = controller. phone -> web page -> [controller] -> params -> service -> Postgres (RLS). Never SQL or rules.
 * SYSTEM DESIGN PRINCIPLE: thin controller; validate at the edge; the tenant from the login (least privilege).
 * RULES: a bad payment choice is a 400 with a details object (which box and why). A good one answers the saved choice. Sharing twice is fine.
 * HOW TO USE: router.get('/', asyncHandler(getSetup)); router.put('/payment', asyncHandler(putPayment)); router.post('/shared', asyncHandler(postShared));
 * REUSE IN FUTURE PROJECTS: any "settings and progress" endpoint trio. Copy the three handlers and change the service calls.
 * WHEN SOMETHING GOES WRONG: 400 on save -> read error.details (it names the box). 500 -> migration 044 was not run.
 */

import { parsePaymentChoice } from '../services/setupParams.js';
import { readSetup, savePayment, markShared } from '../services/setup.service.js';

// GET /v1/setup: the four steps, how many are done, and what was chosen for payment.
export async function getSetup(req, res) {
  const data = await readSetup(req.db);
  res.json({ data, error: null });
}

// PUT /v1/setup/payment: save how customers pay. 400 with details when the choice is not valid.
export async function putPayment(req, res) {
  const parsed = parsePaymentChoice(req.body);
  if (!parsed.ok) {
    return res.status(400).json({ data: null, error: { code: 'validation', message: 'Request validation failed', details: parsed.details } });
  }
  const payment = await savePayment(req.db, req.tenantId, parsed.value);
  res.json({ data: { payment }, error: null });
}

// POST /v1/setup/shared: the owner shared the shop link. Safe to call again.
export async function postShared(req, res) {
  await markShared(req.db, req.tenantId);
  res.json({ data: { shared: true }, error: null });
}
