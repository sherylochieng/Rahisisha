/**
 * FILE: apps/api/src/services/costs.service.js   (Week 31 Day 2, "Add costs" quick list)
 *
 * RELATED FILES:
 *  - apps/api/docs/src/services/costs.service.md : the guide for this file.
 *  - apps/api/src/services/costsParams.js : the safe values this file receives (page, items, backfill).
 *  - apps/api/src/services/orderLineSql.js : localDate, bag (shared SQL pieces).
 *  - apps/api/src/services/salesStats.service.js : COUNTED_STATUSES, the one list of statuses that count as sold.
 *  - apps/api/src/services/variants.service.js : where a size's cost_cents is normally edited (this file only fills EMPTY ones).
 *  - apps/api/src/controllers/costs.controller.js : calls readMissingCosts and saveCosts with req.db.
 *  - apps/api/tests/costs.shape.test.js, costs.happy-path.test.js, isolation/costs.cross-tenant.test.js : the checks.
 *
 * WHY THIS FILE EXISTS: profit needs a cost price. Many sales were made before the owner typed one. This file (1) lists the products
 *      that were sold with no cost and (2) saves the costs the owner types: on the product's sizes for FUTURE sales and, if she wants,
 *      on the PAST sales too, so the Sales profit shows straight away.
 * WHY IMPORTANT: it writes money data in bulk. It must only ever fill blanks, never change a cost that already exists, and it must
 *      be all-or-nothing so a half-saved list can never happen.
 * DANGER: db MUST be req.db (tenant connection) or one shop could change another shop's costs. If the "cost_cents IS NULL" guards are
 *      removed, a save would overwrite costs the owner typed carefully. If the BEGIN/COMMIT is removed, a failure in the middle leaves
 *      some products saved and others not. If the status filter is removed, unpaid orders get costs (harmless to profit, but wrong).
 * WHAT IT SOLVES: Floral dress sold 24 times with no cost. You type 1200 once; its 24 past sales get cost 1200 and Sales profit appears.
 *
 * SYSTEM DESIGN: layer = service (reads and writes Postgres). Flow: /costs page -> GET or POST /v1/costs -> controller -> [costs.service] ->
 *      Postgres (RLS). In: db plus safe values. Out: { items, list } for reading; { results } for saving. Never: reads req, sends HTTP,
 *      or accepts a shop id. One shop or 10,000: grouped query, 20 rows a page; a save touches at most 50 products with indexed
 *      filters (tenant_id via RLS). Two saves at once: each UPDATE only fills rows still NULL, so the second one changes nothing twice.
 * SYSTEM DESIGN PRINCIPLE: defence in depth (RLS + guards), idempotency (saving the same list twice changes nothing the second time),
 *      transaction (all or nothing), single source of truth (COUNTED_STATUSES), parameterised queries.
 * RULES: 1) only counted statuses (paid, packed, sent, delivered) are listed and backfilled. 2) only lines with cost_cents NULL are listed
 *      and filled. 3) only sizes with cost_cents NULL get the new cost. 4) products are matched by saved NAME (order lines store the name).
 *      5) the product used is the oldest live one with that name (same rule as the Sales category). 6) a product with no sizes cannot hold
 *      a cost for future sales; the answer says futureReady false so the page can tell the owner to open the product.
 * DECISIONS: sizes hold the cost (migration 043), so no new table or column; no migration, no pg_dump needed. Backfill is optional so an
 *      owner who wants only future sales to change can say so.
 * WHERE USED: costs.controller.js. TRADEOFFS: past sales get TODAY'S cost, so profit is an estimate if the real cost changed; two products
 *      with the same name are one row. Change when order lines get a product id.
 *
 * HOW TO USE:
 *   const list = await readMissingCosts(req.db, { page: 1 });
 *   const saved = await saveCosts(req.db, [{ name: 'Floral dress', costCents: 120000 }], true);
 * REUSE IN FUTURE PROJECTS: 1) Salon app: services sold without a supply cost; same grouped list and same fill-the-blanks update.
 *      2) Farm marketplace: crops sold without a farm-gate cost. Checklist: this file, params, controller, routes, three tests; change
 *      the table and column names.
 * WHEN SOMETHING GOES WRONG: list empty but Sales says missing cost -> the status list differs (COUNTED_STATUSES) or the request lacked the
 *      shop connection. linesFilled is 0 after a save -> the lines already had costs, or the name differs (spelling, a renamed product).
 *      Whole save fails with 500 -> the transaction rolled back; read the server log; nothing was changed.
 *
 * EXPLAINED PIECE BY PIECE: shapeMissingCosts (rows -> answer), readMissingCosts (the list query), saveOne (one product), saveCosts (the transaction).
 */

import { COUNTED_STATUSES } from './salesStats.service.js';
import { COSTS_PAGE_SIZE } from './costsParams.js';

