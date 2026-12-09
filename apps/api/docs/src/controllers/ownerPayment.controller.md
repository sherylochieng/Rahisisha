# **ownerPayment.controller.js** (guide)


**FILE:** `apps/api/src/controllers/ownerPayment.controller.js`


## RELATED FILES
- [apps/api/src/controllers/ownerPayment.controller.js](../../../src/controllers/ownerPayment.controller.js) (the code this guide explains)
- [apps/api/docs/src/controllers/ownerPayment.controller.md](ownerPayment.controller.md): its own guide
- [apps/api/src/services/manualPayment.service.js](../../../src/services/manualPayment.service.js): markPaidByOwner does the work (and calls markOrderPaid)
- [apps/api/src/services/manualPaymentParams.js](../../../src/services/manualPaymentParams.js): parseMarkPaid checks the optional code
- [apps/api/src/routes/orders.routes.js](../../../src/routes/orders.routes.js): POST /v1/orders/:id/mark-paid
- [apps/api/src/utils/deliveryRules.js](../../../src/utils/deliveryRules.js): isUuid
- [apps/api/tests/manualPayment.happy-path.test.js](../../../tests/manualPayment.happy-path.test.js): tests it

## WHY THIS FILE EXISTS
The owner's "Mark as paid" button needs a web address. This is its doorway: read the id and optional code, ask the service, answer in the { data, error } shape.

## WHY IMPORTANT
It is the only way, besides M-Pesa itself, that an order becomes Paid. It must refuse a second tap, a cancelled order and another shop's order.

## DANGER
Answering 200 when nothing changed would show "paid" on the owner's screen for an order that is not paid. Allowing it without a login would let anyone mark any order paid; app.js mounts the orders router behind requireAuth and withTenant.

## WHAT IT SOLVES
Real life: Zawadi taps Mark as paid on Wanjiru's order and pastes QWE12ABCD3. The order moves to packing. A second tap gets "already paid".

## SYSTEM DESIGN
Architecture: layered. Layer: controller. Flow: web -> /v1/orders/:id/mark-paid -> app.js guards -> [this controller] -> parseMarkPaid -> markPaidByOwner -> markOrderPaid -> Postgres.
In: req.params.id, req.body.code (optional), req.userId. Out: 200 { data: { status:'paid', short }, error:null }, 400 validation, 404 not_found, 409 not_payable.
Must never: change status itself. Scale: one order row. Safety: row-level security makes another shop's id answer 404.

## SYSTEM DESIGN PRINCIPLE
Separation of concerns, idempotency (second call 409), least privilege (404 for a foreign order, never revealing it exists).

## RULES
Bad id -> 404. Bad code -> 400 with details.code. Not open -> 409 "not_payable". No code is fine.

## WHY IT IS USED
routes/orders.routes.js points at it.

## PRACTICAL EXAMPLE
POST /v1/orders/<id>/mark-paid { "code": "qwe12abcd3" } -> 200 { data: { status: "paid", short: [] }, error: null }

## DECISIONS
POST (an action), not PATCH status: updateOrderStatus is a generic state machine; marking paid has stock and audit rules of its own.

## WHERE USED
apps/api/src/routes/orders.routes.js.

## TRADEOFFS
Gain: one clear action with an audit trail. Cost: a second way to pay besides M-Pesa; labelled "Confirmed by you" for that reason.

## HOW TO USE
router.post('/:id/mark-paid', asyncHandler(markPaid));

## REUSE IN FUTURE PROJECTS
1. School fee tracker: "Mark fee received" with the receipt number. 2. Farm marketplace: "Mark as paid" after a bank transfer. Rename and reuse.
First test to run: second tap answers 409.

## WHEN SOMETHING GOES WRONG
Symptom: 409 on first tap. Cause: the order is cancelled, or M-Pesa already paid it. Fix: refresh Orders.
Symptom: 404. Cause: wrong id or another shop's order. Fix: open it from the Orders list.

## EXPLAINED PIECE BY PIECE
One function, markPaid: check id, check code, ask the service, translate the result.

## LINE BY LINE
Each block of code is quoted, followed by the explanation written above it in the file.

```js
import { isUuid } from '../utils/deliveryRules.js';
import { parseMarkPaid } from '../services/manualPaymentParams.js';
import { markPaidByOwner } from '../services/manualPayment.service.js';
```
**In plain words:** (no comment above this piece; it continues the piece before it)

```js
function fail(res, status, code, message, details) {
  return res.status(status).json({ data: null, error: { code, message, ...(details ? { details } : {}) } });
}
```
**In plain words:** One shape for every refusal.

```js
export async function markPaid(req, res) {
  const { id } = req.params;
  if (!isUuid(id)) return fail(res, 404, 'not_found', 'Order not found');
```
**In plain words:** (no comment above this piece; it continues the piece before it)

```js
  const parsed = parseMarkPaid(req.body);
  if (!parsed.ok) return fail(res, 400, 'validation', 'Request validation failed', parsed.details);
```
**In plain words:** (no comment above this piece; it continues the piece before it)

```js
  const result = await markPaidByOwner(req.db, { orderId: id, userId: req.userId, code: parsed.value.code });
  if (!result.ok && result.code === 'not_found') return fail(res, 404, 'not_found', 'Order not found');
  if (!result.ok) return fail(res, 409, 'not_payable', 'This order is already paid or was cancelled');
```
**In plain words:** (no comment above this piece; it continues the piece before it)

```js
  res.set('Cache-Control', 'no-store');
  return res.json({ data: { status: 'paid', short: result.short }, error: null });
}
```
**In plain words:** (no comment above this piece; it continues the piece before it)


## If you only read this part
- **What it is:** The owner's "Mark as paid" button needs a web address. This is its doorway: read the id and optional code, ask the service, answer in the { data, error } shape.
- **What breaks without it:** It is the only way, besides M-Pesa itself, that an order becomes Paid. It must refuse a second tap, a cancelled order and another shop's order.
- **Danger:** Answering 200 when nothing changed would show "paid" on the owner's screen for an order that is not paid. Allowing it without a login would let anyone mark any order paid; app.js mounts the orders router behind requireAuth and withTenant.
- **Rules:** Bad id -> 404. Bad code -> 400 with details.code. Not open -> 409 "not_payable". No code is fine.
- **If something goes wrong:** Symptom: 409 on first tap. Cause: the order is cancelled, or M-Pesa already paid it. Fix: refresh Orders. Symptom: 404. Cause: wrong id or another shop's order. Fix: open it from the Orders list.
