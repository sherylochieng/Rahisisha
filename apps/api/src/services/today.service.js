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
 *
 * UPDATE (Week 31 Day 1, All tile): ALL_PILL_FOR_KIND and mixByTime give the All tile its sort (kind, newest, oldest) and pills (today, overdue, big).
 *      Added, nothing removed.
 * UPDATE (Week 31 Day 1, Today page: search, sort, pills, category and pages): readToday now takes the options from todayParams.js
 *      (filter, q, sort, pill, category, page). Nothing was removed from the rules above; these were ADDED:
 *      - Counts are still EXACT and UNFILTERED (the tiles never change when you search). They now come from four small count queries.
 *      - With a specific filter (say pack) the list is searched, sorted, narrowed by a pill and a category, and paged (20 per page).
 *        The answer gains list = { filter, total, page, pages, pageSize } and categories = [{ slug, name, count }].
 *      - With filter=all each kind still shows its first 20 (search applies; sort, pill, category and pages do not).
 *      - A page past the end moves to the last page. Search words are bound parameters (never joined into SQL text); sort and pill words
 *        come from fixed lists and are mapped to fixed SQL here.
 *      - Category on orders, low stock and costs: a line's category is its size's product when known, otherwise the product with the
 *        same saved name. "none" means no category (or an unknown product). Chats have no product, so no category.
 *      Tested in tests/todayParams.test.js, today.shape.test.js, today.happy-path.test.js (tests 11 to 22) and the isolation test.
 */

import { COUNTED_STATUSES } from './salesStats.service.js';
import { LOW_STOCK_AT } from '../utils/stockLabel.js';
import { PAGE_SIZE, KINDS, SORTS, likePattern } from './todayParams.js';

// LIMIT_PER_KIND: the most rows one page holds (one page is 20). Kept under this name because earlier code and tests import it.
export const LIMIT_PER_KIND = PAGE_SIZE;

// MESSAGE_PREVIEW_CHARS: how much of the customer's last message we send. Real life: "Is the red dress still available in..."
export const MESSAGE_PREVIEW_CHARS = 120;

// BIG_ORDER_CENTS: an order is "big" from KES 5,000. Real life: the pill "Big orders" shows the parcels worth packing first.
export const BIG_ORDER_CENTS = 500000;

// The kinds in the order the page shows them (re-exported so earlier imports keep working).
export { KINDS };

// -----------------------------------------------------------------------------
// shapeToday(raw): PURE. Turns the exact counts and the database rows into the answer. No database, no clock.
//   raw = { counts: { pack, reply, low, cost }, pack: [rows], reply: [rows], low: [rows], cost: [rows] }.
//   Real life: counts say pack 50; the rows are the 20 on this page; this builds counts.pack = 50 and 20 items.
// -----------------------------------------------------------------------------
export function shapeToday(raw = {}) {
  const c = raw.counts ?? {};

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

  const counts = {
    pack: Number(c.pack) || 0,
    reply: Number(c.reply) || 0,
    low: Number(c.low) || 0,
    cost: Number(c.cost) || 0,
  };
  const all = counts.pack + counts.reply + counts.low + counts.cost;

  return { counts: { all, ...counts }, items: [...pack, ...reply, ...low, ...cost] };
}

// -----------------------------------------------------------------------------
// SQL pieces. Every sort and pill below is chosen from a FIXED list (todayParams.js); the visitor's search word and category are
// only ever passed as bound parameters ($1, $2 ...), never joined into the text.
// -----------------------------------------------------------------------------

// localDate(column): the Nairobi calendar day of a time. Real life: "today" means today in Nairobi, not in UTC.
const localDate = (column) => `(${column} AT TIME ZONE 'Africa/Nairobi')::date`;

// bag(): collects the bound values of ONE query and hands out their $n names in order.
function bag() {
  const list = [];
  return { list, add(value) { list.push(value); return `$${list.length}`; } };
}

// LINE_CATEGORY: joins an order line (alias oi) to its category (alias lc): through its size's product when the size is known,
// otherwise through the product with the same saved name. Real life: "Kitenge dress" sold from the phone has no size, but the
// shop has a product called Kitenge dress, so its category is found.
const LINE_CATEGORY = `
         LEFT JOIN product_variants lv ON lv.id = oi.variant_id
         LEFT JOIN products lp ON lp.id = COALESCE(
                  lv.product_id,
                  (SELECT px.id FROM products px
                    WHERE px.name = oi.product_name AND px.deleted_at IS NULL
                    ORDER BY px.created_at LIMIT 1))
         LEFT JOIN categories lc ON lc.id = lp.category_id`;

// categoryCondition(b, slug): "none" = no category; otherwise the category's slug (bound).
const categoryCondition = (b, slug) => (slug === 'none' ? 'lc.id IS NULL' : `lc.slug = ${b.add(slug)}`);

