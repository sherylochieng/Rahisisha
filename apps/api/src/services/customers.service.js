/**
 * FILE: apps/api/src/services/customers.service.js   (Week 31 Day 2, Customers page)
 *
 * RELATED FILES:
 *  - apps/api/docs/src/services/customers.service.md : the guide for this file.
 *  - apps/api/src/services/customersParams.js : the options it receives and the day limits.
 *  - apps/api/src/services/salesStats.service.js : COUNTED_STATUSES, the orders that count as money in.
 *  - apps/api/src/services/orderLineSql.js : localDate (Nairobi dates).
 *  - apps/api/src/services/todayParams.js : likePattern (a safe search pattern).
 *  - apps/api/src/controllers/customers.controller.js : calls it with req.db.
 *  - apps/api/tests/customers.shape.test.js, customers.happy-path.test.js, isolation/customers.cross-tenant.test.js : the checks.
 *
 * WHY THIS FILE EXISTS: "Who are my customers, who is new, who comes back, who has gone quiet?" It reads every customer who has a paid order
 *      with how many orders, how much they spent and when they last ordered, and one customer's order history.
 * WHY IMPORTANT: it turns your orders into people you can message, which is how a small shop grows repeat sales.
 * DANGER: db must be req.db or one shop reads another's customers. Only COUNTED_STATUSES orders count, so an unpaid cart never makes someone
 *      a customer or adds to what they spent. Phones are private to the shop.
 * WHAT IT SOLVES: Wanjiru Kamau: 9 orders, KES 38,400, last order 2 days ago, a repeat buyer. Mercy Atieno: last order 74 days ago, gone quiet.
 *
 * SYSTEM DESIGN: layer = service (database reads) with pure shaping functions. Flow: Customers page -> GET /v1/customers -> controller ->
 *      [readCustomers] -> Postgres (RLS). In: db and options. Out: { totals, items, list } or one customer with orders. Four small reads.
 *      Scaling: grouped per customer in one pass; one shop with 50,000 customers still returns 20 rows per page.
 * SYSTEM DESIGN PRINCIPLE: functional core (shape functions are pure), single source of truth (COUNTED_STATUSES, the day limits, localDate),
 *      parameterised queries, defence in depth (RLS plus req.db).
 * RULES: 1) a customer here has at least one paid order. 2) orders and spent count COUNTED_STATUSES only. 3) NEW = first paid order fewer than
 *      CUSTOMER_NEW_DAYS ago. 4) REPEAT = 2 or more paid orders. 5) GONE QUIET = last paid order CUSTOMER_QUIET_DAYS or more ago. 6) the tile
 *      totals cover all customers; search narrows only the rows. 7) a page past the end moves to the last page. 8) a bad or other-shop id gives null.
 * DECISIONS: customers who only chatted and never paid are not listed yet. Sort by spent is the default. Days are Nairobi dates.
 * WHERE USED: the controller. TRADEOFFS: no lifetime-value maths beyond the sum; a customer can be both repeat and gone quiet.
 *
 * HOW TO USE (worked example):
 *   const a = await readCustomers(req.db, { filter: 'quiet', q: '', sort: 'recent', page: 1 });
 *   const one = await readCustomer(req.db, id);   // null when it is not this shop's
 * REUSE IN FUTURE PROJECTS: 1) Salon app: clients with bookings. 2) Farm marketplace: buyers with orders. Checklist: this file, params,
 *      controller, route, tests; change the counted statuses and table names.
 * WHEN SOMETHING GOES WRONG: an empty list for a busy shop -> no order is paid yet, or the request lacked the shop connection. A customer is
 *      missing -> they never paid.
 *
 * EXPLAINED PIECE BY PIECE: FLAGGED sql, ORDER_BY, shapeCustomers, readCustomers, shapeCustomer, readCustomer.
 */

import { COUNTED_STATUSES } from './salesStats.service.js';
import { localDate } from './orderLineSql.js';
import { likePattern } from './todayParams.js';
import { CUSTOMERS_PAGE_SIZE, CUSTOMER_NEW_DAYS, CUSTOMER_QUIET_DAYS } from './customersParams.js';

