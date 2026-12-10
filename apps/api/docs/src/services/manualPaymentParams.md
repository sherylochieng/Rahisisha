# **manualPaymentParams.js** (guide)


**FILE:** `apps/api/src/services/manualPaymentParams.js`


## RELATED FILES
- [apps/api/src/services/manualPaymentParams.js](../../../src/services/manualPaymentParams.js) (the code this guide explains)
- [apps/api/docs/src/services/manualPaymentParams.md](manualPaymentParams.md): its own guide
- [apps/api/src/controllers/ownerPayment.controller.js](../../../src/controllers/ownerPayment.controller.js): calls parseMarkPaid
- [apps/api/src/controllers/paymentsList.controller.js](../../../src/controllers/paymentsList.controller.js): calls parsePaymentsFilter
- [apps/api/src/services/manualPayment.service.js](../../../src/services/manualPayment.service.js): receives the checked code
- [apps/api/tests/manualPaymentParams.test.js](../../../tests/manualPaymentParams.test.js): tests every rule
- [sql/migrations/045_how_customers_buy.sql](../../../../../sql/migrations/045_how_customers_buy.sql): orders_mpesa_code_len_chk, orders_paid_method_chk and orders_paid_by_chk back these rules up

## WHY THIS FILE EXISTS
Two small checks need a home away from Express and Postgres: the optional M-Pesa code the owner types on "Mark as paid", and the filters on the Payments page (by method, by who confirmed).

## WHY IMPORTANT
The code is stored and later searched. A clean, upper-case, letters-and-digits code makes searching exact and stops junk or a long essay being saved. A bad filter word must be a kind 400, not a database error.

## DANGER
If the code check is loosened, a code with spaces or lower case stops matching the search box (which looks for upper-case codes). If the filter lists drift from the database CHECKs, the page offers a filter that never matches.

## WHAT IT SOLVES
Real life: Zawadi pastes "qwe12abcd3 " from her M-Pesa message. We save QWE12ABCD3. She leaves it empty: also fine, the code is optional. She types "paid ok": refused, "An M-Pesa code is 8 to 12 letters and numbers".

## SYSTEM DESIGN
Architecture: functional core. Layer: service helper, pure, no database, no Express.
Flow: web -> POST /v1/orders/:id/mark-paid or GET /v1/payments -> controller -> [these parsers] -> service / SQL.
In: raw body or query. Out: { ok:true, value } | { ok:false, details }. Must never: read the database or throw for bad input.
Dependants: two controllers and their tests. Scale: pure string work. Safety: unknown keys are named, wrong types refused.
Position: beside buyingParams.js and setupParams.js.

## SYSTEM DESIGN PRINCIPLE
Functional core and imperative shell, single source of truth (the allowed method words live here once), defence in depth (database CHECKs behind).

## RULES
1. Mark as paid accepts only the key "code". The code is optional; when given it is trimmed, upper-cased, and must be 8 to 12 letters and digits.
2. Payments filters: method is all, stk, till, paybill or send; confirmedBy is mpesa or owner; limit is 1 to 100 (default 50).

## WHY IT IS USED
Both controllers call it. Without it each would write its own checks.

## PRACTICAL EXAMPLE
parseMarkPaid({ code: ' qwe12abcd3 ' }) -> { ok:true, value:{ code:'QWE12ABCD3' } }
parsePaymentsFilter({ method:'till' }) -> { ok:true, value:{ method:'till', confirmedBy:null, limit:50 } }

## DECISIONS
Same code shape as receiptFor() in orderOwnerRules.js (8 to 12 letters and digits) so a typed code is findable in the Orders search.

## WHERE USED
ownerPayment.controller.js, paymentsList.controller.js.

## TRADEOFFS
Gain: tiny and testable. Cost: M-Pesa could change its code length; change it here once.

## HOW TO USE
const r = parseMarkPaid(req.body); if (!r.ok) return 400 with r.details;
const f = parsePaymentsFilter(req.query); if (!f.ok) return 400 with f.details;

## REUSE IN FUTURE PROJECTS
1. School fee tracker: the bursar's receipt number is the optional code. 2. Farm marketplace: the buyer's transfer reference. Copy, change the pattern.
Specific to Rahisisha: M-Pesa code shape. General: optional reference plus filter words.
First test to run: manualPaymentParams.test.js.

## WHEN SOMETHING GOES WRONG
Symptom: 400 "An M-Pesa code is 8 to 12 letters and numbers". Cause: spaces or symbols inside the code. Fix: paste the code only.
Symptom: 400 on method. Cause: the page sent an unknown word. Fix: use one of METHODS.

## EXPLAINED PIECE BY PIECE
PIECE 1 the lists  PIECE 2 parseMarkPaid (the code)  PIECE 3 parsePaymentsFilter (the filters)

PIECE 1: the allowed words, same as the CHECKs in migration 045.

## LINE BY LINE
Each block of code is quoted, followed by the explanation written above it in the file.

