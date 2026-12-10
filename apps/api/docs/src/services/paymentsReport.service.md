# paymentsReport.service.js

**FILE: apps/api/src/services/paymentsReport.service.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [src/services/paymentsReport.service.js](../../../src/services/paymentsReport.service.js) : the code itself.
- [apps/api/docs/src/services/paymentsReport.service.md](paymentsReport.service.md) : its own guide
- [apps/api/tests/reportsMoney.happy-path.test.js](../../../tests/reportsMoney.happy-path.test.js) : tested by (two shops)
- [apps/api/src/controllers/reportsMoney.controller.js](../../../src/controllers/reportsMoney.controller.js) : calls readPaymentsReport and turns it into JSON or a CSV file
- [apps/api/src/services/reportRange.js](../../../src/services/reportRange.js) : makes the { from, to } days this file receives
- [apps/api/src/utils/orderOwnerRules.js](../../../src/utils/orderOwnerRules.js) : PAID_ORDER_SQL, the one definition of a paid order
- [apps/api/src/services/orderLineSql.js](../../../src/services/orderLineSql.js) : localDate, the one Nairobi-day expression
- [apps/api/src/controllers/paymentsList.controller.js](../../../src/controllers/paymentsList.controller.js) : the Payments list: same paid rule and same paid-time rule, so the numbers agree

## WHY THIS FILE EXISTS

An owner asks "how much did I receive in November, and which days and ways of paying brought it?". This answers it from the orders.

## WHY IMPORTANT

It is the number an owner may show an accountant or a bank. It must agree with the Payments page to the shilling.

## DANGER

1. A second definition of "paid" would make this report disagree with Payments. 2. Using the created time instead of the paid time would put an order confirmed on Monday into last week.
  3. Running two queries at once on the shop's database connection breaks it, so they run one after the other.

## WHAT IT SOLVES

Real life: Amina picks This month. She sees KES 84,300 from 46 orders, KES 11,200 on Tuesday, and that KES 60,000 came by Till and the rest by Send money.

## SYSTEM DESIGN PRINCIPLE

Single source of truth (PAID_ORDER_SQL, localDate, the same paid-time rule as Payments), least privilege (tenant-locked client), parameterised queries.

## SYSTEM DESIGN

Architecture: service layer, read only, on the tenant-locked client (req.db). Flow: Reports page -> GET /v1/reports/payments -> controller -> [readPaymentsReport] -> Postgres (row level security).
  In: db and { from, to }. Out: { totals, byDay, byMethod }. Must never: read req, build HTTP replies, or write.
  Scale: two grouped queries over one shop's paid orders inside a range of at most 366 days; 10,000 shops each see only their own rows.

## RULES

1. Paid = PAID_ORDER_SQL. 2. The day is the Nairobi day of the paid time (confirmation time, else last update). 3. Money is whole shillings in cents. 4. Days newest first.
  5. Average order = total divided by orders, rounded, and 0 when there are no orders.

## WHY IT IS USED

Called by the Payments report page and its CSV download.

## PRACTICAL EXAMPLE

const r = await readPaymentsReport(req.db, { from: '2026-12-01', to: '2026-12-09' });
  r.totals -> { cents: 8430000, orders: 46, averageCents: 183261 }

## DECISIONS

Group by the day in SQL and add the totals up in JavaScript from those days: one fewer query, and the totals can never disagree with the rows.

## WHERE USED

reportsMoney.controller.js (getPaymentsReport).

## TRADEOFFS

Gain: simple and consistent. Cost: the paid time of old automatic payments is the order's last update, which is close but not exact. Change it if an exact paid time is stored later.

## HOW TO USE

1. Parse the range with parseReportRange. 2. await readPaymentsReport(req.db, range). 3. Send the result.

## REUSE IN FUTURE PROJECTS

