// =============================================================================
// FILE: apps/api/src/controllers/profit.controller.js   (Week 30 Day 7, Batch C3: profit and best earners)
// =============================================================================
//
// RELATED FILES
//   - apps/api/docs/src/controllers/profit.controller.md ... this file's guide
//   - apps/api/src/services/profit.service.js .............. readProfit, the maths and the query
//   - apps/api/src/services/salesPeriods.js ................ parsePeriod (today, 7d, 30d, month)
//   - apps/api/src/routes/sales.routes.js .................. GET /v1/sales/profit
//   - apps/api/tests/profit.happy-path.test.js ............. tested through the real route
//
// UPDATE (Week 31 Day 1, Sales page): the period word 'all' (All time) is valid now; the 400 message says so. Nothing else changed.
//
// WHY THIS FILE EXISTS
//   It is the doorman of GET /v1/sales/profit: it checks the two things the owner can ask for (period and how many
//   products), refuses bad ones with a normal 400, and sends the service's answer in the usual { data, error } shape.
//
// WHY IMPORTANT   It keeps junk out of the service and keeps the error format the same as every other route.
//
// DANGER
//   - Never read a shop id from the request. req.db is already scoped to the signed-in shop by withTenant.
//   - Never put the limit straight into SQL text. It is checked as a whole number from 1 to 50, then used as a plain number.
//
// WHAT IT SOLVES   Real life: the Overview card asks for ?period=month&limit=5; a typo like ?period=week gets a clear 400.
//
// SYSTEM DESIGN
//   Layer: controller. app.js (requireAuth, withTenant) -> sales.routes -> [profit.controller] -> profit.service -> Postgres.
//   In: req.query.period (default 7d, same as the Sales page) and req.query.limit (default 5). Out: { data, error: null }.
//   Must never: run SQL itself or touch tenant ids.
//
// SYSTEM DESIGN PRINCIPLE   Separation of concerns (checking here, maths in the service). Validate at the edge.
//
// RULES   1. period must be today, 7d, 30d or month. 2. limit must be a whole number 1 to 50. 3. Read only.
//
// HOW TO USE   router.get('/profit', asyncHandler(getProfit));   then GET /v1/sales/profit?period=month&limit=5
//
// REUSE IN FUTURE PROJECTS
//   1. Salon app: GET /v1/bookings/profit with the same two checks. 2. Farm marketplace: GET /v1/sales/profit per crop.
//   Copy this file and the service; change the names.
//
// WHEN SOMETHING GOES WRONG
//   - 400 "Use today, 7d, 30d, month or all": the period in the address is misspelled.
//   - 400 on limit: it was 0, above 50, or not a whole number.
//   - 401: not signed in. 500: see the server log (often migration 043 not run).
// =============================================================================

import { parsePeriod } from '../services/salesPeriods.js';
import { readProfit } from '../services/profit.service.js';

// The most products one request may ask for (keeps the answer small and fast).
const MAX_LIMIT = 50;
const DEFAULT_LIMIT = 5;

// parseLimit(value): undefined or '' means the default; otherwise a whole number 1 to 50, or null for "not allowed".
function parseLimit(value) {
  if (value === undefined || value === '') return DEFAULT_LIMIT;
  if (typeof value !== 'string' || !/^\d{1,3}$/.test(value)) return null;
  const n = Number(value);
  return n >= 1 && n <= MAX_LIMIT ? n : null;
}

// getProfit: GET /v1/sales/profit?period=month&limit=5
export async function getProfit(req, res) {
  const period = parsePeriod(req.query.period);
  if (period === null) {
    return res.status(400).json({
      data: null,
      error: { code: 'validation', message: 'Request validation failed', details: { period: 'Use today, 7d, 30d, month or all' } },
    });
  }

  const limit = parseLimit(req.query.limit);
  if (limit === null) {
    return res.status(400).json({
      data: null,
      error: { code: 'validation', message: 'Request validation failed', details: { limit: `Use a whole number from 1 to ${MAX_LIMIT}` } },
    });
  }

  const profit = await readProfit(req.db, period, limit);
  res.json({ data: profit, error: null });
}
