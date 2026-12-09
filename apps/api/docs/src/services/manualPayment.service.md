# **manualPayment.service.js** (guide)


**FILE:** `apps/api/src/services/manualPayment.service.js`


## RELATED FILES
- [apps/api/src/services/manualPayment.service.js](../../../src/services/manualPayment.service.js) (the code this guide explains)
- [apps/api/docs/src/services/manualPayment.service.md](manualPayment.service.md): its own guide
- [apps/api/src/services/orderPayment.service.js](../../../src/services/orderPayment.service.js): markOrderPaid: the ONE place an order becomes paid (this file calls it)
- [apps/api/src/services/manualPaymentParams.js](../../../src/services/manualPaymentParams.js): checks the optional M-Pesa code before it gets here
- [apps/api/src/controllers/checkout.controller.js](../../../src/controllers/checkout.controller.js): payCheckoutOrder calls showPayTo; the "I have paid" doorway calls saidPaid
- [apps/api/src/controllers/ownerPayment.controller.js](../../../src/controllers/ownerPayment.controller.js): the owner's Mark as paid calls markPaidByOwner
- [apps/api/src/services/buying.service.js](../../../src/services/buying.service.js): keeps the shop's pay details that showPayTo reads
- [sql/migrations/045_how_customers_buy.sql](../../../../../sql/migrations/045_how_customers_buy.sql): the order columns written here
- apps/api/tests/manualPayment.happy-path.test.js, apps/api/tests/isolation/manualPayment.cross-tenant.test.js  tests

## WHY THIS FILE EXISTS
A shop without M-Pesa keys is paid by hand: the customer sends money to the shop's own till, paybill or number, and the owner confirms it. Three small jobs belong together: SHOW the customer where to pay (and start "waiting for payment"), NOTE that the customer says they paid, and let the owner MARK AS PAID.

## WHY IMPORTANT
This is how money is recorded for shops with no automatic M-Pesa. If marking paid is not done through markOrderPaid, stock is never taken and the order cannot be packed. If "waiting" is set too early, abandoned baskets would flood the owner's waiting list.

## DANGER
1. markPaidByOwner must call markOrderPaid (never its own UPDATE of status): the stock rule lives there once.
2. showPayTo must return ONLY this order's amount and this shop's pay details; never another shop's.
3. Manual payments are trust-based: nothing proves the money arrived. That is why they are labelled "Confirmed by you" and the optional code is stored.
4. Run inside the shop-locked req.db only.

## WHAT IT SOLVES
Real life: Wanjiru orders a dress for KES 2,500 from Zawadi (no keys). She sees "Pay to till 5123456, KES 2,500, order ORD-1A2B3C4D", pays, taps "I have paid". Zawadi sees the order under Waiting for payment, checks her M-Pesa message, taps Mark as paid with code QWE12ABCD3. The order becomes Paid and shows "Confirmed by you".

## SYSTEM DESIGN
Architecture: layered with one shared money rule (markOrderPaid). Layer: service.
Flow: Shopper -> POST .../orders/:id/pay -> checkout.controller -> [showPayTo] -> "Pay to" card.
      Shopper -> POST .../orders/:id/said-paid -> [saidPaid].
      Owner -> POST /v1/orders/:id/mark-paid -> ownerPayment.controller -> [markPaidByOwner] -> markOrderPaid -> orders + stock.
In: shop-locked db, order id, small checked values. Out: plain results or { ok:false, code }. Must never: log secrets, update another shop's order, change status without markOrderPaid.
Dependants: checkout.controller, ownerPayment.controller, tests. A changed result shape changes both controllers.
Scale and safety: each call touches one order row. Two taps on Mark as paid at once: the UPDATE ... WHERE status = 'created' lets exactly one win, the other gets 409 (idempotent).
Position: the manual twin of the M-Pesa callback path (mpesa.callback.controller.js).

## SYSTEM DESIGN PRINCIPLE
Single source of truth (markOrderPaid), idempotency (a second Mark as paid is refused cleanly), least privilege (the shopper gets only the pay details of the order they hold), audit trail (who and when are stored).

