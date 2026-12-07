// =============================================================================
// FILE: apps/api/src/controllers/sales.controller.js   (Week 30 Day 5, Sales page)
// =============================================================================
//
// RELATED FILES
//   Guide:    apps/api/docs/src/controllers/sales.controller.md
//   Route:    apps/api/src/routes/sales.routes.js (GET /v1/sales), mounted in apps/api/src/app.js
//   Imports:  apps/api/src/services/salesPeriods.js (parsePeriod), apps/api/src/services/salesStats.service.js (readSales),
//             apps/api/src/services/stockSummary.service.js (countStockAttention, for the "What to do" box),
//             apps/api/src/services/salesStats.service.js (readNotSelling)
//   (Week 31 Day 1, Sales page) Also imports readProfit from apps/api/src/services/profit.service.js for the Profit tile; the answer gains
//             profit { profitCents, marginPercent, missingCost }; the period word 'all' (All time) is accepted. Added, nothing removed.
//   Tested:   apps/api/tests/sales.happy-path.test.js, apps/api/tests/isolation/sales.cross-tenant.test.js
//
// WHY THIS FILE EXISTS: the owner's Sales page asks one question: "how did I sell in this period?" This controller
//   checks the period word and returns the answer.
// WHY IMPORTANT / DANGER: it is the door to money numbers. A bad period must be a clear 400, never a guess. It must
//   use req.db (this shop's connection) so one shop can never read another shop's sales.
// WHAT IT SOLVES: Amina taps "Last 30 days" and sees her totals, her daily bars and her best sellers.
// SYSTEM DESIGN: controller layer (thin). Flow:
//   Sales page -> serverGet('/sales?period=30d') -> requireAuth -> withTenant -> getSales -> salesStats.service -> Postgres RLS.
//   In: ?period=today|7d|30d|month (default 7d). Out: { data: {...}, error: null } or a 400 naming period.
//   Never: write SQL here, change data, or trust the period word without parsePeriod.
// SYSTEM DESIGN PRINCIPLE: thin controller / fat service, defence in depth (login, tenant context, RLS), least privilege.
// RULES: GET only; read-only; the period is checked first; money is in whole cents.
// HOW TO USE: GET /v1/sales?period=7d with the login cookie.
// REUSE IN FUTURE PROJECTS: copy for any "report for a period" endpoint (a school's fee collection per term).
// WHEN SOMETHING GOES WRONG: 400 on a good-looking word = it is not in PERIODS; 401 = not logged in; empty numbers on a
//   shop with sales = the orders are unpaid ('created') and correctly not counted.
// =============================================================================

import { parsePeriod } from '../services/salesPeriods.js';
import { readSales, readNotSelling, readSlowSellers } from '../services/salesStats.service.js';
import { countStockAttention } from '../services/stockSummary.service.js';
// (Week 31 Day 1, Sales page) the Profit tile: the same numbers the profit endpoint and the Overview already use.
import { readProfit } from '../services/profit.service.js';

// getSales(req, res): GET /v1/sales
// Real life: the owner taps a period tab on the Sales page.
export async function getSales(req, res) {
  // STEP 1: check the word. A bad word is a 400 naming the field, never silently another period.
  const period = parsePeriod(req.query.period);
  if (period === null) {
    return res.status(400).json({
      data: null,
      error: { code: 'validation', message: 'Request validation failed', details: { period: 'Use today, 7d, 30d, month or all' } },
    });
  }

  // STEP 2: the numbers, from the service (the only place that knows what counts as a sale).
  const sales = await readSales(req.db, period);

  // (Week 30 Day 5) The Selling slowly list for the same period: the products that sold least, 0 sold first.
  // It is its own question (it must include products with no sales at all), so it has its own query and its own key.
  const slowSellers = await readSlowSellers(req.db, period);

  // STEP 3: the "What to do" box: stock that needs you and products that have not sold. Both are plain counts.
  const [stockAttention, notSelling] = await Promise.all([countStockAttention(req.db), readNotSelling(req.db)]);

  // (Week 31 Day 1, Sales page) The Profit tile: profit and margin for the same period, plus how many products lack a cost price.
  // Sales made without a cost are left out of profit, never guessed.
  const { profitCents, marginPercent, missingCost } = await readProfit(req.db, period, 1);

  res.json({ data: { ...sales, slowSellers, attention: { ...stockAttention, notSelling }, profit: { profitCents, marginPercent, missingCost } }, error: null });
}
