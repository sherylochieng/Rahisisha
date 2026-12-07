/**
 * FILE: apps/api/src/services/stockValue.service.js   (Week 31 Day 2, Stock report tab A "Money in stock")
 *
 * RELATED FILES:
 *  - apps/api/docs/src/services/stockValue.service.md : the guide for this file.
 *  - apps/api/src/services/stockValueParams.js : the safe options it receives.
 *  - apps/api/src/services/todayParams.js : likePattern (safe search pattern).
 *  - apps/api/src/services/salesStats.service.js : COUNTED_STATUSES, used for "sold in the last 30 days".
 *  - apps/api/src/controllers/stockValue.controller.js : calls readStockValue(req.db, options).
 *  - apps/api/tests/stockValue.happy-path.test.js, stockValue.shape.test.js, isolation/stockValue.cross-tenant.test.js : the checks.
 *
 * WHY THIS FILE EXISTS: the owner asks "how much money is sitting on my shelf?". This adds up stock times cost (what it cost you) and
 *      stock times price (what it is worth when sold), per product and for the whole shop, with search, sort, category and pages.
 * WHY IMPORTANT: it is a money number. It must never invent a value for a size with no cost price, and it must agree with the Stock page
 *      (the same sizes, the same stock numbers).
 * DANGER: db MUST be req.db (tenant connection) or one shop sees another's stock. Sort text comes only from ORDER_BY. If the
 *      "cost_cents IS NOT NULL" filter is lost, a size with no cost looks free and the value is too low; if the totals use the filtered list
 *      instead of the whole shop, the tiles change when you search.
 * WHAT IT SOLVES: Floral dress: 18 left, cost 1,200 each = KES 21,600 at cost, worth KES 46,800 when sold.
 *
 * SYSTEM DESIGN: layer = service (reads Postgres). Flow: Stock report -> GET /v1/reports/stock/value -> controller -> [readStockValue] ->
 *      Postgres (RLS). In: db and options. Out: { totals, items, list, categories }. Never reads req or sends HTTP. One shop or 10,000:
 *      three grouped queries (totals, a page of 20, the category menu); RLS keeps shops apart; two requests at once are independent reads.
 * SYSTEM DESIGN PRINCIPLE: functional core (shapeStockValue is pure), parameterised queries, defence in depth (RLS), single source of truth
 *      (COUNTED_STATUSES, the same variants the Stock page reads).
 * RULES: 1) only live products and live sizes. 2) products with no size rows are "not counted" and are left out (their stock is unknown).
 *      3) cost value uses only sizes that have a cost; missingCostUnits says how many units are left out. 4) price of a size is its own
 *      price or else the product's. 5) totals cover the whole shop, never the search. 6) "slow money" = cost value of products with stock that
 *      had no counted sale in the last 30 days (matched by saved name). 7) a page past the end moves to the last page.
 * DECISIONS: value is shown at cost AND at selling price so the owner sees both money tied up and money to come. Products are matched to
 *      sales by NAME because order lines store the name.
 * WHERE USED: stockValue.controller.js. TRADEOFFS: two products with the same name share "sold recently". Change when order lines get a product id.
 *
 * HOW TO USE: const answer = await readStockValue(req.db, { q: 'dress', sort: 'value', category: '', page: 1 });
 * REUSE IN FUTURE PROJECTS: 1) Salon app: value of supplies on the shelf. 2) Farm marketplace: value of crops in store. Checklist: this file,
 *      params, controller, route, three tests; change table and column names.
 * WHEN SOMETHING GOES WRONG: totals differ from the Stock page units -> the live filters differ. A product missing -> it has no size rows
 *      (not counted) or zero stock. Value looks too low -> sizes without a cost (see missingCostUnits and the Add costs page).
 *
 * EXPLAINED PIECE BY PIECE: ORDER_BY, shapeStockValue (rows -> answer), baseSql (one row per product), readStockValue (runs it all).
 */

import { COUNTED_STATUSES } from './salesStats.service.js';
import { STOCK_VALUE_PAGE_SIZE } from './stockValueParams.js';
import { likePattern } from './todayParams.js';

// Fixed sort text, chosen by the allow-listed word. Real life: sort=value puts the product with the most money tied up first.
const ORDER_BY = {
  value: 'cost_value DESC, retail_value DESC, name ASC',
  units: 'units DESC, name ASC',
  name: 'name ASC',
};

// shapeStockValue(rows): database rows -> the plain items the page shows. Pure.
// Real life: row { units: 18, costed_units: 18, cost_value: 2160000, retail_value: 4680000 } -> costValueCents 2160000, missingCostUnits 0.
export function shapeStockValue(rows = []) {
  return rows.map((r) => {
    const units = Number(r.units) || 0;
    const costedUnits = Number(r.costed_units) || 0;
    return {
      name: String(r.name),
      categoryName: r.cat_name ?? null,
      units,
      costValueCents: costedUnits > 0 ? Number(r.cost_value) || 0 : null,
      retailValueCents: Number(r.retail_value) || 0,
      missingCostUnits: Math.max(0, units - costedUnits),
    };
  });
}