// FLAGGED: every customer with at least one paid order, with their totals and three yes/no flags.
// $1 = counted statuses, $2 = new days, $3 = quiet days. Dates are Nairobi dates. Real life: Wanjiru, 9 orders, is_repeat true.
const FLAGGED = `
  WITH t AS (SELECT (now() AT TIME ZONE 'Africa/Nairobi')::date AS today),
  agg AS (
    SELECT c.id, c.name, c.phone, c.channel, c.created_at AS since,
           COUNT(o.id)::int AS orders, COALESCE(SUM(o.total_cents), 0)::bigint AS spent,
           MIN(o.created_at) AS first_order, MAX(o.created_at) AS last_order
      FROM customers c
      JOIN orders o ON o.customer_id = c.id AND o.status = ANY($1::text[])
     GROUP BY c.id, c.name, c.phone, c.channel, c.created_at
  ),
  flagged AS (
    SELECT a.*,
           (t.today - ${localDate('a.first_order')}) < $2 AS is_new,
           a.orders >= 2 AS is_repeat,
           (t.today - ${localDate('a.last_order')}) >= $3 AS is_quiet
      FROM agg a CROSS JOIN t
  )`;

// ORDER_BY: the only sort text that ever reaches SQL. Ties go to the name so pages never repeat or skip a row.
const ORDER_BY = {
  spent: 'spent DESC, name ASC NULLS LAST, id',
  orders: 'orders DESC, spent DESC, name ASC NULLS LAST, id',
  recent: 'last_order DESC, name ASC NULLS LAST, id',
  name: 'name ASC NULLS LAST, id',
};

// shapeCustomers(rows): database rows -> plain items. Pure. Real life: spent '3840000' (cents) -> 3840000.
export function shapeCustomers(rows = []) {
  return rows.map((r) => ({
    id: String(r.id),
    name: r.name ? String(r.name) : null,
    phone: String(r.phone),
    channel: String(r.channel),
    orders: Number(r.orders) || 0,
    spentCents: Number(r.spent) || 0,
    firstOrderAt: r.first_order ? new Date(r.first_order).toISOString() : null,
    lastOrderAt: r.last_order ? new Date(r.last_order).toISOString() : null,
    isNew: Boolean(r.is_new),
    isRepeat: Boolean(r.is_repeat),
    isQuiet: Boolean(r.is_quiet),
  }));
}

// withLastOrders(items, rows): adds each customer's most recent paid order to their list item, as lastOrder (or null).
// (Week 31 Day 2, WhatsApp message) The list rows need it so the WhatsApp button can say "your order #3F9A1C on 28 Sep (Floral dress, M)".
// Pure function: rows are database-like { customer_id, id, created_at, items }. Real life: Mercy -> lastOrder { id, createdAt, items }.
export function withLastOrders(items = [], rows = []) {
  const byCustomer = new Map();
  for (const r of rows ?? []) {
    byCustomer.set(String(r.customer_id), {
      id: String(r.id),
      createdAt: r.created_at ? new Date(r.created_at).toISOString() : null,
      items: r.items ? String(r.items) : '',
    });
  }
  return (items ?? []).map((i) => ({ ...i, lastOrder: byCustomer.get(i.id) ?? null }));
}

