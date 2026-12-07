/**
 * FILE: apps/api/src/services/salesProducts.service.js   (Week 31 Day 1, Sales page: the products table)
 *
 * RELATED FILES:
 *  - apps/api/docs/src/services/salesProducts.service.md : the guide for this file.
 *  - apps/api/src/services/salesProductsParams.js : the safe options this file receives.
 *  - apps/api/src/services/orderLineSql.js : bag, localDate, LINE_CATEGORY, categoryCondition (shared with Today).
 *  - apps/api/src/services/salesPeriods.js : PERIOD_SQL, the window of each period.
 *  - apps/api/src/services/salesStats.service.js : COUNTED_STATUSES, and the totals this table must agree with.
 *  - apps/api/src/services/profit.service.js : the profit rule (only lines with a cost price count) this file repeats per product.
 *  - apps/api/src/controllers/salesProducts.controller.js : calls readSalesProducts(req.db, options).
 *  - apps/api/tests/salesProducts.shape.test.js, salesProducts.happy-path.test.js, isolation/salesProducts.cross-tenant.test.js : the checks.
 *
 * WHY THIS FILE EXISTS: the Sales page shows "what sold" as a table: for each product the units, the money in, the profit and the
 *      margin, for the period the owner picked, with search, sort, category and page numbers.
 * WHY IMPORTANT: money numbers. They must agree with the Sales totals and the profit tile. A product with no saved cost price must
 *      say so ("No cost yet") and never show an invented profit.
 * DANGER: db MUST be the tenant-scoped connection (req.db), or one shop would read another shop's sales. Sort words come only from
 *      the allow-list; the search word and category are bound parameters. Changing the profit rule here without profit.service.js
 *      makes the table and the tiles disagree.
 * WHAT IT SOLVES: "Which products make me money this month?" Floral dress: 24 sold, KES 62,400 in, KES 21,600 profit, 35% margin.
 *
 * SYSTEM DESIGN: layer = service (reads Postgres). Flow: Sales page -> GET /v1/sales/products -> controller -> [readSalesProducts] -> Postgres (RLS).
 *      In: db and the options from parseSalesProductsQuery. Out: { period, items, list, categories }. Never: reads req, builds HTTP
 *      answers, or runs an unbounded query (LIMIT 20 always). One shop or 10,000: one grouped query per page, RLS keeps shops apart;
 *      two requests at once are independent.
 * SYSTEM DESIGN PRINCIPLE: functional core (shapeSalesProducts is pure and tested), parameterised queries, DRY (shared SQL pieces), defence in depth.
 * RULES: 1) only counted statuses (paid, packed, sent, delivered). 2) profit and margin use only lines that have a cost price.
 *      3) a product with no counted line has profit null, never 0. 4) a page past the end moves to the last page.
 *      5) category 'none' = no category; chats do not exist here. 6) a product is grouped by its saved NAME (orders store the name).
 * DECISIONS: group by name because order lines store the name, not an id. Profit sort puts "no cost yet" products last.
 * WHERE USED: salesProducts.controller.js. TRADEOFFS: two products with the same name are one row. Change when order lines get a product id.
 *
 * HOW TO USE: const answer = await readSalesProducts(req.db, { period: '30d', q: 'dress', sort: 'profit', category: '', page: 1 });
 * REUSE IN FUTURE PROJECTS: salon app "services sold": group booking lines by service name, same profit rule with a supply cost.
 *      Farm marketplace "produce sold": group by crop. Checklist: this file, params file, controller, route, three tests.
 * WHEN SOMETHING GOES WRONG: table total differs from the Sales tile -> the window or the statuses differ (see happy-path test 1).
 *      Profit shows for a product with no cost -> the FILTER (cost_cents IS NOT NULL) was lost. Empty page for a busy shop -> the
 *      request ran without the shop connection (withTenant on the /v1/sales mount).
 *
 * EXPLAINED PIECE BY PIECE: ORDER_BY (fixed sort strings), shapeSalesProducts (rows -> answer), productsQuery (the SQL),
 *      categoriesQuery (the category menu), readSalesProducts (runs it all).
 */

import { PERIOD_SQL } from './salesPeriods.js';
import { COUNTED_STATUSES } from './salesStats.service.js';
import { SALES_PRODUCTS_PAGE_SIZE } from './salesProductsParams.js';
import { bag, localDate, LINE_CATEGORY, categoryCondition } from './orderLineSql.js';
import { likePattern } from './todayParams.js';

// ORDER_BY: the text for each sort word. Fixed strings only, chosen by the allow-list; a visitor's text never lands here.
// "profit" puts products with no cost price last (NULLS LAST) and breaks ties by name so pages never reshuffle.
const ORDER_BY = {
  sales: 'sales DESC, oi.product_name ASC',
  sold: 'sold DESC, sales DESC, oi.product_name ASC',
  profit: 'profit DESC NULLS LAST, sales DESC, oi.product_name ASC',
  name: 'oi.product_name ASC',
};