## RULES
1. "Waiting for payment" starts only when the customer is shown the Pay to card (awaiting_payment_at), never at basket time.
2. The Pay to card is shown only when the shop has manual pay details.
3. Only an order still 'created' can be marked paid; otherwise 409 (already paid or cancelled).
4. Marking paid records who (user id), when, and the optional code, and the method (the shop's till/paybill/send kind).

## WHY IT IS USED
Without it a shop with no M-Pesa keys has a dead end at payment (before this file the customer saw "This shop has not set up M-Pesa yet").

## PRACTICAL EXAMPLE
const r = await markPaidByOwner(req.db, { orderId, userId: req.userId, code: 'QWE12ABCD3' });
r -> { ok: true, short: [] }   or   { ok: false, code: 'not_found' | 'not_payable' }

## DECISIONS
Keep the order 'created' while waiting (a status 'waiting' would change a state machine many files know). "Waiting" is awaiting_payment_at plus status 'created'.
Use the shop's pay kind as paid_method: the Payments page can filter "Till" or "Paybill" without asking the owner again.

## WHERE USED
checkout.controller.js, ownerPayment.controller.js.

## TRADEOFFS
Gain: small, safe, reuses the stock rule. Cost: no proof of payment. Change when automatic M-Pesa keys exist for the shop (the STK path then confirms it).

## HOW TO USE
const card = await showPayTo(req.db, orderId);          // -> { payTo, amountCents, orderRef, shopName } | null
await saidPaid(req.db, orderId);                         // -> true | false
const r = await markPaidByOwner(req.db, { orderId, userId, code });

## REUSE IN FUTURE PROJECTS
1. School fee tracker: parents pay the school's paybill; the bursar marks the fee paid. Rename order to invoice; keep the same three jobs.
2. Farm produce marketplace: the buyer pays the farmer's number; the farmer confirms. Same code.
Specific to Rahisisha: till/paybill/send, the ORD- reference. General: show-pay-details, claim-paid, owner-confirms.
Copy checklist: this file, the migration columns, markOrderPaid, the two controllers. First test: manualPayment.happy-path.test.js.

## WHEN SOMETHING GOES WRONG
Symptom: the owner taps Mark as paid and gets 409. Cause: already paid (or cancelled). Fix: refresh the page.
Symptom: the customer sees no Pay to card. Cause: shop has no manual pay details. Fix: owner saves a till in How customers buy.
Symptom: stock did not drop after Mark as paid. Cause: the hold expired and stock was short; the returned `short` lists it. Fix: check inventory_movements for the order.

## EXPLAINED PIECE BY PIECE
PIECE 1 orderRef  PIECE 2 showPayTo  PIECE 3 saidPaid  PIECE 4 markPaidByOwner

## LINE BY LINE
Each block of code is quoted, followed by the explanation written above it in the file.

```js
import { markOrderPaid } from './orderPayment.service.js';
```
**In plain words:** (no comment above this piece; it continues the piece before it)

```js
export function orderRef(orderId) {
  return `ORD-${String(orderId).replace(/-/g, '').slice(0, 8).toUpperCase()}`;
}
```
**In plain words:** PIECE 1: orderRef(id) -> "ORD-1A2B3C4D". Same text the M-Pesa prompt uses as its account reference, so the owner sees one reference everywhere.

```js
export async function showPayTo(db, orderId) {
  const { rows } = await db.query(
    `SELECT o.id, o.total_cents, o.delivery_fee_cents,
            b.pay_kind, b.pay_number, b.pay_account, t.name AS shop_name
       FROM orders o
       JOIN tenants t ON t.id = o.tenant_id
       LEFT JOIN brand_profiles b ON b.tenant_id = o.tenant_id
      WHERE o.id = $1 AND o.status = 'created'`,
    [orderId],
  );
  const r = rows[0];
  if (!r || !r.pay_kind || !r.pay_number) return null;
```
**In plain words:** PIECE 2: showPayTo(db, orderId) -> the "Pay to" card, or null. Real life: the shopkeeper writes the till number and the amount on a slip and hands it to the customer; the slip goes into the "waiting" tray.   // No pay details saved: nothing to show, so the caller keeps its old answer.

```js
  await db.query(
    `UPDATE orders SET awaiting_payment_at = COALESCE(awaiting_payment_at, NOW()), updated_at = NOW()
      WHERE id = $1 AND status = 'created'`,
    [orderId],
  );
  return {
    payTo: { kind: r.pay_kind, number: r.pay_number, account: r.pay_account ?? null },
    amountCents: Number(r.total_cents),
    orderRef: orderRef(r.id),
    shopName: r.shop_name,
  };
}
```
**In plain words:**   // Waiting starts now, once (COALESCE keeps the first time if the customer reopens the card).

```js
export async function saidPaid(db, orderId) {
  const { rowCount } = await db.query(
    `UPDATE orders SET customer_said_paid_at = COALESCE(customer_said_paid_at, NOW()), updated_at = NOW()
      WHERE id = $1 AND status = 'created' AND awaiting_payment_at IS NOT NULL`,
    [orderId],
  );
  return rowCount === 1;
}
```
**In plain words:** PIECE 3: saidPaid(db, orderId) -> true if noted. Real life: the customer shouts "I have paid!"; the owner sees a small note on the slip.

```js
export async function markPaidByOwner(db, { orderId, userId, code }) {
  const { rows } = await db.query(
    `SELECT o.status, b.pay_kind
       FROM orders o LEFT JOIN brand_profiles b ON b.tenant_id = o.tenant_id
      WHERE o.id = $1`,
    [orderId],
  );
  if (!rows[0]) return { ok: false, code: 'not_found' };
  if (rows[0].status !== 'created') return { ok: false, code: 'not_payable' };
```
**In plain words:** PIECE 4: markPaidByOwner(db, { orderId, userId, code }) -> { ok:true, short } | { ok:false, code }. Real life: the owner checks her M-Pesa message and stamps the slip PAID with her name and the code.

```js
  try {
    await db.query('BEGIN');
    const { short } = await markOrderPaid(db, orderId, {
      method: rows[0].pay_kind ?? null,
      by: 'owner',
      markedBy: userId ?? null,
      code: code ?? null,
    });
    await db.query('COMMIT');
    return { ok: true, short };
  } catch (err) {
    await db.query('ROLLBACK').catch(() => {});
    if (err.message === 'order could not be marked paid') return { ok: false, code: 'not_payable' };
    throw err;
  }
}
```
**In plain words:**     // The one money rule. If another tap won the race, this throws and we roll back.


## If you only read this part
- **What it is:** A shop without M-Pesa keys is paid by hand: the customer sends money to the shop's own till, paybill or number, and the owner confirms it. Three small jobs belong together: SHOW the customer where to pay (and start "waiting for payment"), NOTE that the customer says they paid, and let the owner MARK AS PAID.
- **What breaks without it:** This is how money is recorded for shops with no automatic M-Pesa. If marking paid is not done through markOrderPaid, stock is never taken and the order cannot be packed. If "waiting" is set too early, abandoned baskets would flood the owner's waiting list.
- **Danger:** 1. markPaidByOwner must call markOrderPaid (never its own UPDATE of status): the stock rule lives there once. 2. showPayTo must return ONLY this order's amount and this shop's pay details; never another shop's. 3. Manual payments are trust-based: nothing proves the money arrived. That is why they are labelled "Confirmed by you" and the optional code is stored. 4. Run inside the shop-locked req.db only.
- **Rules:** 1. "Waiting for payment" starts only when the customer is shown the Pay to card (awaiting_payment_at), never at basket time. 2. The Pay to card is shown only when the shop has manual pay details. 3. Only an order still 'created' can be marked paid; otherwise 409 (already paid or cancelled). 4. Marking paid records who (user id), when, and the optional code, and the method (the shop's till/paybill/send kind).
- **If something goes wrong:** Symptom: the owner taps Mark as paid and gets 409. Cause: already paid (or cancelled). Fix: refresh the page. Symptom: the customer sees no Pay to card. Cause: shop has no manual pay details. Fix: owner saves a till in How customers buy. Symptom: stock did not drop after Mark as paid. Cause: the hold expired and stock was short; the returned `short` lists it. Fix: check inventory_movements for the order.
