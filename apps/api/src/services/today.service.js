/**
 * FILE: apps/api/src/services/today.service.js   (Week 31 Day 1, the "Needs you today" page, API part)
 *
 * RELATED FILES:
 *  - apps/api/docs/src/services/today.service.md : the guide for this file.
 *  - apps/api/src/controllers/today.controller.js : calls readToday and sends the answer.
 *  - apps/api/src/routes/today.routes.js : the route GET /v1/today (mounted in apps/api/src/app.js).
 *  - apps/api/src/services/salesStats.service.js : COUNTED_STATUSES (which orders count as sales) and the older count-only
 *      readOrdersWaiting / readWaitingReplies, whose rules this file repeats as lists. The numbers must agree with them.
 *  - apps/api/src/services/stockSummary.service.js : countStockAttention, the stock rule this file repeats as a list.
 *  - apps/api/src/utils/stockLabel.js : LOW_STOCK_AT, the one place the "low" number lives.
 *  - apps/api/tests/today.shape.test.js, tests/today.happy-path.test.js, tests/isolation/today.cross-tenant.test.js : the tests.
 *  - apps/web/src/lib/todayView.js : turns this answer into words, tags and links on the web page.
 *
 * WHY THIS FILE EXISTS: the Overview only had COUNTS ("3 orders waiting"). The Today page needs the ROWS behind the counts
 *      (which orders, which chats, which products) so the owner can act in one tap. This file answers with both.
 * WHY IMPORTANT: it is the owner's morning to-do list. A wrong row sends her to the wrong order; a missing row means a customer
 *      waits. It also reads private data, so it must only ever see this shop's rows.
 * DANGER: (1) it must run on req.db (the tenant-scoped connection) so the database rule (RLS) limits every query to one shop.
 *      Never pass it the shared pool. (2) The rules here must match the Overview counts; if they drift apart the Overview
 *      says "3" and the Today page lists 2. The happy-path test compares them. (3) Cost rows are about the owner's private
 *      cost data; they are never shown to buyers (this route is behind requireAuth).
 * WHAT IT SOLVES: Real life: Monday 8am. "3 paid orders to pack (Mary, John, Amina), 2 customers waiting for a reply, 3 products
 *      nearly gone, 1 product sold with no cost price" in ONE request.
 *
 * SYSTEM DESIGN: layer = service (database reads) with a pure shaping function. Flow:
 *      Owner phone -> web Today page -> GET /v1/today -> today.controller -> [today.service] -> Postgres (RLS by shop).
 *      In: db (tenant-scoped). Out: { counts: { all, pack, reply, low, cost }, items: [ ... ] }. Never: write to the database,
 *      take input from the visitor, or return another shop's rows. One shop: 4 small queries. 10,000 shops: each shop's
 *      query touches only its own rows (tenant index), and each list is capped at 20 rows, so the answer stays small.
 *      Two requests at once: reads only, so they never clash.
 * SYSTEM DESIGN PRINCIPLE: functional core (shapeToday is pure) and imperative shell (readToday runs the SQL); defence in depth
 *      (RLS in the database plus the tenant-scoped connection); single source of truth for thresholds (LOW_STOCK_AT).
 * RULES: 1) Four kinds only: pack (paid orders not packed yet), reply (open chats where the customer spoke last), low (active
 *      products with 0 to LOW_STOCK_AT in total), cost (items sold in the last 30 days with no cost price saved).
 *      2) counts are EXACT; items are the first 20 of each kind (LIMIT_PER_KIND), so a huge shop never sends a huge answer.
 *      3) Order inside a kind: pack oldest first (waited longest), reply longest waiting first, low emptiest first, cost most units first.
 *      4) counts.all is the sum of the four counts.
 *      5) Money stays in whole cents. Customer phone numbers are NOT returned (the name, or null, is enough).
 * DECISIONS: one endpoint with four lists instead of four calls (one round trip on a phone). Rows carry facts (ids, numbers,
 *      names), the web file turns them into words and links, so wording changes never need an API deploy. The cost list is
 *      about SALES that had no cost, so adding a cost price fixes FUTURE sales; the web page says so honestly.
 * WHERE USED: today.controller.js only.
 * TRADEOFFS: the rules of three older queries are repeated as lists (a test keeps them in step). Capping at 20 means a shop with
 *      50 paid orders sees 20 rows and the true count (50); the Orders page holds the rest.
 *
 * HOW TO USE:
 *   import { readToday } from '../services/today.service.js';
 *   const data = await readToday(req.db);   // { counts: { all: 6, pack: 2, reply: 1, low: 2, cost: 1 }, items: [ { kind: 'pack', ... } ] }
 *
 * REUSE IN FUTURE PROJECTS: 1) A salon booking app: kinds = "bookings to confirm", "clients waiting for a reply", "products running
 *      out"; copy shapeToday and replace the four queries. 2) A school fee tracker: kinds = "payments to confirm", "parents
 *      waiting", "overdue fees". Rahisisha-specific: M-Pesa paid orders, WhatsApp chats, cost price. General: one tenant-scoped
 *      read that returns exact counts plus a capped list for each kind. Copy checklist: this file, controller, route, app.js
 *      mount line, the three tests.
 *
 * WHEN SOMETHING GOES WRONG: counts differ from the Overview -> a rule drifted (see the "agrees with the Overview" test).
 *      Empty lists for a busy shop -> the request ran without the tenant connection (check withTenant on the route in app.js).
 *      A 500 -> read the server log; a column name changed in a migration.
 *
 * EXPLAINED PIECE BY PIECE: constants, then four small SQL reads, then the pure shaping step, then readToday joins them.
 */

