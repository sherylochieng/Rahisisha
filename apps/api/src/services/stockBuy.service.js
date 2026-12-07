/**
 * FILE: apps/api/src/services/stockBuy.service.js   (Week 31 Day 2, Stock report tab C "What to buy")
 *
 * RELATED FILES:
 *  - apps/api/docs/src/services/stockBuy.service.md : the guide for this file.
 *  - apps/api/src/services/stockBuyParams.js : the options it receives.
 *  - apps/api/src/services/salesPeriods.js : PERIOD_SQL, the 30 day window.
 *  - apps/api/src/utils/stockLabel.js : LOW_STOCK_AT, the one place the "low" line lives.
 *  - apps/api/src/controllers/stockBuy.controller.js : calls it with req.db.
 *  - apps/api/tests/stockBuy.shape.test.js, stockBuy.happy-path.test.js, isolation/stockBuy.cross-tenant.test.js : the checks.
 *
 * WHY THIS FILE EXISTS: "What should I buy?" It lists the sizes that are sold out or running low AND that sold in the last 30 days, with a
 *      suggested quantity, fastest sellers first.
 * WHY IMPORTANT: it turns your stock and your sales into a shopping list you can send to a supplier.
 * DANGER: db must be req.db or one shop reads another's stock. A size that never sold must not be listed (nothing to base a quantity on).
 *      A bad "low" line here would disagree with the Stock page, so it comes from LOW_STOCK_AT.
 * WHAT IT SOLVES: Floral dress M: 0 left, 12 sold in 30 days -> buy 12. Kitenge top L: 2 left, 9 sold -> buy 7.
 *
 * SYSTEM DESIGN: layer = service (database read) with a pure shaping function. Flow: What to buy tab -> GET /v1/reports/stock/buy -> controller
 *      -> [readStockBuy] -> Postgres (RLS). In: db and { filter }. Out: { totals, items, shown, capped }. One read of at most 500 sizes.
 *      Scaling: a shop with 500 low sizes is already extreme; the list is cut to 100 shown rows.
 * SYSTEM DESIGN PRINCIPLE: functional core (shapeStockBuy is pure), single source of truth (LOW_STOCK_AT, PERIOD_SQL), parameterised queries.
 * RULES: 1) a live size of an active product. 2) left is at most LOW_STOCK_AT (0 = sold out, 1 to 3 = low). 3) sold at least 1 in the last
 *      30 days (sale rows in the stock book). 4) suggested = sold minus left, never below 1. 5) sorted by sold (most first), then left
 *      (fewest first), then name. 6) the totals cover the whole list; the filter only narrows the rows shown.
 * DECISIONS: one row per SIZE (you buy by size). The Stock page counts running low per PRODUCT, so counts can differ; the web page says so.
 *      Cover is the last 30 days of selling (BUY_COVER_DAYS). Drafts and archived products are not listed.
 * WHERE USED: the controller. TRADEOFFS: a size that sold well 31 days ago and not since is not listed.
 *
 * HOW TO USE (worked example):
 *   const a = await readStockBuy(req.db, { filter: 'all' });
 *   // a.totals = { needs, out, low, units }; a.items[0] = { productName, sizeLabel, left, sold, suggested, status }
 * REUSE IN FUTURE PROJECTS: 1) Salon app: products to reorder from usage. 2) Farm marketplace: inputs to restock. Checklist: this file, params,
 *      controller, route, three tests; change the table names and the low line.
 * WHEN SOMETHING GOES WRONG: an empty list for a busy shop -> nothing is at 3 or fewer, or no sales in 30 days. A size is missing -> its
 *      product is a draft or archived, or the size was deleted.
 *
 * EXPLAINED PIECE BY PIECE: constants, sizeLabel, shapeStockBuy, readStockBuy.
 */

import { PERIOD_SQL } from './salesPeriods.js';
import { localDate } from './orderLineSql.js';
import { LOW_STOCK_AT } from '../utils/stockLabel.js';