// readCustomers(db, options): the list answer. Out: { totals: { all, new, repeat, quiet }, items, list }.
export async function readCustomers(db, { filter = 'all', q = '', sort = 'spent', page = 1 } = {}) {
  const base = [COUNTED_STATUSES, CUSTOMER_NEW_DAYS, CUSTOMER_QUIET_DAYS];

  // 1) The tile numbers: every customer, never narrowed by search or filter.
  const totalsRes = await db.query(
    `${FLAGGED}
     SELECT COUNT(*)::int AS "all", COUNT(*) FILTER (WHERE is_new)::int AS "new",
            COUNT(*) FILTER (WHERE is_repeat)::int AS repeat, COUNT(*) FILTER (WHERE is_quiet)::int AS quiet
       FROM flagged`,
    base,
  );
  const t = totalsRes.rows[0] ?? {};

  // 2) One page of customers. The filter and the sort come from fixed lists; search is a bound value.
  const run = (p) => {
    const values = [...base];
    const where = ['TRUE'];
    if (filter === 'new') where.push('is_new');
    if (filter === 'repeat') where.push('is_repeat');
    if (filter === 'quiet') where.push('is_quiet');
    if (q) {
      // A name match, or a phone match (digits only; 0712... is read as 254712...).
      values.push(likePattern(q));
      const nameAt = values.length;
      const digits = q.replace(/\D/g, '').replace(/^0/, '254');
      if (digits.length >= 3) {
        values.push(`%${digits}%`);
        where.push(`(name ILIKE $${nameAt} OR phone LIKE $${values.length})`);
      } else {
        where.push(`name ILIKE $${nameAt}`);
      }
    }
    values.push(CUSTOMERS_PAGE_SIZE, (p - 1) * CUSTOMERS_PAGE_SIZE);
    return db.query(
      `${FLAGGED}
       SELECT f.*, COUNT(*) OVER ()::int AS total FROM flagged f WHERE ${where.join(' AND ')}
        ORDER BY ${ORDER_BY[sort] ?? ORDER_BY.spent}
        LIMIT $${values.length - 1} OFFSET $${values.length}`,
      values,
    );
  };

  let current = page;
  let res = await run(current);
  // A page past the end: count what there is and go to the last page.
  if (res.rows.length === 0 && current > 1) {
    const counted = await db.query(`${FLAGGED} SELECT COUNT(*)::int AS total FROM flagged`, base);
    current = Math.max(1, Math.ceil((counted.rows[0]?.total ?? 0) / CUSTOMERS_PAGE_SIZE));
    res = await run(current);
  }
  const total = res.rows[0]?.total ?? 0;

  // 3) (Week 31 Day 2, WhatsApp message) The latest paid order of each customer on this page, in ONE extra query (at most 20 customers).
  //    DISTINCT ON keeps the newest order per customer; items are the product names, in the order they were added.
  const pageIds = res.rows.map((r) => r.id);
  const lastRows = pageIds.length === 0 ? [] : (await db.query(
    `SELECT DISTINCT ON (o.customer_id) o.customer_id, o.id, o.created_at,
            (SELECT string_agg(i.product_name || COALESCE(' (' || i.variant_label || ')', ''), ', ' ORDER BY i.created_at, i.id)
               FROM order_items i WHERE i.order_id = o.id) AS items
       FROM orders o
      WHERE o.customer_id = ANY($1::uuid[]) AND o.status = ANY($2::text[])
      ORDER BY o.customer_id, o.created_at DESC, o.id`,
    [pageIds, COUNTED_STATUSES],
  )).rows;

  return {
    totals: { all: Number(t.all) || 0, new: Number(t.new) || 0, repeat: Number(t.repeat) || 0, quiet: Number(t.quiet) || 0 },
    items: withLastOrders(shapeCustomers(res.rows), lastRows),
    list: { total, page: current, pages: Math.max(1, Math.ceil(total / CUSTOMERS_PAGE_SIZE)), pageSize: CUSTOMERS_PAGE_SIZE },
  };
}

// shapeCustomer(customerRow, statRow, orderRows): one customer's page. Pure.
// Real life: a customer who never paid has zero orders and spent, and no flags.
export function shapeCustomer(customer, stat, orderRows = []) {
  const s = stat ?? {};
  return {
    customer: {
      id: String(customer.id),
      name: customer.name ? String(customer.name) : null,
      phone: String(customer.phone),
      channel: String(customer.channel),
      since: new Date(customer.created_at).toISOString(),
    },
    stats: {
      orders: Number(s.orders) || 0,
      spentCents: Number(s.spent) || 0,
      firstOrderAt: s.first_order ? new Date(s.first_order).toISOString() : null,
      lastOrderAt: s.last_order ? new Date(s.last_order).toISOString() : null,
      isNew: Boolean(s.is_new),
      isRepeat: Boolean(s.is_repeat),
      isQuiet: Boolean(s.is_quiet),
    },
    orders: orderRows.map((o) => ({
      id: String(o.id),
      status: String(o.status),
      totalCents: Number(o.total_cents) || 0,
      createdAt: new Date(o.created_at).toISOString(),
      items: o.items ? String(o.items) : '',
    })),
  };
}

// readCustomer(db, id): one customer, or null when it is not this shop's (row level security hides other shops).
export async function readCustomer(db, id) {
  const c = await db.query('SELECT id, name, phone, channel, created_at FROM customers WHERE id = $1', [id]);
  if (c.rows.length === 0) return null;
  const stat = await db.query(`${FLAGGED} SELECT * FROM flagged WHERE id = $4`, [COUNTED_STATUSES, CUSTOMER_NEW_DAYS, CUSTOMER_QUIET_DAYS, id]);
  // The latest 20 orders that are real (an unpaid cart is not shown). Items: the product names, in the order they were added.
  const orders = await db.query(
    `SELECT o.id, o.status, o.total_cents, o.created_at,
            (SELECT string_agg(i.product_name || COALESCE(' (' || i.variant_label || ')', ''), ', ' ORDER BY i.created_at, i.id)
               FROM order_items i WHERE i.order_id = o.id) AS items
       FROM orders o
      WHERE o.customer_id = $1 AND o.status <> 'created'
      ORDER BY o.created_at DESC, o.id
      LIMIT 20`,
    [id],
  );
  return shapeCustomer(c.rows[0], stat.rows[0], orders.rows);
}