import { COUNTED_STATUSES } from './salesStats.service.js';
import { LOW_STOCK_AT } from '../utils/stockLabel.js';

// LIMIT_PER_KIND: the most rows we send for each kind. Real life: 50 paid orders -> show the 20 that waited longest, say "50".
export const LIMIT_PER_KIND = 20;

// MESSAGE_PREVIEW_CHARS: how much of the customer's last message we send. Real life: "Is the red dress still available in..."
export const MESSAGE_PREVIEW_CHARS = 120;

// The same kinds in the same order the page shows them. The web file imports these words too (copied, tested on both sides).
export const KINDS = ['pack', 'reply', 'low', 'cost'];

// -----------------------------------------------------------------------------
// shapeToday(raw): PURE. Turns the four lists of database rows into the answer. No database, no clock.
//   raw = { pack: [rows], reply: [rows], low: [rows], cost: [rows] }; every row has a `total` (the exact count of that kind).
//   Real life: the SQL says "pack total 50, here are 20 rows"; this builds counts.pack = 50 and 20 items.
// -----------------------------------------------------------------------------
export function shapeToday(raw = {}) {
  // total(rows): the exact count of a kind is repeated on every row by COUNT(*) OVER (); an empty list means 0.
  const total = (rows) => (rows && rows.length > 0 ? Number(rows[0].total) || 0 : 0);

  const pack = (raw.pack ?? []).map((r) => ({
    kind: 'pack',
    id: r.id,
    customerName: r.customer_name ?? null,
    totalCents: Number(r.total_cents) || 0,
    itemCount: Number(r.item_count) || 0,
    createdAt: r.created_at ?? null,
  }));

  const reply = (raw.reply ?? []).map((r) => ({
    kind: 'reply',
    id: r.id,
    customerName: r.customer_name ?? null,
    // Only the start of the message, so a very long message never makes the answer big.
    lastMessage: String(r.body ?? '').slice(0, MESSAGE_PREVIEW_CHARS),
    at: r.at ?? null,
  }));

  const low = (raw.low ?? []).map((r) => {
    const stock = Number(r.stock) || 0;
    return {
      kind: 'low',
      id: r.id,
      name: String(r.name),
      stock,
      // out = nothing left, low = 1 to LOW_STOCK_AT left.
      state: stock <= 0 ? 'out' : 'low',
    };
  });

  const cost = (raw.cost ?? []).map((r) => ({
    kind: 'cost',
    id: null, // sales are saved by product NAME (order_items has no product id), so there is no id to give
    name: String(r.name),
    units: Number(r.units) || 0,
  }));

  const counts = { pack: total(raw.pack), reply: total(raw.reply), low: total(raw.low), cost: total(raw.cost) };
  counts.all = counts.pack + counts.reply + counts.low + counts.cost;

  return { counts: { all: counts.all, pack: counts.pack, reply: counts.reply, low: counts.low, cost: counts.cost }, items: [...pack, ...reply, ...low, ...cost] };
}

