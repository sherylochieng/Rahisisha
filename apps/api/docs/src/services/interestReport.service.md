# interestReport.service.js

**FILE: apps/api/src/services/interestReport.service.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [src/services/interestReport.service.js](../../../src/services/interestReport.service.js) : the code itself.
- [apps/api/docs/src/services/interestReport.service.md](interestReport.service.md) : its own guide
- [apps/api/src/controllers/reportsInterest.controller.js](../../../src/controllers/reportsInterest.controller.js) : the only caller
- [apps/api/src/services/reportRange.js](../../../src/services/reportRange.js) : the period words
- [apps/api/src/services/orderLineSql.js](../../../src/services/orderLineSql.js) : localDate (Nairobi day)
- [apps/api/src/utils/orderOwnerRules.js](../../../src/utils/orderOwnerRules.js) : WAITING_PAYMENT_SQL
- [apps/api/src/services/salesStats.service.js](../../../src/services/salesStats.service.js) : COUNTED_STATUSES
- [apps/api/tests/interest.happy-path.test.js](../../../tests/interest.happy-path.test.js) : tests it with two shops

## WHY THIS FILE EXISTS

Counts visits, WhatsApp taps, Call taps, products opened and orders placed in a period, by day, and ranks the products people asked about most.

## WHY IMPORTANT

It tells an owner whether people look, ask and buy, so she knows where to spend effort.

## DANGER

1. Days must be Nairobi days. 2. Orders count real checkouts only (paid, or waiting for payment), never abandoned baskets. 3. Must run on the shop-locked connection.

## WHAT IT SOLVES

Real life: in November: 312 visits, 41 WhatsApp taps, 12 Call taps, 9 orders. The black heels were asked about 14 times.

## SYSTEM DESIGN PRINCIPLE

Single source of truth for the Nairobi day (localDate) and for what counts as an order; read-only; row level security for isolation.

## SYSTEM DESIGN

Layer: service (read-only SQL). Flow: controller -> [readInterestReport] -> Postgres (RLS).
  In: db, { from, to }. Out: { totals, byDay, topProducts }. Must never: join or return anything personal.

## RULES

1. Events are counted by kind and Nairobi day. 2. Orders are counted by the day they were placed. 3. Top products: at most 5, by taps (WhatsApp plus Call), then views, then name; only products with a tap.

## WHY IT IS USED

Called by GET /v1/reports/interest.

## PRACTICAL EXAMPLE

readInterestReport(req.db, { from: "2026-11-01", to: "2026-11-30" })

## DECISIONS

Orders counted by created day (like the Sales page), so the funnel numbers sit on the same days as the visits.

## WHERE USED

See RELATED FILES.

## TRADEOFFS

Gain: three small queries, easy to check. Cost: a shop with millions of events would want a daily summary table; not needed yet.

## HOW TO USE

const data = await readInterestReport(req.db, { from, to });

## REUSE IN FUTURE PROJECTS

1. A salon booking app: count taps on Book and Call and the bookings made. 2. A farm produce marketplace: count taps on Contact farmer and orders. Copy the file, rename the event words.

## WHEN SOMETHING GOES WRONG

Symptom: orders look low. Cause: an order is still an abandoned basket (never shown payment details). Symptom: a visit counts on the wrong day near midnight. Cause: not the Nairobi day; check localDate.

## EXPLAINED PIECE BY PIECE

Piece 1 counts events. Piece 2 counts orders. Piece 3 ranks products. Piece 4 merges days and totals.

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import { localDate } from './orderLineSql.js';
import { COUNTED_STATUSES } from './salesStats.service.js';
import { WAITING_PAYMENT_SQL } from '../utils/orderOwnerRules.js';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
export async function readInterestReport(db, { from, to }) {
  // PIECE 1: events per Nairobi day and kind. Real life: 2026-11-04, whatsapp_tap, 6.
  const ev = await db.query(
    `SELECT ${localDate('created_at')}::text AS day, kind, count(*)::int AS n
       FROM shop_events
      WHERE ${localDate('created_at')} BETWEEN $1::date AND $2::date
      GROUP BY 1, 2`,
    [from, to],
  );

  // PIECE 2: orders placed per Nairobi day. A real checkout is paid, or waiting for payment; an abandoned basket is neither.
  const ord = await db.query(
    `SELECT ${localDate('o.created_at')}::text AS day, count(*)::int AS n
       FROM orders o
      WHERE (o.status = ANY($1::text[]) OR ${WAITING_PAYMENT_SQL})
        AND ${localDate('o.created_at')} BETWEEN $2::date AND $3::date
      GROUP BY 1`,
    [COUNTED_STATUSES, from, to],
  );

  // PIECE 3: the products people asked about most (taps), with how often they were opened. Only products that still exist.
  const top = await db.query(
    `SELECT p.id, p.name,
            count(*) FILTER (WHERE e.kind IN ('whatsapp_tap', 'call_tap'))::int AS taps,
            count(*) FILTER (WHERE e.kind = 'product_view')::int AS views
       FROM shop_events e
       JOIN products p ON p.id = e.product_id
      WHERE ${localDate('e.created_at')} BETWEEN $1::date AND $2::date
      GROUP BY p.id, p.name
     HAVING count(*) FILTER (WHERE e.kind IN ('whatsapp_tap', 'call_tap')) > 0
      ORDER BY taps DESC, views DESC, p.name ASC
      LIMIT 5`,
    [from, to],
  );

  // PIECE 4: merge into one row per day (newest first) and add the totals.
  const days = new Map();
  const row = (day) => {
    if (!days.has(day)) days.set(day, { day, visits: 0, whatsappTaps: 0, callTaps: 0, productViews: 0, orders: 0 });
    return days.get(day);
  };
  const field = { visit: 'visits', whatsapp_tap: 'whatsappTaps', call_tap: 'callTaps', product_view: 'productViews' };
  for (const r of ev.rows) row(r.day)[field[r.kind]] += r.n;
  for (const r of ord.rows) row(r.day).orders += r.n;
  const byDay = [...days.values()].sort((a, b) => (a.day < b.day ? 1 : -1));
  const sum = (k) => byDay.reduce((n, d) => n + d[k], 0);
  return {
    totals: { visits: sum('visits'), whatsappTaps: sum('whatsappTaps'), callTaps: sum('callTaps'), productViews: sum('productViews'), orders: sum('orders') },
    byDay,
    topProducts: top.rows.map((r) => ({ productId: r.id, name: r.name, taps: r.taps, views: r.views })),
  };
}
```

readInterestReport(db, { from, to }). db MUST be the tenant-scoped connection (req.db).

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Symptom: orders look low. Cause: an order is still an abandoned basket (never shown payment details). Symptom: a visit counts on the wrong day near midnight. Cause: not the Nairobi day; check localDate.

## If you only read this part

- **Why This File Exists:**   Counts visits, WhatsApp taps, Call taps, products opened and orders placed in a period, by day, and ranks the products people asked about most.
- **What It Solves:**   Real life: in November: 312 visits, 41 WhatsApp taps, 12 Call taps, 9 orders. The black heels were asked about 14 times.
- **How To Use:**   const data = await readInterestReport(req.db, { from, to });