1. A salon booking app: "Takings by day and by payment type". Swap PAID_ORDER_SQL for completed bookings. 2. A school fee tracker: "Fees received by day and by method".
  Copy checklist: this file, reportRange.js, the paid-rule constant; first test to run: reportsMoney.happy-path.test.js.

## WHEN SOMETHING GOES WRONG

Symptom: the total is different from the Payments page. Cause: a different paid rule or time. Look at PAID_AT_SQL here and in paymentsList.controller.js; they must match.
  Symptom: a day is missing. Cause: no paid orders that Nairobi day, which is normal.

## EXPLAINED PIECE BY PIECE

Piece 1 groups paid orders by day. Piece 2 groups them by how they were paid. Piece 3 adds up the totals and shapes the answer.

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import { PAID_ORDER_SQL } from '../utils/orderOwnerRules.js';
import { localDate } from './orderLineSql.js';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
const PAID_AT_SQL = 'COALESCE(o.paid_marked_at, o.updated_at)';
```

The moment an order counts as paid. Same rule as the Payments list (paymentsList.controller.js).

```js
const METHOD_SQL = "COALESCE(o.paid_method, 'stk')";
```

How the customer paid. Orders paid before this was recorded count as automatic M-Pesa ('stk'), as on the Payments list.

```js
export async function readPaymentsReport(db, { from, to }) {
  // PIECE 1: one row per Nairobi day with the number of orders and the money.
  // Real life: Tue 8 Dec, 6 orders, KES 11,200.
  const days = await db.query(
    `SELECT to_char(${localDate(PAID_AT_SQL)}, 'YYYY-MM-DD') AS day,
            count(*)::int AS orders,
            COALESCE(sum(o.total_cents), 0)::bigint AS cents
       FROM orders o
      WHERE ${PAID_ORDER_SQL}
        AND ${localDate(PAID_AT_SQL)} BETWEEN $1::date AND $2::date
      GROUP BY 1
      ORDER BY 1 DESC`,
    [from, to],
  );

  // PIECE 2: one row per way of paying (stk, till, paybill, send).
  // Real life: till, 30 orders, KES 60,000.
  const methods = await db.query(
    `SELECT ${METHOD_SQL} AS method,
            count(*)::int AS orders,
            COALESCE(sum(o.total_cents), 0)::bigint AS cents
       FROM orders o
      WHERE ${PAID_ORDER_SQL}
        AND ${localDate(PAID_AT_SQL)} BETWEEN $1::date AND $2::date
      GROUP BY 1
      ORDER BY 3 DESC`,
    [from, to],
  );

  // PIECE 3: totals come from the day rows, so they can never disagree with them.
  const byDay = days.rows.map((r) => ({ day: r.day, orders: r.orders, cents: Number(r.cents) }));
  const orders = byDay.reduce((n, d) => n + d.orders, 0);
  const cents = byDay.reduce((n, d) => n + d.cents, 0);
  return {
    totals: { cents, orders, averageCents: orders > 0 ? Math.round(cents / orders) : 0 },
    byDay,
    byMethod: methods.rows.map((r) => ({ method: r.method, orders: r.orders, cents: Number(r.cents) })),
  };
}
```

readPaymentsReport(db, { from, to }). db MUST be the tenant-scoped connection (req.db).

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Symptom: the total is different from the Payments page. Cause: a different paid rule or time. Look at PAID_AT_SQL here and in paymentsList.controller.js; they must match.
  Symptom: a day is missing. Cause: no paid orders that Nairobi day, which is normal.

## If you only read this part

- **Why This File Exists:**   An owner asks "how much did I receive in November, and which days and ways of paying brought it?". This answers it from the orders.
- **What It Solves:**   Real life: Amina picks This month. She sees KES 84,300 from 46 orders, KES 11,200 on Tuesday, and that KES 60,000 came by Till and the rest by Send money.
- **How To Use:**   1. Parse the range with parseReportRange. 2. await readPaymentsReport(req.db, range). 3. Send the result.