// shapeMissingCosts(rows): database rows -> the plain answer the web page shows. Pure, so it is tested without a database.
// Real life: row { name:'Floral dress', units:24, price:260000, future_ready:true } -> { name, units:24, priceCents:260000, futureReady:true }.
export function shapeMissingCosts(rows = []) {
  return rows.map((r) => ({
    name: String(r.name),
    units: Number(r.units) || 0,
    priceCents: Number(r.price) || 0,
    futureReady: r.future_ready === true,
  }));
}

// readMissingCosts(db, { page }): products sold (counted statuses) with at least one line that has no cost, biggest sellers first.
// Out: { items, list: { total, page, pages, pageSize } }. A page past the end moves to the last page.
export async function readMissingCosts(db, { page = 1 } = {}) {
  const pageSize = COSTS_PAGE_SIZE;
  const run = (p) =>
    db.query(
      `SELECT oi.product_name AS name,
              SUM(oi.quantity)::int AS units,
              (ARRAY_AGG(oi.unit_price_cents ORDER BY o.created_at DESC))[1] AS price,
              EXISTS (SELECT 1
                        FROM products px
                        JOIN product_variants vx ON vx.product_id = px.id AND vx.deleted_at IS NULL
                       WHERE px.name = oi.product_name AND px.deleted_at IS NULL) AS future_ready,
              COUNT(*) OVER ()::int AS total
         FROM order_items oi
         JOIN orders o ON o.id = oi.order_id
        WHERE o.status = ANY($1::text[]) AND oi.cost_cents IS NULL
        GROUP BY oi.product_name
        ORDER BY units DESC, oi.product_name ASC
        LIMIT $2 OFFSET $3`,
      [COUNTED_STATUSES, pageSize, (p - 1) * pageSize],
    );

  let current = page;
  let result = await run(current);
  // Past the end (for example the last item was just filled): count the pages with the first query's total, then go to the last page.
  if (result.rows.length === 0 && current > 1) {
    const count = await db.query(
      `SELECT COUNT(DISTINCT oi.product_name)::int AS total
         FROM order_items oi JOIN orders o ON o.id = oi.order_id
        WHERE o.status = ANY($1::text[]) AND oi.cost_cents IS NULL`,
      [COUNTED_STATUSES],
    );
    current = Math.max(1, Math.ceil((count.rows[0]?.total ?? 0) / pageSize));
    result = await run(current);
  }
  const total = result.rows[0]?.total ?? 0;
  return {
    items: shapeMissingCosts(result.rows),
    list: { total, page: current, pages: Math.max(1, Math.ceil(total / pageSize)), pageSize },
  };
}

// saveOne(db, item, backfill): one product. Fills EMPTY size costs, then (optionally) EMPTY costs on counted past sales.
// Real life: { name:'Floral dress', costCents:120000 } -> sizes S, M, L with no cost get 1200; a size that already says 1100 keeps 1100.
async function saveOne(db, { name, costCents }, backfill) {
  // The oldest live product with this name (same rule the Sales category uses).
  const product = await db.query(
    `SELECT id FROM products WHERE name = $1 AND deleted_at IS NULL ORDER BY created_at LIMIT 1`,
    [name],
  );
  let variantsUpdated = 0;
  let futureReady = false;
  if (product.rows[0]) {
    const productId = product.rows[0].id;
    const filled = await db.query(
      `UPDATE product_variants SET cost_cents = $1, updated_at = NOW()
        WHERE product_id = $2 AND deleted_at IS NULL AND cost_cents IS NULL`,
      [costCents, productId],
    );
    variantsUpdated = filled.rowCount;
    const sizes = await db.query(
      `SELECT COUNT(*)::int AS n FROM product_variants WHERE product_id = $1 AND deleted_at IS NULL`,
      [productId],
    );
    futureReady = (sizes.rows[0]?.n ?? 0) > 0;
  }

  let linesFilled = 0;
  if (backfill) {
    const lines = await db.query(
      `UPDATE order_items oi SET cost_cents = $1
         FROM orders o
        WHERE o.id = oi.order_id AND o.status = ANY($2::text[])
          AND oi.product_name = $3 AND oi.cost_cents IS NULL`,
      [costCents, COUNTED_STATUSES, name],
    );
    linesFilled = lines.rowCount;
  }
  return { name, variantsUpdated, linesFilled, futureReady };
}

// saveCosts(db, items, backfill): the whole list in ONE transaction. Any failure rolls everything back and rethrows.
// Out: { results: [{ name, variantsUpdated, linesFilled, futureReady }] }.
export async function saveCosts(db, items, backfill = false) {
  await db.query('BEGIN');
  try {
    const results = [];
    for (const item of items) results.push(await saveOne(db, item, backfill));
    await db.query('COMMIT');
    return { results };
  } catch (err) {
    await db.query('ROLLBACK');
    throw err;
  }
}