// ORDER BY text for each kind and sort word. Fixed strings only.
const PACK_ORDER = {
  oldest: 'o.created_at ASC, o.id ASC',
  newest: 'o.created_at DESC, o.id ASC',
  name: 'cu.name ASC NULLS LAST, o.created_at ASC, o.id ASC',
};
const REPLY_ORDER = {
  oldest: 'lm.created_at ASC, c.id ASC',
  newest: 'lm.created_at DESC, c.id ASC',
  name: 'cu.name ASC NULLS LAST, lm.created_at ASC, c.id ASC',
};
const LOW_ORDER = {
  emptiest: 't.total_stock ASC, p.name ASC, p.id ASC',
  name: 'p.name ASC, p.id ASC',
};
const COST_ORDER = {
  units: 'units DESC, oi.product_name ASC',
  name: 'oi.product_name ASC',
};

// packQuery(o): paid orders the owner has not packed. o = { q, sort, pill, category, limit, offset }.
// Real life: "mary" finds Mary's order, or any order with an item called "Mary Janes".
function packQuery(o) {
  const b = bag();
  const where = ["o.status = 'paid'"];
  if (o.q) {
    const like = b.add(likePattern(o.q));
    where.push(`(cu.name ILIKE ${like} OR EXISTS (SELECT 1 FROM order_items oi WHERE oi.order_id = o.id AND oi.product_name ILIKE ${like}))`);
  }
  if (o.pill === 'old') where.push("o.created_at <= now() - interval '2 days'");
  if (o.pill === 'today') where.push(`${localDate('o.created_at')} = ${localDate('now()')}`);
  if (o.pill === 'big') where.push(`o.total_cents >= ${b.add(BIG_ORDER_CENTS)}`);
  if (o.category) {
    where.push(`EXISTS (SELECT 1 FROM order_items oi ${LINE_CATEGORY} WHERE oi.order_id = o.id AND ${categoryCondition(b, o.category)})`);
  }
  const limit = b.add(o.limit);
  const offset = b.add(o.offset);
  return {
    text: `SELECT o.id, cu.name AS customer_name, o.total_cents, o.created_at,
                  (SELECT COALESCE(SUM(oi.quantity), 0)::int FROM order_items oi WHERE oi.order_id = o.id) AS item_count,
                  COUNT(*) OVER ()::int AS total
             FROM orders o
             JOIN customers cu ON cu.id = o.customer_id
            WHERE ${where.join(' AND ')}
            ORDER BY ${PACK_ORDER[o.sort] ?? PACK_ORDER.oldest}
            LIMIT ${limit} OFFSET ${offset}`,
    values: b.list,
  };
}

// replyQuery(o): open chats where the newest message came from the customer. Search looks at the name and that newest message.
function replyQuery(o) {
  const b = bag();
  const where = ["c.status = 'open'", "lm.direction = 'inbound'"];
  if (o.q) {
    const like = b.add(likePattern(o.q));
    where.push(`(cu.name ILIKE ${like} OR lm.body ILIKE ${like})`);
  }
  if (o.pill === 'hour') where.push("lm.created_at <= now() - interval '1 hour'");
  if (o.pill === 'old') where.push("lm.created_at <= now() - interval '1 day'");
  if (o.pill === 'today') where.push(`${localDate('lm.created_at')} = ${localDate('now()')}`);
  const limit = b.add(o.limit);
  const offset = b.add(o.offset);
  return {
    text: `SELECT c.id, cu.name AS customer_name, lm.body, lm.created_at AS at, COUNT(*) OVER ()::int AS total
             FROM conversations c
             JOIN customers cu ON cu.id = c.customer_id
             JOIN LATERAL (
                   SELECT m.direction, m.body, m.created_at
                     FROM messages m
                    WHERE m.conversation_id = c.id
                    ORDER BY m.created_at DESC
                    LIMIT 1
                  ) lm ON true
            WHERE ${where.join(' AND ')}
            ORDER BY ${REPLY_ORDER[o.sort] ?? REPLY_ORDER.oldest}
            LIMIT ${limit} OFFSET ${offset}`,
    values: b.list,
  };
}

// LOW_BASE: active products with their TOTAL stock across sizes (the same rule as countStockAttention). A product with no size rows
// never joins, so it is "not counted", never "sold out".
const LOW_BASE = `
         FROM products p
         JOIN (
               SELECT v.product_id, SUM(GREATEST(v.stock, 0)) AS total_stock
                 FROM product_variants v
                WHERE v.deleted_at IS NULL
                GROUP BY v.product_id
              ) t ON t.product_id = p.id
         LEFT JOIN categories c ON c.id = p.category_id`;

