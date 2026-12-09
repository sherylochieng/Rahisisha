# paymentsSummary.service.js

**FILE: apps/api/src/services/paymentsSummary.service.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [src/services/paymentsSummary.service.js](../../../src/services/paymentsSummary.service.js) : the code itself.
- [apps/api/docs/src/services/paymentsSummary.service.md](paymentsSummary.service.md) : its own guide
- [apps/api/src/controllers/paymentsSummary.controller.js](../../../src/controllers/paymentsSummary.controller.js) : GET /v1/payments/summary calls readPaymentsSummary
- [apps/api/src/controllers/dashboard.controller.js](../../../src/controllers/dashboard.controller.js) : calls readReceivedWeek and hasWalletLines for the Overview tile
- [apps/api/src/services/buying.service.js](../../../src/services/buying.service.js) : readBuying (what the owner saved) and hasMpesaKeys (automatic M-Pesa connected)
- [apps/api/src/utils/orderOwnerRules.js](../../../src/utils/orderOwnerRules.js) : PAID_ORDER_SQL and WAITING_PAYMENT_SQL (the one definition of "paid" and "waiting")
- [apps/api/tests/paymentsSummary.happy-path.test.js](../../../tests/paymentsSummary.happy-path.test.js) : tests every function here
- [apps/web/src/lib/paymentsView.js](../../../../web/src/lib/paymentsView.js) : turns this answer into words for the three cards

## WHY THIS FILE EXISTS

The Payments page and the Overview both need the same three facts: where customers pay, how much is waiting for the owner to
  confirm, and how much money was received this week. This file computes them once, so the two pages can never show different numbers.

## WHY IMPORTANT

"Money received" is the number an owner trusts to know whether the shop is earning. If the Overview and Payments disagreed, the owner
  would stop believing both.

## DANGER

1. Everything must run on req.db (locked to one shop). A query on a raw pool would add up other shops' money.
  2. "Paid" must use PAID_ORDER_SQL, never a copy. A cancelled order counted as received money would overstate earnings.
  3. The pay-to answer holds the shop's till or paybill. It may go to the signed-in OWNER only; it must never be added to a public route.

## WHAT IT SOLVES

Real life: Amina has a paybill 123456 (account "Zawadi"), two orders waiting for her to confirm (KES 4,720) and five paid orders this
  week (KES 12,300). One call returns all of it for the cards.

## SYSTEM DESIGN PRINCIPLE

Single source of truth (paid and waiting come from orderOwnerRules.js), DRY (the dashboard reuses these functions), least privilege (read only).

## SYSTEM DESIGN

Layer: service. Flow: Owner browser -> Payments page -> GET /v1/payments/summary -> controller -> [paymentsSummary.service] -> Postgres (RLS).
  In: req.db. Out: { payTo, waiting, received, hasWallet }. Must never: write anything, or return another shop's data.
  Scale: four small indexed counts per shop; 10,000 shops make 10,000 independent tiny queries, never one big one.

## RULES

1. payTo.state is one of till, paybill, send, auto, chat, none. 2. A saved till, paybill or number wins over automatic M-Pesa keys, the same
  rule the pay step uses. 3. Order now off means chat (nothing to pay to). 4. "This week" = today and the six days before, in Nairobi time,
  the same week the dashboard bars use. 5. The moment money was received is paid_marked_at (owner confirmed) or updated_at (automatic).

## WHY IT IS USED

The Payments controller calls readPaymentsSummary when the owner opens Payments; the dashboard controller calls readReceivedWeek and hasWalletLines when the Overview loads.
  Without this file each controller would write its own SQL for "paid" and "waiting", and the two pages would drift apart.

## PRACTICAL EXAMPLE

Amina opens Payments on Monday morning. The page asks GET /v1/payments/summary. This file answers { payTo: paybill 123456 / Zawadi, waiting: 2 orders KES 4,720,
  received: KES 12,300 from 5 orders, hasWallet: false }, and the three cards are drawn from that one answer.

## DECISIONS

One state word instead of three booleans, so the web card is a single switch on payTo.state. The week is Nairobi calendar days, not a
  rolling 168 hours, so it matches the bars on the Overview.

## WHERE USED

paymentsSummary.controller.js and dashboard.controller.js.

## TRADEOFFS

Gain: one definition of each number. Cost: the dashboard now makes two more small queries. Fine at this size; cache if it ever matters.

## HOW TO USE

const summary = await readPaymentsSummary(req.db);
  // { payTo: { state: 'paybill', number: '123456', account: 'Zawadi' }, waiting: { count: 2, totalCents: 472000 },
  //   received: { cents: 1230000, orders: 5 }, hasWallet: false }

## REUSE IN FUTURE PROJECTS

1. Salon booking app: swap orders for bookings; "waiting" = deposits not yet confirmed; "received" = deposits this week.
  2. School fee tracker: "waiting" = fees reported paid but not confirmed by the bursar; "received" = fees confirmed this week.
  Copy this file and its test; change the table and the status words. Specific to Rahisisha: till, paybill, send money, M-Pesa keys.