```js
export const PAY_METHOD_WORDS = ['stk', 'till', 'paybill', 'send'];
export const CONFIRMED_BY_WORDS = ['mpesa', 'owner'];
```
**In plain words:** (no comment above this piece; it continues the piece before it)

```js
export function parseMarkPaid(body) {
  const b = body && typeof body === 'object' && !Array.isArray(body) ? body : {};
  const details = {};
  for (const key of Object.keys(b)) if (key !== 'code') details[key] = 'Not a known field';
```
**In plain words:** PIECE 2: parseMarkPaid(body). Real life: the owner pastes the code from the M-Pesa message (or leaves it empty).

```js
  let code = null;
  if (b.code !== undefined && b.code !== null && b.code !== '') {
    if (typeof b.code !== 'string') {
      details.code = 'An M-Pesa code is 8 to 12 letters and numbers';
    } else {
      const cleaned = b.code.trim().toUpperCase();
      if (cleaned === '') code = null;
      else if (!/^[A-Z0-9]{8,12}$/.test(cleaned)) details.code = 'An M-Pesa code is 8 to 12 letters and numbers';
      else code = cleaned;
    }
  }
  if (Object.keys(details).length > 0) return { ok: false, details };
  return { ok: true, value: { code } };
}
```
**In plain words:** (no comment above this piece; it continues the piece before it)

```js
export function parsePaymentsFilter(query) {
  const q = query && typeof query === 'object' ? query : {};
  const details = {};
```
**In plain words:** PIECE 3: parsePaymentsFilter(query). Real life: the Payments page "Till only" chip and "Confirmed by me" chip.

```js
  let method = null;
  if (q.method !== undefined && q.method !== '' && q.method !== 'all') {
    if (typeof q.method !== 'string' || !PAY_METHOD_WORDS.includes(q.method)) {
      details.method = `method must be one of: all, ${PAY_METHOD_WORDS.join(', ')}`;
    } else method = q.method;
  }
```
**In plain words:** (no comment above this piece; it continues the piece before it)

```js
  let confirmedBy = null;
  if (q.confirmedBy !== undefined && q.confirmedBy !== '') {
    if (typeof q.confirmedBy !== 'string' || !CONFIRMED_BY_WORDS.includes(q.confirmedBy)) {
      details.confirmedBy = `confirmedBy must be one of: ${CONFIRMED_BY_WORDS.join(', ')}`;
    } else confirmedBy = q.confirmedBy;
  }
```
**In plain words:** (no comment above this piece; it continues the piece before it)

```js
  const parsed = parseInt(q.limit, 10);
  const limit = Math.min(Math.max(Number.isNaN(parsed) ? 50 : parsed, 1), 100);
```
**In plain words:** (no comment above this piece; it continues the piece before it)

```js
  if (Object.keys(details).length > 0) return { ok: false, details };
  return { ok: true, value: { method, confirmedBy, limit } };
}
```
**In plain words:** (no comment above this piece; it continues the piece before it)


## If you only read this part
- **What it is:** Two small checks need a home away from Express and Postgres: the optional M-Pesa code the owner types on "Mark as paid", and the filters on the Payments page (by method, by who confirmed).
- **What breaks without it:** The code is stored and later searched. A clean, upper-case, letters-and-digits code makes searching exact and stops junk or a long essay being saved. A bad filter word must be a kind 400, not a database error.
- **Danger:** If the code check is loosened, a code with spaces or lower case stops matching the search box (which looks for upper-case codes). If the filter lists drift from the database CHECKs, the page offers a filter that never matches.
- **Rules:** 1. Mark as paid accepts only the key "code". The code is optional; when given it is trimmed, upper-cased, and must be 8 to 12 letters and digits. 2. Payments filters: method is all, stk, till, paybill or send; confirmedBy is mpesa or owner; limit is 1 to 100 (default 50).
- **If something goes wrong:** Symptom: 400 "An M-Pesa code is 8 to 12 letters and numbers". Cause: spaces or symbols inside the code. Fix: paste the code only. Symptom: 400 on method. Cause: the page sent an unknown word. Fix: use one of METHODS.

## Week 31 Day 4 update (Reports and Payments search)

parsePaymentsFilter also reads q (search word), from and to (paid days).

**Line by line (new pieces only):**

- `search`: trimmed, at most 60 letters (MAX_SEARCH_LENGTH), empty means no search.
- `from`/`to`: both real days (YYYY-MM-DD), from not after to, at most 366 days apart (reportRange.js helpers), otherwise a 400 message.
- The result is now `{ method, confirmedBy, limit, search, from, to }`; callers that ignored the new keys behave as before.

**Real life:** Amina types the days the wrong way round; the web page swaps them, and the API still refuses a backwards range from anyone else.

**When something goes wrong:** A 400 on a search -> the word was over 60 letters or the days were backwards or too far apart. Older tests 5 and 6 were widened to expect the three new keys (search, from, to as null).

**Nothing was removed:** every earlier section above is unchanged; only the lines named here were added or adjusted.