// lowQuery(o): products at 0 to LOW_STOCK_AT in total. The threshold is a bound value, never typed here.
function lowQuery(o) {
  const b = bag();
  const where = ['p.deleted_at IS NULL', "p.status = 'active'", `t.total_stock <= ${b.add(LOW_STOCK_AT)}`];
  if (o.q) where.push(`p.name ILIKE ${b.add(likePattern(o.q))}`);
  if (o.pill === 'out') where.push('t.total_stock <= 0');
  if (o.pill === 'low') where.push('t.total_stock > 0');
  if (o.pill === 'last') where.push('t.total_stock = 1');
  if (o.category) where.push(o.category === 'none' ? 'p.category_id IS NULL' : `c.slug = ${b.add(o.category)}`);
  const limit = b.add(o.limit);
  const offset = b.add(o.offset);
  return {
    text: `SELECT p.id, p.name, t.total_stock AS stock, COUNT(*) OVER ()::int AS total
             ${LOW_BASE}
            WHERE ${where.join(' AND ')}
            ORDER BY ${LOW_ORDER[o.sort] ?? LOW_ORDER.emptiest}
            LIMIT ${limit} OFFSET ${offset}`,
    values: b.list,
  };
}

// costQuery(o): items SOLD in the last 30 days with no cost price saved. Only real sales (COUNTED_STATUSES).
function costQuery(o) {
  const b = bag();
  const where = [`o.status = ANY(${b.add(COUNTED_STATUSES)}::text[])`, "o.created_at >= now() - interval '30 days'", 'oi.cost_cents IS NULL'];
  if (o.q) where.push(`oi.product_name ILIKE ${b.add(likePattern(o.q))}`);
  if (o.pill === 'week') where.push("o.created_at >= now() - interval '7 days'");
  if (o.category) where.push(categoryCondition(b, o.category));
  const having = o.pill === 'many' ? 'HAVING SUM(oi.quantity) >= 3' : '';
  const limit = b.add(o.limit);
  const offset = b.add(o.offset);
  return {
    text: `SELECT oi.product_name AS name, SUM(oi.quantity)::int AS units, COUNT(*) OVER ()::int AS total
             FROM order_items oi
             JOIN orders o ON o.id = oi.order_id ${LINE_CATEGORY}
            WHERE ${where.join(' AND ')}
            GROUP BY oi.product_name
            ${having}
            ORDER BY ${COST_ORDER[o.sort] ?? COST_ORDER.units}
            LIMIT ${limit} OFFSET ${offset}`,
    values: b.list,
  };
}

const BUILDERS = { pack: packQuery, reply: replyQuery, low: lowQuery, cost: costQuery };

// CATEGORY_QUERIES: for the category menu. How many jobs of this kind fall in each category (all jobs, not only the searched ones).
// "none" is "No category". Real life: "Womens fashion (3), Shoes (1), No category (2)".
const CATEGORY_QUERIES = {
  pack: {
    text: `SELECT COALESCE(lc.slug, 'none') AS slug, COALESCE(lc.name, 'No category') AS name, COUNT(DISTINCT o.id)::int AS count
             FROM orders o
             JOIN order_items oi ON oi.order_id = o.id ${LINE_CATEGORY}
            WHERE o.status = 'paid'
            GROUP BY 1, 2`,
    values: () => [],
  },
  low: {
    text: `SELECT COALESCE(c.slug, 'none') AS slug, COALESCE(c.name, 'No category') AS name, COUNT(*)::int AS count
             ${LOW_BASE}
            WHERE p.deleted_at IS NULL AND p.status = 'active' AND t.total_stock <= $1
            GROUP BY 1, 2`,
    values: () => [LOW_STOCK_AT],
  },
  cost: {
    text: `SELECT COALESCE(lc.slug, 'none') AS slug, COALESCE(lc.name, 'No category') AS name, COUNT(DISTINCT oi.product_name)::int AS count
             FROM order_items oi
             JOIN orders o ON o.id = oi.order_id ${LINE_CATEGORY}
            WHERE o.status = ANY($1::text[]) AND o.created_at >= now() - interval '30 days' AND oi.cost_cents IS NULL
            GROUP BY 1, 2`,
    values: () => [COUNTED_STATUSES],
  },
};

// readCategories(db, kind): the category menu entries for one kind, "No category" last.
async function readCategories(db, kind) {
  const q = CATEGORY_QUERIES[kind];
  const { rows } = await db.query(q.text, q.values());
  return rows
    .map((r) => ({ slug: r.slug, name: r.name, count: Number(r.count) || 0 }))
    .sort((a, b) => (a.slug === 'none') - (b.slug === 'none') || a.name.localeCompare(b.name));
}

