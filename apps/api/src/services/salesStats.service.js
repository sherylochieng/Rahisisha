// =============================================================================
// FILE: apps/api/src/services/salesStats.service.js   (Week 30 Day 5, Overview and Sales)
// =============================================================================
//
// RELATED FILES
//   Guide:    apps/api/docs/src/services/salesStats.service.md
//   Imports:  apps/api/src/services/salesPeriods.js (PERIOD_SQL: the window of each period)
//   Used by:  apps/api/src/controllers/sales.controller.js (GET /v1/sales),
//             apps/api/src/controllers/dashboard.controller.js (the Overview numbers)
//   Reads:    orders, order_items, customers, conversations, messages, products, brand_profiles
//             (tables in sql/SCHEMA.sql; every table has row level security)
//   Tested:   apps/api/tests/sales.happy-path.test.js, apps/api/tests/dashboard.overview.test.js,
//             apps/api/tests/isolation/sales.cross-tenant.test.js
//
// UPDATE (Week 31 Day 1, Sales page): readSales also understands period 'all' (All time): the totals, best sellers and the
//   comparison cover every counted order, the bars show the last 30 days. Added, nothing removed.
//
// WHY THIS FILE EXISTS: the owner's Overview and Sales pages need the same numbers (sales, orders, best sellers,
//   customers). This file counts them once, so the two pages can never disagree.
// WHY IMPORTANT / DANGER: money. If an unpaid or cancelled order were counted, the owner would think she earned money
//   she did not. COUNTED_STATUSES is the one list that decides what counts, and the tests prove an unpaid and a
//   cancelled order stay out.
// WHAT IT SOLVES: "How much did I sell this week, and what sold best?" for Amina's Boutique.
// SYSTEM DESIGN: service layer. Flow:
//   Owner browser -> Next.js page -> serverGet -> /v1/sales or /v1/dashboard -> controller -> salesStats.service ->
//   req.db (this shop's connection) -> Postgres with row level security.
//   In: a database handle `db` (always req.db) and a period word. Out: plain objects, money in whole cents.
//   Never: use a global pool (it would skip row level security), or put a caller's text into SQL.
//   Scale: every query is limited to one shop by RLS and to a date window; 10,000 shops each read only their own rows
//   (indexes orders_tenant_created_idx and order_items_order_idx).
// SYSTEM DESIGN PRINCIPLE: single source of truth (COUNTED_STATUSES), DRY (the dashboard calls readSales), defence in
//   depth (RLS + req.db), functional core (period rules in salesPeriods.js).
// RULES
//   1. Sales = orders in paid, packed, sent or delivered. Not 'created' (unpaid), not 'cancelled'.
//   2. A sale belongs to the Nairobi day of the order's created_at.
//   3. Money is whole cents. Divide by 100 only when displaying.
//   4. Best sellers are grouped by the product name saved on the order (the name at the time of sale).
//   5. Delivery fees are not in total_cents, so they are not counted as sales.
// PRACTICAL EXAMPLE: readSales(db, '7d') -> { period:'7d', salesCents, orders, averageCents, previousSalesCents,
//   days:[{ day:'2026-12-03', salesCents, orders }...7 of them], bestSellers:[{ name, sold, salesCents }] }.
// DECISIONS
//   - created_at is used as the sale time because the app stores no separate paid_at. An order is created when the
//     shopper starts paying, and almost always paid within minutes. Revisit if orders can wait days before payment.
//   - "Customers" means people with at least one counted order, so a WhatsApp chat that never bought is not a customer.
//   - "Waiting for a reply" = open conversations whose last message came from the customer. There is no read marker
//     yet, so this is more honest than an "unread" count.
// WHERE USED: sales.controller.js, dashboard.controller.js.
// TRADEOFFS: several small queries (clear, each easy to test) instead of one giant one. Fine for one shop's data;
//   if a shop ever has millions of orders, add a summary table.
// HOW TO USE
//   import { readSales, readOverview } from '../services/salesStats.service.js';
//   const sales = await readSales(req.db, '30d');
//   const overview = await readOverview(req.db);
// REUSE IN FUTURE PROJECTS: (a) salon booking app: COUNTED_STATUSES = confirmed and completed bookings, best sellers =
//   best services. (b) farm marketplace: best sellers = best crops. Change table and column names and the status list.
// WHEN SOMETHING GOES WRONG
//   - Today's sales are 0 but orders exist: the orders are status 'created' (unpaid). That is correct.
//   - Numbers are a day out: the Nairobi time zone in salesPeriods.js.
//   - "permission denied" or empty results in a script: you used the wrong connection; always pass req.db.
// =============================================================================

