# unpaidReport.service.js

**FILE: apps/api/src/services/unpaidReport.service.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [src/services/unpaidReport.service.js](../../../src/services/unpaidReport.service.js) : the code itself.
- [apps/api/docs/src/services/unpaidReport.service.md](unpaidReport.service.md) : its own guide
- [apps/api/tests/reportsMoney.happy-path.test.js](../../../tests/reportsMoney.happy-path.test.js) : tested by (two shops)
- [apps/api/src/controllers/reportsMoney.controller.js](../../../src/controllers/reportsMoney.controller.js) : calls readUnpaidReport
- [apps/api/src/utils/orderOwnerRules.js](../../../src/utils/orderOwnerRules.js) : WAITING_PAYMENT_SQL, the one definition of "waiting for payment"
- [apps/api/src/services/paymentsSummary.service.js](../../../src/services/paymentsSummary.service.js) : the Payments card uses the same waiting rule, so the counts agree
- [apps/api/src/services/manualPayment.service.js](../../../src/services/manualPayment.service.js) : orderRef, the ORD-XXXXXXXX name shown on screen

## WHY THIS FILE EXISTS

An owner wants to know "who still owes me, and for how long?", oldest first, so the longest wait is chased first.

## WHY IMPORTANT

Unchased orders are money not collected. This is the list that turns "I think some people have not paid" into names and days.

## DANGER

1. A different "waiting" rule would make this list disagree with the Waiting tab and the card. 2. Sorting newest first hides the order that has waited longest.
  3. Returning every old order on a busy shop would be slow, so the list stops at 200.

## WHAT IT SOLVES

Real life: Wanjiru ordered KES 3,500 five days ago and said she paid. She is first on the list with "5 days", and Amina can confirm it or remind her.

## SYSTEM DESIGN PRINCIPLE

Single source of truth for "waiting" (WAITING_PAYMENT_SQL); days counted in Nairobi calendar days with the shared localDate.

## SYSTEM DESIGN

Architecture: service layer, read only, tenant-locked client. Flow: Reports page -> GET /v1/reports/unpaid -> controller -> [readUnpaidReport] -> Postgres (row level security).
  In: db. Out: { totals: { count, totalCents, oldestDays }, rows }. Must never: write, send messages, or know about HTTP.
  Scale: one query, capped at 200 rows, per shop.

## RULES

1. Waiting = WAITING_PAYMENT_SQL. 2. Oldest first by the time the customer was shown the pay details. 3. Days = Nairobi calendar days since then, never negative.
  4. Totals cover every waiting order, even if only 200 rows are returned.

## WHY IT IS USED

Called by the Unpaid orders report page and its CSV download.

## PRACTICAL EXAMPLE

const r = await readUnpaidReport(req.db); r.totals -> { count: 7, totalCents: 1240000, oldestDays: 5 }

## DECISIONS

Reminders are NOT sent by the server. The owner presses a WhatsApp link on the page and sends it from their own phone, like receipts.

## WHERE USED

reportsMoney.controller.js (getUnpaidReport).

## TRADEOFFS

Gain: always agrees with the Waiting tab. Cost: orders never shown the pay details do not appear (they are not "waiting"). Change this if you add a "no reply" status.

## HOW TO USE

const r = await readUnpaidReport(req.db); send r.

## REUSE IN FUTURE PROJECTS

1. A salon booking app: "Deposits not paid yet", oldest first. 2. A school fee tracker: "Fees outstanding" by days late. Swap the waiting rule and the words.
  Copy checklist: this file and the waiting rule; first test to run: reportsMoney.happy-path.test.js.

## WHEN SOMETHING GOES WRONG

Symptom: count differs from the Waiting card. Cause: another rule. Both must use WAITING_PAYMENT_SQL.
  Symptom: days look one off near midnight. Cause: not using the Nairobi day; check localDate.

## EXPLAINED PIECE BY PIECE

Piece 1 reads the totals for every waiting order. Piece 2 reads the oldest 200 rows. Piece 3 shapes the answer.

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import { WAITING_PAYMENT_SQL } from '../utils/orderOwnerRules.js';
import { localDate } from './orderLineSql.js';
import { orderRef } from './manualPayment.service.js';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
export const UNPAID_ROW_LIMIT = 200;
```

The most rows a report returns. Totals still cover every waiting order.

```js
const DAYS_WAITING_SQL = `GREATEST(0, (${localDate('now()')} - ${localDate('o.awaiting_payment_at')}))::int`;
```

Calendar days since the customer was shown the pay details, in Nairobi time, never below 0.

```js
export async function readUnpaidReport(db) {
  // PIECE 1: totals over every waiting order.
  const tot = await db.query(
    `SELECT count(*)::int AS n,
            COALESCE(sum(o.total_cents), 0)::bigint AS cents,
            COALESCE(max(${DAYS_WAITING_SQL}), 0)::int AS oldest
       FROM orders o
      WHERE ${WAITING_PAYMENT_SQL}`,
  );

  // PIECE 2: the oldest first, with who and how long.
  const { rows } = await db.query(
    `SELECT o.id, o.total_cents, o.awaiting_payment_at, o.customer_said_paid_at,
            c.name AS customer_name, c.phone AS customer_phone,
            ${DAYS_WAITING_SQL} AS days
       FROM orders o
       LEFT JOIN customers c ON c.id = o.customer_id
      WHERE ${WAITING_PAYMENT_SQL}
      ORDER BY o.awaiting_payment_at ASC, o.id ASC
      LIMIT ${UNPAID_ROW_LIMIT}`,
  );

  // PIECE 3: shape the answer.
  return {
    totals: { count: tot.rows[0].n, totalCents: Number(tot.rows[0].cents), oldestDays: tot.rows[0].oldest },
    rows: rows.map((r) => ({
      orderId: r.id,
      orderRef: orderRef(r.id),
      customerName: r.customer_name,
      customerPhone: r.customer_phone ?? null,
      amountCents: Number(r.total_cents),
      days: r.days,
      waitingSince: r.awaiting_payment_at,
      saidPaid: Boolean(r.customer_said_paid_at),
    })),
  };
}
```

readUnpaidReport(db). db MUST be the tenant-scoped connection (req.db).

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Symptom: count differs from the Waiting card. Cause: another rule. Both must use WAITING_PAYMENT_SQL.
  Symptom: days look one off near midnight. Cause: not using the Nairobi day; check localDate.

## If you only read this part

- **Why This File Exists:**   An owner wants to know "who still owes me, and for how long?", oldest first, so the longest wait is chased first.
- **What It Solves:**   Real life: Wanjiru ordered KES 3,500 five days ago and said she paid. She is first on the list with "5 days", and Amina can confirm it or remind her.
- **How To Use:**   const r = await readUnpaidReport(req.db); send r.