// -----------------------------------------------------------------------------
// (Week 31 Day 1, All tile) ALL_PILL_FOR_KIND: what each All pill means for each kind. A missing entry means "this kind shows nothing".
//   Real life: under "Big orders" only orders can match, so messages, stock and costs hide.
// TIMED_KINDS: the kinds that have a time, so "newest" and "oldest" can mix them.
// mixByTime(items, sort): orders and messages together by time (newest or oldest first), then stock, then costs.
//   Real life: "Newest first" shows Brian's message from 10 minutes ago above Mary's order from this morning.
// -----------------------------------------------------------------------------
const ALL_PILL_FOR_KIND = {
  today: { pack: 'today', reply: 'today' },
  overdue: { pack: 'old', reply: 'old', low: 'out' },
  big: { pack: 'big' },
};
const TIMED_KINDS = ['pack', 'reply'];
export function mixByTime(items, sort) {
  const when = (item) => new Date(item.createdAt ?? item.at ?? 0).getTime();
  const timed = items.filter((i) => TIMED_KINDS.includes(i.kind)).sort((a, b) => (sort === 'newest' ? when(b) - when(a) : when(a) - when(b)));
  return [...timed, ...items.filter((i) => !TIMED_KINDS.includes(i.kind))];
}

// -----------------------------------------------------------------------------
// readToday(db, options): runs the reads and shapes them. db MUST be the tenant-scoped connection (req.db).
//   options = the result of parseTodayQuery (filter, q, sort, pill, category, page). Missing options mean "all, no search".
// -----------------------------------------------------------------------------
export async function readToday(db, options = {}) {
  const opt = { filter: 'all', q: '', sort: '', pill: 'all', category: '', page: 1, ...options };
  const run = (kind, o) => {
    const { text, values } = BUILDERS[kind](o);
    return db.query(text, values);
  };

  // STEP 1: the EXACT counts of each kind, never narrowed by search or pills (so the tiles stay steady while you search).
  // LIMIT 1 is enough: every row repeats the total.
  const countResults = await Promise.all(
    KINDS.map((kind) => run(kind, { q: '', sort: SORTS[kind][0], pill: 'all', category: '', limit: 1, offset: 0 }))
  );
  const counts = {};
  KINDS.forEach((kind, i) => { counts[kind] = countResults[i].rows[0]?.total ?? 0; });

  // STEP 2a: filter = all. Each kind shows its first page. The search word applies; so do the All sort and pill (Week 31 Day 1).
  if (opt.filter === 'all') {
    const results = await Promise.all(
      KINDS.map((kind) => {
        const pill = ALL_PILL_FOR_KIND[opt.pill]?.[kind];
        // A kind with no matching pill word (stock has no "today" or "big") shows nothing under that pill.
        if (opt.pill !== 'all' && !pill) return Promise.resolve({ rows: [] });
        // newest / oldest apply to orders and messages (they have a time); stock and costs keep their own order.
        const sort = TIMED_KINDS.includes(kind) && opt.sort !== 'kind' ? opt.sort : SORTS[kind][0];
        return run(kind, { q: opt.q, sort, pill: opt.pill === 'all' ? 'all' : pill, category: '', limit: PAGE_SIZE, offset: 0 });
      })
    );
    const raw = { counts };
    KINDS.forEach((kind, i) => { raw[kind] = results[i].rows; });
    const shaped = shapeToday(raw);
    return { ...shaped, items: opt.sort === 'kind' ? shaped.items : mixByTime(shaped.items, opt.sort), list: { filter: 'all', total: null, page: 1, pages: 1, pageSize: PAGE_SIZE }, categories: [] };
  }

  // STEP 2b: one kind. Search, sort, pill, category and the page all apply.
  const kind = opt.filter;
  const at = (page) => run(kind, {
    q: opt.q, sort: opt.sort || SORTS[kind][0], pill: opt.pill, category: opt.category, limit: PAGE_SIZE, offset: (page - 1) * PAGE_SIZE,
  });

  let page = opt.page;
  let result = await at(page);
  // A page past the end (an old bookmark, or the list got shorter) moves to the last page that exists.
  if (result.rows.length === 0 && page > 1) {
    const firstPage = await at(1);
    const total = firstPage.rows[0]?.total ?? 0;
    page = Math.min(page, Math.max(1, Math.ceil(total / PAGE_SIZE)));
    result = page === 1 ? firstPage : await at(page);
  }
  const total = result.rows[0]?.total ?? 0;

  const raw = { counts, pack: [], reply: [], low: [], cost: [] };
  raw[kind] = result.rows;
  const categories = ['pack', 'low', 'cost'].includes(kind) ? await readCategories(db, kind) : [];

  return {
    ...shapeToday(raw),
    list: { filter: kind, total, page, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)), pageSize: PAGE_SIZE },
    categories,
  };
}
