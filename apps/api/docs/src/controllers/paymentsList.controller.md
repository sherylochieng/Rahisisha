# **paymentsList.controller.js** (guide)


**FILE:** `apps/api/src/controllers/paymentsList.controller.js`


## RELATED FILES
- [apps/api/src/controllers/paymentsList.controller.js](../../../src/controllers/paymentsList.controller.js) (the code this guide explains)
- [apps/api/docs/src/controllers/paymentsList.controller.md](paymentsList.controller.md): its own guide
- [apps/api/src/services/manualPaymentParams.js](../../../src/services/manualPaymentParams.js): parsePaymentsFilter checks method, confirmedBy and limit
- [apps/api/src/utils/keysetCursor.js](../../../src/utils/keysetCursor.js): the bookmark used for "load more"
- [apps/api/src/routes/payments.routes.js](../../../src/routes/payments.routes.js): GET /v1/payments
- [apps/api/src/controllers/wallet.controller.js](../../../src/controllers/wallet.controller.js): the older wallet entries list this page will replace when Wallet is folded into Payments
- [sql/migrations/045_how_customers_buy.sql](../../../../../sql/migrations/045_how_customers_buy.sql): paid_method, paid_confirmed_by, mpesa_code
- [apps/api/tests/manualPayment.happy-path.test.js](../../../tests/manualPayment.happy-path.test.js): tests it

## WHY THIS FILE EXISTS
The Payments page must show every paid order with HOW it was paid (M-Pesa prompt, till, paybill, number) and WHO confirmed it ("Confirmed by M-Pesa" or "Confirmed by you"), and let the owner filter by method. The wallet entries list only knows M-Pesa money; this list reads the orders themselves, so manual payments appear too.

## WHY IMPORTANT
An owner who marks payments by hand needs to see them, tell them apart from M-Pesa-confirmed ones, and total them. Mixing the two silently would hide the trust difference.

## DANGER
If a paid order with NULL paid_method (every order before migration 045) were dropped from the list, the owner's old sales would vanish from Payments. The query reads NULL as 'stk' / 'mpesa' on purpose.

## WHAT IT SOLVES
Real life: Zawadi opens Payments, taps "Till". She sees only the orders paid to her till, each labelled "Confirmed by you", and a total for the filter.

## SYSTEM DESIGN
Architecture: layered, read-only. Layer: controller (one SELECT). Flow: web -> GET /v1/payments?method=till -> guards -> [this controller] -> Postgres (row-level security: this shop only).
In: query method, confirmedBy, limit, cursor. Out: { data:[...], nextCursor, totals:{count, totalCents}, error:null }. Must never: write, or reveal another shop's orders.
Scale: indexed by tenant and created_at; keyset paging keeps page 100 as cheap as page 1.
Position: beside salesStats and wallet; it is the future home of the Wallet page.

## SYSTEM DESIGN PRINCIPLE
Single source of truth (the order carries its own payment facts), keyset pagination, read old rows as the old behaviour (COALESCE).

## RULES
Only orders that are paid, packed, sent or delivered appear. method and confirmedBy are optional filters. NULL columns read as stk and mpesa. The M-Pesa code shown is the owner's typed code, else the M-Pesa receipt of the paid attempt.

## WHY IT IS USED
The Payments page, its method chips, and tests.

## PRACTICAL EXAMPLE
GET /v1/payments?method=till -> { data:[{ orderId, orderRef, customerName, amountCents, method:'till', confirmedBy:'owner', code:'QWE12ABCD3', paidAt }], nextCursor:null, totals:{ count:1, totalCents:250000 } }

## DECISIONS
Read the orders table, not the wallet: wallet entries exist only for M-Pesa money, and the shop's own till money never passes through Rahisisha.
totals are for the whole filter, not just the page, so the header number does not change when "load more" is tapped.

## WHERE USED
routes/payments.routes.js.

## TRADEOFFS
Gain: one honest list. Cost: the wallet balance card is not here; it is folded in later with the Wallet decision.