// The last 30 days of selling is what the suggested quantity covers. A one-line edit changes it (it must exist in PERIOD_SQL).
export const BUY_COVER_PERIOD = '30d';
// At most this many rows are sent to the page (the totals still count them all).
export const BUY_MAX_ROWS = 100;
// The most sizes read from the database in one go.
const READ_LIMIT = 500;

// sizeLabel(row): "M", "M / Floral" or null for a product with no size words. Real life: the tag on the hanger.
function sizeLabel(row) {
  const words = [row.option1_value, row.option2_value].filter(Boolean);
  return words.length ? words.join(' / ') : null;
}

// shapeStockBuy(rows, filter): database rows -> { totals, items, shown, capped }. Pure.
// Real life: rows for Floral dress M (0 left, 12 sold) and Kitenge top L (2 left, 9 sold) -> suggested 12 and 7, totals needs 2, out 1, low 1.
export function shapeStockBuy(rows = [], filter = 'all') {
  const all = rows.map((r) => {
    const left = Math.max(0, Number(r.stock) || 0);
    const sold = Math.max(0, Number(r.sold) || 0);
    return {
      productId: String(r.product_id),
      variantId: String(r.variant_id),
      productName: String(r.name),
      sizeLabel: sizeLabel(r),
      left,
      sold,
      // suggested: what you sold in 30 days minus what you still have, and at least 1 (it is listed, so it sold).
      suggested: Math.max(1, sold - left),
      status: left === 0 ? 'sold_out' : 'low',
    };
  });
  // Fastest sellers first; then the emptiest; then A to Z.
  all.sort((a, b) => b.sold - a.sold || a.left - b.left || a.productName.localeCompare(b.productName));

  // The totals always cover the whole list, whatever the filter.
  const totals = {
    needs: all.length,
    out: all.filter((i) => i.status === 'sold_out').length,
    low: all.filter((i) => i.status === 'low').length,
    units: all.reduce((sum, i) => sum + i.suggested, 0),
  };
  const wanted = filter === 'out' ? all.filter((i) => i.status === 'sold_out') : filter === 'low' ? all.filter((i) => i.status === 'low') : all;
  return { totals, items: wanted.slice(0, BUY_MAX_ROWS), shown: Math.min(wanted.length, BUY_MAX_ROWS), capped: wanted.length > BUY_MAX_ROWS };
}

// readStockBuy(db, options): the whole answer. db must be req.db.
// Out: { totals: { needs, out, low, units }, items: [{ productId, variantId, productName, sizeLabel, left, sold, suggested, status }], shown, capped }.
export async function readStockBuy(db, { filter = 'all' } = {}) {
  const { start, days } = PERIOD_SQL[BUY_COVER_PERIOD];
  // One read: each live size of an active product with LOW_STOCK_AT or fewer left, with its sale units in the window.
  // HAVING keeps only sizes that sold at least 1. LOW_STOCK_AT is a bound value, the window words come from PERIOD_SQL (fixed text).
  const { rows } = await db.query(
    `WITH w AS (SELECT ${start} AS s, (${days})::int AS d)
     SELECT p.id AS product_id, p.name, v.id AS variant_id, v.option1_value, v.option2_value, v.stock,
            COALESCE(SUM(-m.quantity), 0)::int AS sold
       FROM w
      CROSS JOIN product_variants v
       JOIN products p ON p.id = v.product_id AND p.deleted_at IS NULL AND p.status = 'active'
       LEFT JOIN inventory_movements m ON m.variant_id = v.id AND m.type = 'sale'
            AND ${localDate('m.created_at')} >= w.s AND ${localDate('m.created_at')} < w.s + w.d
      WHERE v.deleted_at IS NULL AND v.stock <= $1
      GROUP BY p.id, p.name, v.id, v.option1_value, v.option2_value, v.stock
     HAVING COALESCE(SUM(-m.quantity), 0) >= 1
      ORDER BY sold DESC, v.stock ASC, p.name ASC
      LIMIT ${READ_LIMIT}`,
    [LOW_STOCK_AT],
  );
  return shapeStockBuy(rows, filter);
}