// EXPLAINED PIECE BY PIECE
//   COUNTED_STATUSES = which orders count as money in.
//   readSales        = totals, a number per day, and the best sellers for one period.
//   readSlowSellers  = (Week 30 Day 5, Selling slowly) the five live products that sold least in one period, 0 sold first.
//   readCustomers    = how many customers, new this week, bought again.
//   readWaitingReplies, readOrdersWaiting, readNotSelling, readShopFlags = the small counts on the Overview.
//   readOverview     = gathers everything the Overview page needs.

import { PERIOD_SQL } from './salesPeriods.js';

// The order statuses that are real money. Passed to SQL as a parameter ($1), never pasted in.
// Real life: only orders the shopper has paid for go in the till total.
export const COUNTED_STATUSES = ['paid', 'packed', 'sent', 'delivered'];

// localDate(column): turns a stored time into the Nairobi calendar day. Real life: which day on the wall calendar.
const localDate = (column) => `(${column} AT TIME ZONE 'Africa/Nairobi')::date`;

// readSales(db, period): the whole Sales page in one object, for one period word that is ALREADY checked.
//   db = req.db. period = 'today' | '7d' | '30d' | 'month'.
// Real life: the owner taps "Last 7 days".
export async function readSales(db, period) {
  const { start, days } = PERIOD_SQL[period];

  // The window as a tiny table with one row: s = first day, d = number of days.
  const windowCte = `WITH w AS (SELECT ${start} AS s, (${days})::int AS d)`;

  // ONE ROW PER DAY, zero-filled. generate_series makes every day of the window, then each day gets its orders (or none).
  // Real life: a calendar with every day printed, even the days nothing sold.
  // (Week 31 Day 1, Sales page) All time: the totals cover every day since the first sale, but the bars would be hundreds of
  // columns wide, so they show only the last 30 days (the same as the 30d tab). Real life: the owner sees her lifetime total
  // and the shape of the last month beside it.
  const barWindow = period === 'all' ? PERIOD_SQL['30d'] : { start, days };
  const barCte = `WITH w AS (SELECT ${barWindow.start} AS s, (${barWindow.days})::int AS d)`;

  const perDay = await db.query(
    `${barCte}
     SELECT to_char(g.day, 'YYYY-MM-DD') AS day,
            COALESCE(SUM(o.total_cents), 0)::bigint AS cents,
            COUNT(o.id)::int AS orders
       FROM w
      CROSS JOIN generate_series(w.s, w.s + (w.d - 1), interval '1 day') AS g(day)
       LEFT JOIN orders o
              ON ${localDate('o.created_at')} = g.day::date
             AND o.status = ANY($1::text[])
      GROUP BY g.day
      ORDER BY g.day`,
    [COUNTED_STATUSES]
  );

  // THE PERIOD BEFORE, same length, ending the day before the window starts. Used for "+12% compared with before".
  // Real life: this week against last week.
  const before = await db.query(
    `${windowCte}
     SELECT COALESCE(SUM(o.total_cents), 0)::bigint AS cents
       FROM w, orders o
      WHERE o.status = ANY($1::text[])
        AND ${localDate('o.created_at')} >= w.s - w.d
        AND ${localDate('o.created_at')} <  w.s`,
    [COUNTED_STATUSES]
  );

  // BEST SELLERS: the five products with the most items sold in the window.
  // Ties are broken by money, then by name, so the order is always the same.
  // Real life: the shelf signs "Top 5".
  const best = await db.query(
    `${windowCte}
     SELECT oi.product_name AS name,
            SUM(oi.quantity)::int AS sold,
            SUM(oi.quantity::bigint * oi.unit_price_cents)::bigint AS cents
       FROM w
      CROSS JOIN order_items oi
       JOIN orders o ON o.id = oi.order_id
      WHERE o.status = ANY($1::text[])
        AND ${localDate('o.created_at')} >= w.s
        AND ${localDate('o.created_at')} <  w.s + w.d
      GROUP BY oi.product_name
      ORDER BY sold DESC, cents DESC, name
      LIMIT 5`,
    [COUNTED_STATUSES]
  );

  // Postgres returns bigint as text; turn money into plain numbers. The day stays a YYYY-MM-DD word.
  const daysList = perDay.rows.map((r) => ({
    // day is already text like '2026-12-03' (to_char in SQL). A JS Date here would shift by the server's time zone.
    day: r.day,
    salesCents: Number(r.cents),
    orders: r.orders,
  }));
  let salesCents = daysList.reduce((sum, d) => sum + d.salesCents, 0);
  let orders = daysList.reduce((sum, d) => sum + d.orders, 0);
  // (Week 31 Day 1) All time: the totals come from every counted order, not only the 30 bar days.
  if (period === 'all') {
    const totals = await db.query(
      `SELECT COALESCE(SUM(total_cents), 0)::bigint AS cents, COUNT(*)::int AS orders FROM orders WHERE status = ANY($1::text[])`,
      [COUNTED_STATUSES]
    );
    salesCents = Number(totals.rows[0].cents);
    orders = totals.rows[0].orders;
  }

  return {
    period,
    salesCents,
    orders,
    // average order = total / count, rounded to a whole cent; 0 when there were no orders (never divide by zero)
    averageCents: orders > 0 ? Math.round(salesCents / orders) : 0,
    previousSalesCents: Number(before.rows[0].cents),
    days: daysList,
    bestSellers: best.rows.map((r) => ({ name: r.name, sold: r.sold, salesCents: Number(r.cents) })),
  };
}