// shapeSalesProducts(rows): database rows -> the answer rows. Pure.
// Real life: { name:'Floral dress', sold:24, sales:6240000, counted_units:24, counted_sales:6240000, profit:2160000 }
//   -> { name, sold: 24, salesCents: 6240000, profitCents: 2160000, marginPercent: 35, countedUnits: 24, missingUnits: 0 }.
// A product with no cost on any line gets profitCents null and marginPercent null (the page says "No cost yet").
export function shapeSalesProducts(rows = []) {
  return rows.map((r) => {
    const sold = Number(r.sold) || 0;
    const countedUnits = Number(r.counted_units) || 0;
    const countedSales = Number(r.counted_sales) || 0;
    const hasCost = countedUnits > 0;
    return {
      name: String(r.name),
      sold,
      salesCents: Number(r.sales) || 0,
      profitCents: hasCost ? Number(r.profit) || 0 : null,
      marginPercent: hasCost && countedSales > 0 ? Math.round(((Number(r.profit) || 0) / countedSales) * 100) : null,
      countedUnits,
      missingUnits: Math.max(0, sold - countedUnits),
    };
  });
}

// productsQuery(o): one page of products for the period. o = { period, q, sort, category, limit, offset }.
// COUNT(*) OVER () repeats the number of products in the whole (searched, filtered) list on every row, so one query gives the page
// and the total.
function productsQuery(o) {
  const { start, days } = PERIOD_SQL[o.period];
  const b = bag();
  const where = [
    `o.status = ANY(${b.add(COUNTED_STATUSES)}::text[])`,
    `${localDate('o.created_at')} >= w.s`,
    `${localDate('o.created_at')} <  w.s + w.d`,
  ];
  if (o.q) where.push(`oi.product_name ILIKE ${b.add(likePattern(o.q))}`);
  if (o.category) where.push(categoryCondition(b, o.category));
  const limit = b.add(o.limit);
  const offset = b.add(o.offset);
  return {
    text: `WITH w AS (SELECT ${start} AS s, (${days})::int AS d)
     SELECT oi.product_name AS name,
            SUM(oi.quantity)::int AS sold,
            SUM(oi.quantity::bigint * oi.unit_price_cents)::bigint AS sales,
            COALESCE(SUM(oi.quantity) FILTER (WHERE oi.cost_cents IS NOT NULL), 0)::int AS counted_units,
            COALESCE(SUM(oi.quantity::bigint * oi.unit_price_cents) FILTER (WHERE oi.cost_cents IS NOT NULL), 0)::bigint AS counted_sales,
            SUM(oi.quantity::bigint * (oi.unit_price_cents - oi.cost_cents)) FILTER (WHERE oi.cost_cents IS NOT NULL) AS profit,
            COUNT(*) OVER ()::int AS total
       FROM w
      CROSS JOIN order_items oi
       JOIN orders o ON o.id = oi.order_id ${LINE_CATEGORY}
      WHERE ${where.join(' AND ')}
      GROUP BY oi.product_name
      ORDER BY ${ORDER_BY[o.sort]}
      LIMIT ${limit} OFFSET ${offset}`,
    values: b.list,
  };
}

// categoriesQuery(period): the category menu: how many different products sold in this period fall in each category.
// Not narrowed by the search word, so the menu stays steady while you search. "No category" comes last.
function categoriesQuery(period) {
  const { start, days } = PERIOD_SQL[period];
  const b = bag();
  return {
    text: `WITH w AS (SELECT ${start} AS s, (${days})::int AS d)
     SELECT COALESCE(lc.slug, 'none') AS slug, COALESCE(lc.name, 'No category') AS name, COUNT(DISTINCT oi.product_name)::int AS count
       FROM w
      CROSS JOIN order_items oi
       JOIN orders o ON o.id = oi.order_id ${LINE_CATEGORY}
      WHERE o.status = ANY(${b.add(COUNTED_STATUSES)}::text[])
        AND ${localDate('o.created_at')} >= w.s
        AND ${localDate('o.created_at')} <  w.s + w.d
      GROUP BY lc.slug, lc.name
      ORDER BY (lc.slug IS NULL), lc.name`,
    values: b.list,
  };
}

// readSalesProducts(db, options): runs the page query (and the category menu) and shapes the answer.
// db MUST be the tenant-scoped connection (req.db).
export async function readSalesProducts(db, options = {}) {
  const opt = { period: '7d', q: '', sort: 'sales', category: '', page: 1, ...options };
  const at = (page) => {
    const { text, values } = productsQuery({ ...opt, limit: SALES_PRODUCTS_PAGE_SIZE, offset: (page - 1) * SALES_PRODUCTS_PAGE_SIZE });
    return db.query(text, values);
  };

  let page = opt.page;
  let result = await at(page);
  // A page past the end (an old bookmark, or the list got shorter) moves to the last page that exists.
  if (result.rows.length === 0 && page > 1) {
    const firstPage = await at(1);
    const total = firstPage.rows[0]?.total ?? 0;
    page = Math.min(page, Math.max(1, Math.ceil(total / SALES_PRODUCTS_PAGE_SIZE)));
    result = page === 1 ? firstPage : await at(page);
  }
  const total = result.rows[0]?.total ?? 0;

  const menu = categoriesQuery(opt.period);
  const categories = (await db.query(menu.text, menu.values)).rows.map((r) => ({ slug: r.slug, name: r.name, count: r.count }));

  return {
    period: opt.period,
    items: shapeSalesProducts(result.rows),
    list: { total, page, pages: Math.max(1, Math.ceil(total / SALES_PRODUCTS_PAGE_SIZE)), pageSize: SALES_PRODUCTS_PAGE_SIZE },
    categories,
  };
}
