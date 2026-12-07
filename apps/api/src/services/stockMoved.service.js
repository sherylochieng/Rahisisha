/**
 * FILE: apps/api/src/services/stockMoved.service.js   (Week 31 Day 2, Stock report tab B "What moved")
 *
 * RELATED FILES:
 *  - apps/api/docs/src/services/stockMoved.service.md : the guide for this file.
 *  - apps/api/src/services/stockMovedParams.js : the safe options it receives.
 *  - apps/api/src/services/salesPeriods.js : PERIOD_SQL (the Nairobi-day windows).
 *  - apps/api/src/services/orderLineSql.js : localDate, bag (shared SQL pieces).
 *  - apps/api/src/services/todayParams.js : likePattern (safe search pattern).
 *  - apps/api/src/services/stockMovements.service.js : writes the stock book rows this file reads (types and reasons).
 *  - apps/api/src/controllers/stockMoved.controller.js : calls readStockMoved(req.db, options).
 *  - apps/api/tests/stockMoved.shape.test.js, stockMoved.happy-path.test.js, isolation/stockMoved.cross-tenant.test.js : the checks.
 *
 * WHY THIS FILE EXISTS: "Where did my stock go?" It reads the stock book (inventory_movements) for a period and adds up what was added,
 *      what was sold, what was lost or damaged by hand, and what counting the shelf changed, for the whole shop and per product.
 * WHY IMPORTANT: it explains stock numbers in plain words and shows losses. It must use the same book the Stock page history uses.
 * DANGER: db MUST be req.db or one shop reads another's stock book. Sort text comes only from ORDER_BY. If the reason lists are changed
 *      here and not in stockMovements.service.js, a new reason would be counted nowhere. If totals came from the filtered table, they
 *      would change when you search.
 * WHAT IT SOLVES: Floral dress in 30 days: 24 added, 31 sold, 1 damaged. Shop: 120 added, 94 sold, 6 lost, count -2.
 *
 * SYSTEM DESIGN: layer = service (reads Postgres). Flow: What moved tab -> GET /v1/reports/stock/moved -> controller -> [readStockMoved] ->
 *      Postgres (RLS). In: db and options. Out: { period, totals, reasons, items, list, categories }. Never reads req or sends HTTP.
 *      One shop or 10,000: four grouped reads over the period's rows (RLS keeps shops apart); two requests at once are independent reads.
 * SYSTEM DESIGN PRINCIPLE: functional core (shapeStockMoved is pure), parameterised queries, single source of truth (the stock book), defence in depth.
 * RULES: 1) ADDED = type import or return (positive) plus first_count. 2) SOLD = type sale (stored negative, shown positive).
 *      3) LOST = adjustments with reason damaged, lost, returned_to_supplier or other (shown positive). 4) COUNT = the signed sum of adjustments
 *      with reason stock_count or counted_again, or no reason (old rows). 5) hold releases are not stock changes and are ignored.
 *      6) the window is the Nairobi calendar days of the period. 7) totals cover the whole shop, never the search. 8) a page past the end
 *      moves to the last page. 9) a product with no movement in the period is not listed.
 * DECISIONS: counting changes are signed (a shelf with fewer items than the book shows a minus); losses are positive numbers that
 *      are easier to read. Products are grouped by product (all sizes together).
 * WHERE USED: stockMoved.controller.js. TRADEOFFS: sizes are merged per product; the per-size story stays on the Stock history.
 *
 * HOW TO USE: const answer = await readStockMoved(req.db, { period: '30d', q: '', sort: 'moved', category: '', page: 1 });
 * REUSE IN FUTURE PROJECTS: 1) Salon app: supplies in and used. 2) Farm marketplace: crops in, sold and spoiled. Checklist: this file, params,
 *      controller, route, three tests; change the type and reason words.
 * WHEN SOMETHING GOES WRONG: all zeros for a busy shop -> the request lacked the shop connection or the period is empty. Sold differs from
 *      Sales units -> Sales counts paid orders and this counts stock taken by checkout; compare dates.
 *
 * EXPLAINED PIECE BY PIECE: HAND_REDUCE_REASONS, ORDER_BY, shapeStockMoved (rows -> items), movementsSql (the grouped query), readStockMoved.
 */

import { PERIOD_SQL } from './salesPeriods.js';
import { STOCK_MOVED_PAGE_SIZE } from './stockMovedParams.js';
import { bag, localDate } from './orderLineSql.js';
import { likePattern } from './todayParams.js';

// The reasons that mean "stock left by hand". Real life: the Why? box on Reduce stock (counted_again is a correction, so it is a count change).
export const HAND_REDUCE_REASONS = ['damaged', 'lost', 'returned_to_supplier', 'other'];

// Fixed sort text chosen by the allow-listed word.
const ORDER_BY = {
  moved: '(added + sold + lost) DESC, name ASC',
  sold: 'sold DESC, name ASC',
  added: 'added DESC, name ASC',
  name: 'name ASC',
};

// shapeStockMoved(rows): database rows -> plain items. Pure. Real life: { name:'Floral dress', added:24, sold:31, lost:1, counted:0 } stays as numbers.
export function shapeStockMoved(rows = []) {
  return rows.map((r) => ({
    name: String(r.name),
    added: Number(r.added) || 0,
    sold: Number(r.sold) || 0,
    lost: Number(r.lost) || 0,
    counted: Number(r.counted) || 0,
  }));
}