// readSlowSellers(db, period): the "Selling slowly" list on the Sales page. Up to five LIVE products (active, not deleted) with
//   the fewest items sold in the period, products that sold nothing first. Returns [{ id, name, sold }].
//   period = a word ALREADY checked by parsePeriod (it picks the window from PERIOD_SQL, never pasted from the caller).
// Why a product is matched to a sale: by the name saved on the order OR by one of the product's own sizes (the same rule as
//   readNotSelling, so the two lists agree). One order line can match only once, so nothing is counted twice.
// Why the id is returned: the web page links each row to that product's page.
// Drafts and archived products are left out on purpose: a draft is not on the shelf, so it cannot be "slow".
// The three "Sample:" products every new shop starts with (sku SAMPLE-1..3, see sampleData.service.js) are left out too:
//   they are placeholders, and telling a new owner that "Sample: Sugar 1kg" is not selling would only confuse her.
// Ties: same sold count, A to Z by name, so the list never jumps around between refreshes.
// Real life: the shelf items gathering dust, worst first: "Denim jacket 0 sold, Leather belt 0 sold, Socks 1 sold".
export async function readSlowSellers(db, period) {
  const { start, days } = PERIOD_SQL[period];
  const windowCte = `WITH w AS (SELECT ${start} AS s, (${days})::int AS d)`;
  const { rows } = await db.query(
    `${windowCte}
     SELECT p.id, p.name, COALESCE(s.sold, 0)::int AS sold
       FROM w
      CROSS JOIN products p
       LEFT JOIN LATERAL (
             SELECT SUM(oi.quantity) AS sold
               FROM order_items oi
               JOIN orders o ON o.id = oi.order_id
              WHERE o.status = ANY($1::text[])
                AND ${localDate('o.created_at')} >= w.s
                AND ${localDate('o.created_at')} <  w.s + w.d
                AND (oi.product_name = p.name
                     OR oi.variant_id IN (SELECT v.id FROM product_variants v WHERE v.product_id = p.id))
            ) s ON true
      WHERE p.deleted_at IS NULL
        AND p.status = 'active'
        AND COALESCE(p.sku, '') NOT LIKE 'SAMPLE-%'
      ORDER BY sold ASC, p.name
      LIMIT 5`,
    [COUNTED_STATUSES]
  );
  return rows.map((r) => ({ id: r.id, name: r.name, sold: r.sold }));
}