## HOW TO USE
router.get('/', asyncHandler(listPayments));   // mounted at /v1/payments

## REUSE IN FUTURE PROJECTS
1. School fee tracker: list received fees by channel (M-Pesa, bank, cash) and confirmed by (system, bursar). 2. Farm marketplace: payments by channel. Change the method words.
First test to run: the method filter test.

## WHEN SOMETHING GOES WRONG
Symptom: 400 on method. Cause: unknown word. Fix: use all, stk, till, paybill or send.
Symptom: old sales missing. Cause: someone removed the COALESCE. Fix: restore it.

## EXPLAINED PIECE BY PIECE
PIECE 1 read the filters  PIECE 2 read the bookmark  PIECE 3 the SELECT  PIECE 4 the totals  PIECE 5 shape the answer

## LINE BY LINE
Each block of code is quoted, followed by the explanation written above it in the file.

```js
import { parsePaymentsFilter } from '../services/manualPaymentParams.js';
import { CURSOR_TS_SQL, decodeCursor, encodeCursor } from '../utils/keysetCursor.js';
import { orderRef } from '../services/manualPayment.service.js';
```
**In plain words:** (no comment above this piece; it continues the piece before it)

```js
const refuse = (res, message, details) =>
  res.status(400).json({ data: null, error: { code: 'validation', message, ...(details ? { details } : {}) } });
```
**In plain words:** (no comment above this piece; it continues the piece before it)

```js
const METHOD_SQL = "COALESCE(o.paid_method, 'stk')";
const BY_SQL = "COALESCE(o.paid_confirmed_by, 'mpesa')";
const PAID_SQL = "o.status IN ('paid','packed','sent','delivered')";
```
**In plain words:** The two readings of an old (NULL) order, written once and used in the SELECT and the filters.

```js
export async function listPayments(req, res) {
  const f = parsePaymentsFilter(req.query);
  if (!f.ok) return refuse(res, 'Request validation failed', f.details);
  const { method, confirmedBy, limit } = f.value;
```
**In plain words:**   // PIECE 1: the filters. Real life: the chips at the top of the Payments page.

```js
  let ts = null;
  let id = null;
  if (req.query.cursor) {
    const c = decodeCursor(String(req.query.cursor));
    if (!c) return refuse(res, 'Invalid cursor');
    ts = c.ts;
    id = c.id;
  }
```
**In plain words:**   // PIECE 2: the bookmark for "load more".

```js
  const { rows } = await req.db.query(
    `SELECT o.id, o.total_cents, o.created_at, o.paid_marked_at, o.updated_at,
            ${METHOD_SQL} AS method, ${BY_SQL} AS confirmed_by,
            COALESCE(o.mpesa_code,
                     (SELECT pa.mpesa_reference FROM payment_attempts pa
                       WHERE pa.order_id = o.id AND pa.status = 'paid' ORDER BY pa.created_at DESC LIMIT 1)) AS code,
            c.name AS customer_name,
            ${CURSOR_TS_SQL('o.created_at')} AS cursor_ts
       FROM orders o
       LEFT JOIN customers c ON c.id = o.customer_id
      WHERE ${PAID_SQL}
        AND ($1::timestamptz IS NULL OR (o.created_at, o.id) < ($1::timestamptz, $2::uuid))
        AND ($4::text IS NULL OR ${METHOD_SQL} = $4)
        AND ($5::text IS NULL OR ${BY_SQL} = $5)
      ORDER BY o.created_at DESC, o.id DESC
      LIMIT $3`,
    [ts, id, limit + 1, method, confirmedBy],
  );
```
**In plain words:**   // PIECE 3: the page. $4 and $5 are the filters; NULL means "no filter".

```js
  const hasMore = rows.length > limit;
  const page = hasMore ? rows.slice(0, limit) : rows;
  const last = page[page.length - 1];
  const nextCursor = hasMore ? encodeCursor(last.cursor_ts, last.id) : null;
```
**In plain words:** (no comment above this piece; it continues the piece before it)