// baseSql: one row per live product that has size rows: units, cost value, retail value, category, and "sold in the last 30 days".
// $1 is the counted statuses list.
const baseSql = `
  SELECT p.id, p.name, c.slug AS cat_slug, c.name AS cat_name,
         SUM(v.stock)::int AS units,
         COALESCE(SUM(v.stock) FILTER (WHERE v.cost_cents IS NOT NULL), 0)::int AS costed_units,
         COALESCE(SUM(v.stock::bigint * v.cost_cents) FILTER (WHERE v.cost_cents IS NOT NULL), 0)::bigint AS cost_value,
         COALESCE(SUM(v.stock::bigint * COALESCE(v.price_cents, p.price_cents)), 0)::bigint AS retail_value,
         EXISTS (SELECT 1 FROM order_items oi JOIN orders o ON o.id = oi.order_id
                  WHERE oi.product_name = p.name AND o.status = ANY($1::text[])
                    AND o.created_at >= NOW() - INTERVAL '30 days') AS sold_recently
    FROM products p
    JOIN product_variants v ON v.product_id = p.id AND v.deleted_at IS NULL
    LEFT JOIN categories c ON c.id = p.category_id
   WHERE p.deleted_at IS NULL
   GROUP BY p.id, c.slug, c.name`;

// readStockValue(db, options): the whole answer.
// Out: { totals: { units, costValueCents, retailValueCents, missingCostUnits, slowCostValueCents }, items, list, categories }.
export async function readStockValue(db, { q = '', sort = 'value', category = '', page = 1 } = {}) {
  const size = STOCK_VALUE_PAGE_SIZE;

  // 1) The whole-shop totals (never changed by search or category).
  const totalsRes = await db.query(
    `SELECT COALESCE(SUM(units), 0)::int AS units,
            COALESCE(SUM(cost_value), 0)::bigint AS cost_value,
            COALESCE(SUM(retail_value), 0)::bigint AS retail_value,
            COALESCE(SUM(units - costed_units), 0)::int AS missing_units,
            COALESCE(SUM(cost_value) FILTER (WHERE NOT sold_recently AND units > 0), 0)::bigint AS slow_value
       FROM (${baseSql}) b WHERE units > 0`,
    [COUNTED_STATUSES],
  );
  const t = totalsRes.rows[0] ?? {};

  // 2) The category menu (products that have stock), with a "No category" entry.
  const catRes = await db.query(
    `SELECT COALESCE(cat_slug, 'none') AS slug, COALESCE(cat_name, 'No category') AS name, COUNT(*)::int AS count
       FROM (${baseSql}) b WHERE units > 0 GROUP BY cat_slug, cat_name ORDER BY name`,
    [COUNTED_STATUSES],
  );

  // 3) One page of the list, with the filters (search and category are bound values).
  const run = (p) => {
    const values = [COUNTED_STATUSES];
    const where = ['units > 0'];
    if (q) { values.push(likePattern(q)); where.push(`name ILIKE $${values.length}`); }
    if (category) {
      if (category === 'none') where.push('cat_slug IS NULL');
      else { values.push(category); where.push(`cat_slug = $${values.length}`); }
    }
    values.push(size, (p - 1) * size);
    return db.query(
      `SELECT b.*, COUNT(*) OVER ()::int AS total
         FROM (${baseSql}) b WHERE ${where.join(' AND ')}
        ORDER BY ${ORDER_BY[sort] ?? ORDER_BY.value}
        LIMIT $${values.length - 1} OFFSET $${values.length}`,
      values,
    );
  };

  let current = page;
  let res = await run(current);
  // A page past the end moves to the last page.
  if (res.rows.length === 0 && current > 1) {
    const count = await db.query(
      `SELECT COUNT(*)::int AS total FROM (${baseSql}) b WHERE units > 0`, [COUNTED_STATUSES]);
    current = Math.max(1, Math.ceil((count.rows[0]?.total ?? 0) / size));
    res = await run(current);
  }
  const total = res.rows[0]?.total ?? 0;

  return {
    totals: {
      units: Number(t.units) || 0,
      costValueCents: Number(t.cost_value) || 0,
      retailValueCents: Number(t.retail_value) || 0,
      missingCostUnits: Number(t.missing_units) || 0,
      slowCostValueCents: Number(t.slow_value) || 0,
    },
    items: shapeStockValue(res.rows),
    list: { total, page: current, pages: Math.max(1, Math.ceil(total / size)), pageSize: size },
    categories: catRes.rows.map((r) => ({ slug: r.slug, name: r.name, count: Number(r.count) || 0 })),
  };
}