// readCustomers(db): people who have paid at least once, how many are new this week, how many came back.
// Real life: the owner's little black book of buyers.
export async function readCustomers(db) {
  const { rows } = await db.query(
    `WITH buyers AS (
       SELECT customer_id, COUNT(*) AS n, MIN(created_at) AS first_at
         FROM orders
        WHERE status = ANY($1::text[])
        GROUP BY customer_id
     )
     SELECT COUNT(*)::int AS total,
            COUNT(*) FILTER (WHERE first_at >= now() - interval '7 days')::int AS new_this_week,
            COUNT(*) FILTER (WHERE n >= 2)::int AS bought_again
       FROM buyers`,
    [COUNTED_STATUSES]
  );
  return { total: rows[0].total, newThisWeek: rows[0].new_this_week, boughtAgain: rows[0].bought_again };
}

// readOrdersWaiting(db): paid orders the owner has not packed yet. Real life: parcels still on the table.
export async function readOrdersWaiting(db) {
  const { rows } = await db.query(`SELECT COUNT(*)::int AS n FROM orders WHERE status = 'paid'`);
  return rows[0].n;
}

// readWaitingReplies(db): open chats where the customer spoke last. Real life: a customer at the counter nobody served.
export async function readWaitingReplies(db) {
  const { rows } = await db.query(
    `SELECT COUNT(*)::int AS n
       FROM conversations c
      WHERE c.status = 'open'
        AND (SELECT m.direction FROM messages m
              WHERE m.conversation_id = c.id
              ORDER BY m.created_at DESC LIMIT 1) = 'inbound'`
  );
  return rows[0].n;
}

// readNotSelling(db): live products with no counted sale in 30 days (matched by the saved name or the product's sizes).
//   (Week 30 Day 5) The starter "Sample:" products (sku SAMPLE-n) are not counted, so a brand new shop is not told that
//   its three placeholders are not selling. Same rule as readSlowSellers, so the two lists agree.
// Real life: the shelf items gathering dust.
export async function readNotSelling(db) {
  const { rows } = await db.query(
    `SELECT COUNT(*)::int AS n
       FROM products p
      WHERE p.deleted_at IS NULL
        AND p.status = 'active'
        AND COALESCE(p.sku, '') NOT LIKE 'SAMPLE-%'
        AND NOT EXISTS (
          SELECT 1
            FROM order_items oi
            JOIN orders o ON o.id = oi.order_id
           WHERE o.status = ANY($1::text[])
             AND o.created_at >= now() - interval '30 days'
             AND (oi.product_name = p.name
                  OR oi.variant_id IN (SELECT v.id FROM product_variants v WHERE v.product_id = p.id))
        )`,
    [COUNTED_STATUSES]
  );
  return rows[0].n;
}

// readShopFlags(db): is the shop on the marketplace? A shop that has not saved its profile yet is "no".
// Real life: the sign on the door, "also in the big market".
export async function readShopFlags(db) {
  const { rows } = await db.query(`SELECT list_in_marketplace FROM brand_profiles LIMIT 1`);
  return { onMarketplace: rows.length > 0 && rows[0].list_in_marketplace === true };
}

// readOverview(db): everything the Overview page shows besides the old numbers (wallet, latest products, stock).
//   Today's card = readSales('today'), the chart = readSales('7d'), best sellers = from the 7 day answer.
// Real life: the morning report on one page.
export async function readOverview(db) {
  const [today, week, customers, ordersWaiting, waitingReplies, shop] = await Promise.all([
    readSales(db, 'today'),
    readSales(db, '7d'),
    readCustomers(db),
    readOrdersWaiting(db),
    readWaitingReplies(db),
    readShopFlags(db),
  ]);
  return {
    // today vs yesterday: the "period before" of a 1 day window is yesterday
    salesToday: { salesCents: today.salesCents, orders: today.orders, yesterdayCents: today.previousSalesCents },
    week: { salesCents: week.salesCents, orders: week.orders, days: week.days },
    bestSellers: week.bestSellers,
    customers,
    ordersWaiting,
    waitingReplies,
    shop,
  };
}
