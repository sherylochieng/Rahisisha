# receiptBackfill.service.js: saving the M-Pesa code from a late callback

**File:** [`apps/api/src/services/receiptBackfill.service.js`](../../../src/services/receiptBackfill.service.js)

**RELATED FILES**
- [receiptBackfill.service.js](../../../src/services/receiptBackfill.service.js) the code itself
- [mpesa.callback.controller.js](../../../src/controllers/mpesa.callback.controller.js) calls it (STEP 2b) | [its guide](../controllers/mpesa.callback.controller.md)
- [reconcile.service.js](../../../src/services/reconcile.service.js) settles payments with no receipt, the reason this file exists
- [checkout.controller.js](../../../src/controllers/checkout.controller.js) the receipt page reads `mpesa_reference`
- [receiptBackfill.test.js](../../../tests/receiptBackfill.test.js) | [test guide](../../tests/receiptBackfill.test.md)
- [SCHEMA.sql](../../../../../sql/SCHEMA.sql) `payment_attempts`, unique index on `mpesa_reference`

---

## WHY THIS FILE EXISTS
One job: when Safaricom's callback arrives **after** the payment was already marked paid by a quiet check, save the M-Pesa receipt code on that attempt. Nothing else.

## WHY IMPORTANT
The shopper's receipt page and the owner's order screen both show the M-Pesa code. A quiet check asks Safaricom, which answers "paid" but gives **no receipt**. The attempt was stored with an empty `mpesa_reference` and the late callback was ignored because the attempt was no longer pending. Result: "Payment received" and no code.

## DANGER
1. It writes into a **money table**. It must change **only** `mpesa_reference`, and only when empty. Never status, amount, wallet, order or stock.
2. The callback is not signed. The controller asks Safaricom first; this file never trusts the callback alone.
3. The callback amount must equal `amount_cents`, or nothing is stored.
4. An existing receipt is never overwritten.
5. No `console` calls here. Never log a receipt, amount or checkout id.

## WHAT IT SOLVES (real life)
The shopper pays KES 1,500. At 15 seconds the screen's quiet check hears "paid" and shows the receipt page. Six seconds later Safaricom's callback arrives with `QGH7XYZ123`. Before: ignored. Now: saved, and the "Get my M-Pesa code" pill shows it.

## SYSTEM DESIGN
```
Safaricom -> POST /callbacks/mpesa/:shop -> mpesa.callback.controller
   -> queryStkStatus (second lock, "is it really paid?")
   -> [receiptBackfill.service]  <- this file
   -> Postgres payment_attempts.mpesa_reference
Shopper phone -> GET order status -> checkout.controller -> reads mpesa_reference
```
- **Layer:** service (rule plus SQL) in a layered Express API.
- **In:** `req.db` locked to one shop, and the parsed callback `{ checkoutRequestId, resultCode, amountCents, receipt }`.
- **Out:** `'saved'` or `'skipped'`. A harmless repeat never throws.
- **Never does:** touch wallet, order, stock or status.
- **Depends on it:** only the callback controller.
- **Scale:** one indexed lookup per callback inside the shop lock. 1 shop or 10,000 shops behave the same. Two callbacks at once: `FOR UPDATE` plus `WHERE mpesa_reference IS NULL`.

## SYSTEM DESIGN PRINCIPLE
Least privilege (one column), idempotency (twice = once), defence in depth (Safaricom asked, amount compared, database unique index), single source of truth (the receipt lives only in `payment_attempts`).

## RULES
1. Only an attempt that is already `paid` and has no receipt is touched.
2. The callback must be a success (ResultCode 0) with a receipt and an amount.
3. The amount must equal ours, in whole cents.
4. `UPDATE ... WHERE mpesa_reference IS NULL`, never an overwrite.
5. Unique violation (receipt belongs to another order) is a harmless skip.

## DECISIONS
- A separate file: the callback file moves money and is long; this one only labels a paid attempt.
- Not the reconcile service: that settles *pending* attempts.
- `result_desc` stays `paid_confirmed_by_query` so an auditor still sees how it was settled.
- Wallet history is not rewritten (its reference stays the checkout id).