```js
  const { rows: tot } = await req.db.query(
    `SELECT count(*)::int AS n, COALESCE(sum(o.total_cents), 0) AS cents
       FROM orders o
      WHERE ${PAID_SQL}
        AND ($1::text IS NULL OR ${METHOD_SQL} = $1)
        AND ($2::text IS NULL OR ${BY_SQL} = $2)`,
    [method, confirmedBy],
  );
```
**In plain words:**   // PIECE 4: the totals for the whole filter (not only this page).

```js
  const data = page.map((r) => ({
    orderId: r.id,
    orderRef: orderRef(r.id),
    customerName: r.customer_name,
    amountCents: Number(r.total_cents),
    method: r.method,
    confirmedBy: r.confirmed_by,
    code: r.code ?? null,
    paidAt: r.paid_marked_at ?? r.updated_at,
    createdAt: r.created_at,
  }));
```
**In plain words:**   // PIECE 5: shape the answer for the page.

```js
  res.set('Cache-Control', 'no-store');
  res.json({ data, nextCursor, totals: { count: tot[0].n, totalCents: Number(tot[0].cents) }, error: null });
}
```
**In plain words:** (no comment above this piece; it continues the piece before it)


## If you only read this part
- **What it is:** The Payments page must show every paid order with HOW it was paid (M-Pesa prompt, till, paybill, number) and WHO confirmed it ("Confirmed by M-Pesa" or "Confirmed by you"), and let the owner filter by method. The wallet entries list only knows M-Pesa money; this list reads the orders themselves, so manual payments appear too.
- **What breaks without it:** An owner who marks payments by hand needs to see them, tell them apart from M-Pesa-confirmed ones, and total them. Mixing the two silently would hide the trust difference.
- **Danger:** If a paid order with NULL paid_method (every order before migration 045) were dropped from the list, the owner's old sales would vanish from Payments. The query reads NULL as 'stk' / 'mpesa' on purpose.
- **Rules:** Only orders that are paid, packed, sent or delivered appear. method and confirmedBy are optional filters. NULL columns read as stk and mpesa. The M-Pesa code shown is the owner's typed code, else the M-Pesa receipt of the paid attempt.
- **If something goes wrong:** Symptom: 400 on method. Cause: unknown word. Fix: use all, stk, till, paybill or send. Symptom: old sales missing. Cause: someone removed the COALESCE. Fix: restore it.

## Week 31 Day 4 update

Rows now carry `customerPhone` and `items` (name, label, quantity) so the Paid orders list can build a WhatsApp receipt. The paid-status rule is the shared PAID_ORDER_SQL, not a second copy. If a receipt shows no items, check the json_agg join on order_items.

## Week 31 Day 4 update (Reports and Payments search)

GET /v1/payments now understands a search word and a paid-day range, and its totals follow them.

**Line by line (new pieces only):**

- `const conditions = []; const values = []; const add = (v) => { values.push(v); return `$${values.length}`; }` : one list of rules and one list of values, so a placeholder number can never be wrong.
- `buildSearchClause(f.search, add)` : the same search rules as the Orders page (name, phone, ORD- number, M-Pesa code, amount).
- `PAID_AT_SQL = COALESCE(o.paid_marked_at, o.updated_at)` : the day money counted as paid, used for the from/to filter in Nairobi days (`localDate`).
- The page query and the totals query both read `conditions`, so "3 orders, KES 12,000 in total" always describes exactly what the filters show.

**Real life:** Amina searches 3500 with Last week days chosen and sees only paid orders of KES 3,500 from those days, with the total under the box.

**When something goes wrong:** Totals do not match the rows -> a condition was added to only one query. Search finds nothing -> compare with the Orders page; both use buildSearchClause.

**Nothing was removed:** every earlier section above is unchanged; only the lines named here were added or adjusted.