// The four sums, written once. m = the stock book row. Real life: SUM(sold) for a product over the window.
const SUMS = `
  COALESCE(SUM(CASE WHEN (m.type IN ('import','return') AND m.quantity > 0) OR (m.type = 'adjustment' AND m.reason = 'first_count')
                    THEN m.quantity ELSE 0 END), 0)::int AS added,
  COALESCE(SUM(CASE WHEN m.type = 'sale' THEN -m.quantity ELSE 0 END), 0)::int AS sold,
  COALESCE(SUM(CASE WHEN m.type = 'adjustment' AND m.reason = ANY($1::text[]) THEN -m.quantity ELSE 0 END), 0)::int AS lost,
  COALESCE(SUM(CASE WHEN m.type = 'adjustment' AND (m.reason IS NULL OR m.reason IN ('stock_count','counted_again')) THEN m.quantity ELSE 0 END), 0)::int AS counted`;

// base(period): the period's rows joined to product and category, one grouped row per product.
// $1 is the hand-reduce reasons. The window is the Nairobi days of the period.
function baseSql(period) {
  const { start, days } = PERIOD_SQL[period];
  return `WITH w AS (SELECT ${start} AS s, (${days})::int AS d)
     SELECT p.id, p.name, c.slug AS cat_slug, c.name AS cat_name, ${SUMS}
       FROM w
      CROSS JOIN inventory_movements m
       JOIN product_variants v ON v.id = m.variant_id
       JOIN products p ON p.id = v.product_id
       LEFT JOIN categories c ON c.id = p.category_id
      WHERE ${localDate('m.created_at')} >= w.s AND ${localDate('m.created_at')} < w.s + w.d
      GROUP BY p.id, p.name, c.slug, c.name`;
}

// readStockMoved(db, options): the whole answer.
// Out: { period, totals: { added, sold, lost, counted }, reasons: [{ reason, units }], items, list, categories }.
export async function readStockMoved(db, { period = '30d', q = '', sort = 'moved', category = '', page = 1 } = {}) {
  const size = STOCK_MOVED_PAGE_SIZE;
  const base = baseSql(period);
  const { start, days } = PERIOD_SQL[period];

  // 1) Whole-shop totals.
  const totalsRes = await db.query(
    `SELECT COALESCE(SUM(added), 0)::int AS added, COALESCE(SUM(sold), 0)::int AS sold,
            COALESCE(SUM(lost), 0)::int AS lost, COALESCE(SUM(counted), 0)::int AS counted
       FROM (${base}) b`,
    [HAND_REDUCE_REASONS],
  );
  const t = totalsRes.rows[0] ?? {};

  // 2) Where the lost items went, by reason (only reasons with units, biggest first).
  const reasonRes = await db.query(
    `WITH w AS (SELECT ${start} AS s, (${days})::int AS d)
     SELECT m.reason AS reason, SUM(-m.quantity)::int AS units
       FROM w CROSS JOIN inventory_movements m
      WHERE m.type = 'adjustment' AND m.reason = ANY($1::text[])
        AND ${localDate('m.created_at')} >= w.s AND ${localDate('m.created_at')} < w.s + w.d
      GROUP BY m.reason HAVING SUM(-m.quantity) > 0 ORDER BY units DESC, m.reason ASC`,
    [HAND_REDUCE_REASONS],
  );

  // 3) The category menu (products that moved).
  const catRes = await db.query(
    `SELECT COALESCE(cat_slug, 'none') AS slug, COALESCE(cat_name, 'No category') AS name, COUNT(*)::int AS count
       FROM (${base}) b GROUP BY cat_slug, cat_name ORDER BY name`,
    [HAND_REDUCE_REASONS],
  );

  // 4) One page of products (search and category are bound values).
  const run = (p) => {
    const values = [HAND_REDUCE_REASONS];
    const where = ['TRUE'];
    if (q) { values.push(likePattern(q)); where.push(`name ILIKE $${values.length}`); }
    if (category) {
      if (category === 'none') where.push('cat_slug IS NULL');
      else { values.push(category); where.push(`cat_slug = $${values.length}`); }
    }
    values.push(size, (p - 1) * size);
    return db.query(
      `SELECT b.*, COUNT(*) OVER ()::int AS total FROM (${base}) b WHERE ${where.join(' AND ')}
        ORDER BY ${ORDER_BY[sort] ?? ORDER_BY.moved}
        LIMIT $${values.length - 1} OFFSET $${values.length}`,
      values,
    );
  };

  let current = page;
  let res = await run(current);
  if (res.rows.length === 0 && current > 1) {
    const count = await db.query(`SELECT COUNT(*)::int AS total FROM (${base}) b`, [HAND_REDUCE_REASONS]);
    current = Math.max(1, Math.ceil((count.rows[0]?.total ?? 0) / size));
    res = await run(current);
  }
  const total = res.rows[0]?.total ?? 0;

  return {
    period,
    totals: { added: Number(t.added) || 0, sold: Number(t.sold) || 0, lost: Number(t.lost) || 0, counted: Number(t.counted) || 0 },
    reasons: reasonRes.rows.map((r) => ({ reason: r.reason, units: Number(r.units) || 0 })),
    items: shapeStockMoved(res.rows),
    list: { total, page: current, pages: Math.max(1, Math.ceil(total / size)), pageSize: size },
    categories: catRes.rows.map((r) => ({ slug: r.slug, name: r.name, count: Number(r.count) || 0 })),
  };
}