// -----------------------------------------------------------------------------
// readToday(db): runs the four reads and shapes them. db MUST be the tenant-scoped connection (req.db).
// -----------------------------------------------------------------------------
export async function readToday(db) {
  const [pack, reply, low, cost] = await Promise.all([
    // PACK: paid orders the owner has not packed. Same rule as readOrdersWaiting (status = 'paid'), oldest first.
    // item_count adds up the quantities so the page can say "2 items". Real life: Mary's parcel has waited since yesterday.
    db.query(
      `SELECT o.id, cu.name AS customer_name, o.total_cents, o.created_at,
              (SELECT COALESCE(SUM(oi.quantity), 0)::int FROM order_items oi WHERE oi.order_id = o.id) AS item_count,
              COUNT(*) OVER ()::int AS total
         FROM orders o
         JOIN customers cu ON cu.id = o.customer_id
        WHERE o.status = 'paid'
        ORDER BY o.created_at ASC
        LIMIT $1`,
      [LIMIT_PER_KIND]
    ),
    // REPLY: open chats where the newest message came from the customer. Same rule as readWaitingReplies. The one
    // who has waited longest is first. Real life: a customer asking "is it still there?" an hour ago.
    db.query(
      `SELECT c.id, cu.name AS customer_name, lm.body, lm.created_at AS at,
              COUNT(*) OVER ()::int AS total
         FROM conversations c
         JOIN customers cu ON cu.id = c.customer_id
         JOIN LATERAL (
               SELECT m.direction, m.body, m.created_at
                 FROM messages m
                WHERE m.conversation_id = c.id
                ORDER BY m.created_at DESC
                LIMIT 1
              ) lm ON true
        WHERE c.status = 'open'
          AND lm.direction = 'inbound'
        ORDER BY lm.created_at ASC
        LIMIT $1`,
      [LIMIT_PER_KIND]
    ),
    // LOW: active products whose TOTAL across sizes is 0 to LOW_STOCK_AT. Same rule as countStockAttention (the threshold is
    // passed in as $1, never typed here). A product with no size rows is "not counted" and never listed. Emptiest first.
    db.query(
      `SELECT p.id, p.name, t.total_stock AS stock, COUNT(*) OVER ()::int AS total
         FROM products p
         JOIN (
               SELECT v.product_id, SUM(GREATEST(v.stock, 0)) AS total_stock
                 FROM product_variants v
                WHERE v.deleted_at IS NULL
                GROUP BY v.product_id
              ) t ON t.product_id = p.id
        WHERE p.deleted_at IS NULL
          AND p.status = 'active'
          AND t.total_stock <= $1
        ORDER BY t.total_stock ASC, p.name ASC
        LIMIT $2`,
      [LOW_STOCK_AT, LIMIT_PER_KIND]
    ),
    // COST: what was SOLD in the last 30 days with no cost price saved on the line. Counts only real sales (COUNTED_STATUSES).
    // Grouped by the saved product name; most units first. Real life: "Linen set, 4 sold, profit unknown".
    db.query(
      `SELECT oi.product_name AS name, SUM(oi.quantity)::int AS units, COUNT(*) OVER ()::int AS total
         FROM order_items oi
         JOIN orders o ON o.id = oi.order_id
        WHERE o.status = ANY($1::text[])
          AND o.created_at >= now() - interval '30 days'
          AND oi.cost_cents IS NULL
        GROUP BY oi.product_name
        ORDER BY units DESC, oi.product_name ASC
        LIMIT $2`,
      [COUNTED_STATUSES, LIMIT_PER_KIND]
    ),
  ]);

  return shapeToday({ pack: pack.rows, reply: reply.rows, low: low.rows, cost: cost.rows });
}