## WHEN SOMETHING GOES WRONG

Symptom: received is lower than the Paid orders list. Cause: the list has no week limit; compare dates. Symptom: payTo says none but the
  owner saved a till. Cause: Order now was switched off (state chat) or the save failed; read GET /v1/setup/buying.

## EXPLAINED PIECE BY PIECE

PIECE 1 readPayTo   PIECE 2 readWaiting   PIECE 3 readReceivedWeek   PIECE 4 hasWalletLines   PIECE 5 readPaymentsSummary

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import { readBuying, hasMpesaKeys } from './buying.service.js';
import { PAID_ORDER_SQL, WAITING_PAYMENT_SQL } from '../utils/orderOwnerRules.js';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
export async function readPayTo(db) {
  const buying = await readBuying(db);
  // Order now is off: customers order by chat or phone, so there is nothing to pay to on the website.
  if (!buying.checkout) return { state: 'chat' };
  // A saved till, paybill or number wins over automatic keys (the same rule the pay step uses).
  if (buying.pay) {
    return { state: buying.pay.kind, number: buying.pay.number, account: buying.pay.account ?? null };
  }
  if (await hasMpesaKeys(db)) return { state: 'auto' };
  return { state: 'none' };
}
```

PIECE 1: readPayTo(db) -> where customers pay, as one state word plus the details that state needs. Real life: paybill saved -> { state: 'paybill', number: '123456', account: 'Zawadi' }. Order now off -> { state: 'chat' }. Nothing saved and no automatic keys -> { state: 'none' }: the card says "Not set yet".

```js
export async function readWaiting(db) {
  const { rows } = await db.query(
    `SELECT count(*)::int AS n, COALESCE(sum(o.total_cents), 0) AS cents
       FROM orders o
      WHERE ${WAITING_PAYMENT_SQL}`,
  );
  return { count: rows[0].n, totalCents: Number(rows[0].cents) };
}
```

PIECE 2: readWaiting(db) -> orders waiting for the owner to confirm: how many and how much money. Real life: two orders, KES 1,220 and KES 3,500 -> { count: 2, totalCents: 472000 }.

```js
export async function readReceivedWeek(db) {
  const { rows } = await db.query(
    `SELECT count(*)::int AS n, COALESCE(sum(o.total_cents), 0) AS cents
       FROM orders o
      WHERE ${PAID_ORDER_SQL}
        AND COALESCE(o.paid_marked_at, o.updated_at) >=
            (date_trunc('day', now() AT TIME ZONE 'Africa/Nairobi') - interval '6 days') AT TIME ZONE 'Africa/Nairobi'`,
  );
  return { cents: Number(rows[0].cents), orders: rows[0].n };
}
```

PIECE 3: readReceivedWeek(db) -> money received in the last 7 Nairobi days (today and the six before). Real life: five paid orders this week totalling KES 12,300 -> { cents: 1230000, orders: 5 }. COALESCE(paid_marked_at, updated_at): an owner confirmation has its own time; an automatic payment uses the order's last update.

```js
export async function hasWalletLines(db) {
  const { rows } = await db.query('SELECT 1 FROM wallet_entries LIMIT 1');
  return rows.length > 0;
}
```

PIECE 4: hasWalletLines(db) -> true when the shop has any wallet entry at all. Real life: a shop that takes payment to its own till has none, so the Wallet view and tile stay hidden.

```js
export async function readPaymentsSummary(db) {
  const payTo = await readPayTo(db);
  const waiting = await readWaiting(db);
  const received = await readReceivedWeek(db);
  const hasWallet = await hasWalletLines(db);
  return { payTo, waiting, received, hasWallet };
}
```

PIECE 5: readPaymentsSummary(db) -> everything the Payments page cards need, in one answer. The four reads run ONE AFTER ANOTHER on purpose. req.db is a single database connection locked to this shop; starting several queries on it at the same moment is what makes pg print "client.query() when the client is already executing a query" and is removed in pg 9. Real life: one cashier serving four questions in turn, not four questions shouted at once.

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Symptom: received is lower than the Paid orders list. Cause: the list has no week limit; compare dates. Symptom: payTo says none but the
  owner saved a till. Cause: Order now was switched off (state chat) or the save failed; read GET /v1/setup/buying.

## If you only read this part

- **Why This File Exists:**   The Payments page and the Overview both need the same three facts: where customers pay, how much is waiting for the owner to   confirm, and how much money was received this week. This file computes them once, so the two pages can never show different numbers.
- **What It Solves:**   Real life: Amina has a paybill 123456 (account "Zawadi"), two orders waiting for her to confirm (KES 4,720) and five paid orders this   week (KES 12,300). One call returns all of it for the cards.
- **How To Use:**   const summary = await readPaymentsSummary(req.db);   // { payTo: { state: 'paybill', number: '123456', account: 'Zawadi' }, waiting: { count: 2, totalCents: 472000 },   //   received: { cents: 1230000, orders: 5 }, hasWallet: false }