## TRADEOFFS
+ Most quiet-check payments get their code, with no money code touched.
- One extra Safaricom query per late callback (only when the receipt is missing). A payment whose callback never arrives still has no code; the M-Pesa SMS has it.

## HOW TO USE
```js
import { backfillReceipt } from '../services/receiptBackfill.service.js';
// inside a request with req.db locked to the shop, AFTER Safaricom said "paid":
const outcome = await backfillReceipt(req.db, cb);   // 'saved' | 'skipped'
```

## REUSE IN FUTURE PROJECTS
1. **Salon booking app with deposits:** a late bank notice fills in the reference on a confirmed booking. Copy the file, rename `payment_attempts` to `deposits`, `mpesa_reference` to `bank_reference`.
2. **School fee tracker:** a parent is marked paid from a bank query; the transaction code arrives later. Same pattern.
- Rahisisha-specific: M-Pesa, the shop lock, `payment_attempts`. General: an idempotent single-column fill-in that never overwrites.
- Copy checklist: this file, the unique index, one test that sends the late notice twice and once from another shop. First test to run: `tests/receiptBackfill.test.js`.

## LINE BY LINE
```js
async function rollback(db) { try { await db.query('ROLLBACK'); } catch { } }
```
Undoes a half-finished transaction. If the connection is gone the ROLLBACK itself fails, and we ignore that because the original error matters. Real life: tearing up a half-written receipt.

```js
export async function backfillReceipt(db, cb) {
  if (!cb || cb.resultCode !== 0 || !cb.receipt || !Number.isInteger(cb.amountCents)) return 'skipped';
```
`db` is the shop-locked connection, `cb` is the parsed callback. A failed callback or one without a receipt or whole-cents amount has nothing to save, so we skip before touching the database.

```js
await db.query('BEGIN');
const { rows } = await db.query(`SELECT id, status, amount_cents, mpesa_reference
   FROM payment_attempts WHERE checkout_request_id = $1 FOR UPDATE`, [cb.checkoutRequestId]);
```
Opens a transaction and locks the attempt row, so two callbacks at once take turns. Row-level security means another shop's attempt is not found.

```js
if (!attempt || attempt.status !== 'paid' || attempt.mpesa_reference) { COMMIT; return 'skipped'; }
```
Only a paid attempt with an empty receipt may be touched. Pending and failed attempts belong to the callback controller; an existing receipt is never replaced.

```js
if (cb.amountCents !== Number(attempt.amount_cents)) { COMMIT; return 'skipped'; }
```
The slip's amount must equal the sale. Real life: slip says 150 and the sale was 1,500, so a human must look.

```js
const result = await db.query(`UPDATE payment_attempts SET mpesa_reference = $2, updated_at = NOW()
   WHERE id = $1 AND mpesa_reference IS NULL`, [attempt.id, cb.receipt]);
await db.query('COMMIT');
return result.rowCount === 1 ? 'saved' : 'skipped';
```
The only write. `IS NULL` is a second guard in the SQL itself. `rowCount` says whether a row really changed.

```js
} catch (err) { await rollback(db); if (err && err.code === '23505') return 'skipped'; throw err; }
```
`23505` is Postgres's "unique rule broken": this receipt already belongs to another order. Harmless. Anything else is rethrown so the central error handler sees it.

## WHEN SOMETHING GOES WRONG
| Symptom | Likely cause | Where to look | Fix |
|---|---|---|---|
| Receipt page has no code | Callback never arrived, or Safaricom did not confirm "paid" | Render logs: POST `/callbacks/mpesa/<shop>`; `payment_attempts` row | Nothing in code; the shopper has the M-Pesa SMS |
| Amounts differ | Slip amount not equal to the sale | `payment_attempts.amount_cents` | A human reviews the payment |
| Test 12 fails | The service lost its own guards | `backfillReceipt` GUARD 2 and the `IS NULL` | Restore them |

## IF YOU ONLY READ THIS PART
A paid payment with no code gets the code when the late Safaricom callback comes, after Safaricom confirms it. One column, only when empty, never money.
