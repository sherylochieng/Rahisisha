# **buyingParams.js** (guide)


**FILE:** `apps/api/src/services/buyingParams.js`


## RELATED FILES
- [apps/api/src/services/buyingParams.js](../../../src/services/buyingParams.js) (the code this guide explains)
- [apps/api/docs/src/services/buyingParams.md](buyingParams.md): its own guide
- [apps/api/src/services/setupParams.js](../../../src/services/setupParams.js): parsePaymentChoice: this file reuses it so the till / paybill / number rules live in ONE place
- [apps/api/src/services/buying.service.js](../../../src/services/buying.service.js): calls parseBuyingOptions before saving and effectiveBuying when reading
- [apps/api/src/controllers/buying.controller.js](../../../src/controllers/buying.controller.js): turns a refusal into a 400 with details
- [apps/api/tests/buyingParams.test.js](../../../tests/buyingParams.test.js): tests every rule below
- [sql/migrations/045_how_customers_buy.sql](../../../../../sql/migrations/045_how_customers_buy.sql): the database checks that back these rules up

## WHY THIS FILE EXISTS
The owner decides how customers buy: "Order now" (checkout), "Ask on WhatsApp" (inquiry), "Call shop" (call), or any mix. The rules for that choice (at least one of the three on, a till/paybill/number when Order now is on) are pure decisions, so they live here, away from Express and Postgres, and can be tested in milliseconds.

## WHY IMPORTANT
A shop with all three switches off has no way to sell. A shop with Order now on but no pay details gives customers a dead end. These rules stop both before they reach the database.

## DANGER
If a rule is loosened here the database check (brand_profiles_buy_one_chk / buy_pay_chk) still refuses the row, but the owner sees a 500 instead of a kind message. If effectiveBuying is wrong, an old WhatsApp-only shop would suddenly show an Order now button that cannot take payment.

## WHAT IT SOLVES
Real life: Zawadi turns Order now OFF and Ask on WhatsApp ON. She types no till number. This file says "ok". Mama Mboga has no WhatsApp: she turns only Call shop ON, also "ok". Wanjiru turns all three OFF by mistake: "Turn on at least one way for customers to buy". Amina turns Order now ON with a 4-digit till: "A till number is 5 to 7 digits" (the message comes from setupParams.js).

## SYSTEM DESIGN
Architecture: functional core / imperative shell. Layer: service helper, pure functions, no database, no Express.
Flow: Owner phone -> web form -> PUT /v1/buying -> buying.controller -> [buyingParams.parseBuyingOptions] -> buying.service -> Postgres (row-level security keeps only this shop).
In: the raw request body. Out: { ok:true, value } or { ok:false, details }. Must never: read the database, throw for bad input, trust the body's shape.
Dependants: buying.service.js and its controller; a changed shape of value means changing both and the tests.
Scale and safety: 1 shop or 10,000 is the same cost (a few string checks). Bad input (arrays, numbers, huge strings) is turned away, never crashes. Two requests at once are settled by the database row, not here.
Position: the first gate of the buying settings, next to setupParams.js (the first gate of the setup checklist).

## SYSTEM DESIGN PRINCIPLE
Single source of truth (till/paybill/number rules stay in setupParams.js and are reused, not copied), defence in depth (these checks, then the database CHECKs), fail with kind words (details per field, never a stack trace).

## RULES
1. Only the keys checkout, inquiry, call and pay are accepted; anything else is named "Not a known field".
2. checkout, inquiry and call must be true or false (not "yes", not 1).
3. At least one of the three must be true.
4. When checkout is true, pay must be given and valid (kind till | paybill | send, plus number, plus account for a paybill).
5. When checkout is false, pay is ignored and cleared (nobody can pay a shop that has no Order now button). Inquiry and call keep what the owner sent.
5b. Whether the shop HAS a WhatsApp or call number is checked by buying.service.js (it needs the database), not here.
6. An OLD row (pay_method 'whatsapp' while buy_checkout is still the untouched default TRUE) reads as no Order now and WhatsApp on (effectiveBuying), because migration 045 cannot rewrite old rows. A row saved by the new code with Order now off (buy_checkout FALSE) is read exactly as saved, so a Call-only shop does not gain a WhatsApp button.

## WHY IT IS USED
buying.service.js calls it on every save. Without it each controller would invent its own checks and they would drift apart.

## PRACTICAL EXAMPLE
parseBuyingOptions({ checkout: true, inquiry: true, call: false, pay: { kind: 'till', number: '5123456' } })
-> { ok: true, value: { checkout: true, inquiry: true, call: false, pay: { method:'manual', kind:'till', number:'5123456', account:null } } }

## DECISIONS
Reuse parsePaymentChoice instead of a second copy of the till rules: one change, applied everywhere (DRY).
Booleans must be real booleans: a form that sends "false" as text would otherwise read as true.

## WHERE USED
apps/api/src/services/buying.service.js (saveBuying, readBuying), tests.

## TRADEOFFS
Gain: tiny, fast, testable. Cost: the database is not consulted here, so "the shop has M-Pesa keys so no pay details are needed" is NOT decided here (that comes in the Daraja batch).

## HOW TO USE
const r = parseBuyingOptions(req.body);
if (!r.ok) return 400 with r.details;
await save(r.value);                       // r.value.pay is null when checkout is false
const view = effectiveBuying(rowFromDatabase);   // { checkout, inquiry, call }

## REUSE IN FUTURE PROJECTS
1. Salon booking app: "Book online", "Message us" and "Call to book" switches with at least one on; copy the file, rename checkout/inquiry/call, replace the pay rules with a deposit number.
2. Farm produce marketplace: "Order for delivery" and "Collect from farm"; same two switches and the same at-least-one rule.
Specific to Rahisisha: till / paybill / send and Kenyan numbers (all inside setupParams.js). General: the switches-with-at-least-one-on pattern.
Copy checklist: this file, setupParams.js (or your own payment parser), the test file. First test to run: tests/buyingParams.test.js.

## WHEN SOMETHING GOES WRONG
Symptom: the owner cannot turn off WhatsApp. Cause: she is also turning Order now off. Fix: keep one on.
Symptom: "Not a known field" for a field the web form sends. Cause: the form sent a new key. Fix: add it to ALLOWED_KEYS and the service together.
Symptom: an old WhatsApp-only shop shows Order now. Cause: effectiveBuying was bypassed. Fix: always read through effectiveBuying.

## EXPLAINED PIECE BY PIECE
PIECE 1  ALLOWED_KEYS     the list of boxes on the form. Any other box is refused.
PIECE 2  isBool / text    two tiny checkers.
PIECE 3  parseBuyingOptions   the bouncer: good choices in, bad choices turned away with a reason.
PIECE 4  effectiveBuying  the reader that understands old shops too.

## LINE BY LINE
Each block of code is quoted, followed by the explanation written above it in the file.

```js
import { parsePaymentChoice } from './setupParams.js';
```
**In plain words:** (no comment above this piece; it continues the piece before it)

```js
const ALLOWED_KEYS = ['checkout', 'inquiry', 'call', 'pay'];
```
**In plain words:** PIECE 1: the only keys the form may send. Real life: a paper form with four boxes; a fifth scribbled box is not read.

```js
const isBool = (v) => typeof v === 'boolean';
```
**In plain words:** PIECE 2: a real true/false. Real life: a tick box is ticked or not; "maybe" is not an answer.

```js
export function parseBuyingOptions(body) {
  const b = body && typeof body === 'object' && !Array.isArray(body) ? body : {};
  const details = {};
```
**In plain words:** PIECE 3: parseBuyingOptions(body) -> { ok:true, value } | { ok:false, details }. Real life: the clerk reads the form top to bottom and writes a note beside every box that is wrong.   // A body that is not a plain object (array, string, null) is treated as an empty form.

```js
  for (const key of Object.keys(b)) if (!ALLOWED_KEYS.includes(key)) details[key] = 'Not a known field';
```
**In plain words:**   // Rule 1: unknown keys are named, not silently ignored (a typo like "chekout" would otherwise save nothing and look fine).

```js
  if (!isBool(b.checkout)) details.checkout = 'Choose yes or no for the Order now button';
  if (!isBool(b.inquiry)) details.inquiry = 'Choose yes or no for the Ask on WhatsApp button';
  if (!isBool(b.call)) details.call = 'Choose yes or no for the Call shop button';
```
**In plain words:**   // Rule 2: the three switches must be real booleans.

```js
  if (isBool(b.checkout) && isBool(b.inquiry) && isBool(b.call) && !b.checkout && !b.inquiry && !b.call) {
    details.inquiry = 'Turn on at least one way for customers to buy';
  }
```
**In plain words:**   // Rule 3: at least one on. Only checked once all three are real booleans, so the owner is not shown two messages for one mistake.

```js
  if (b.checkout === false) {
    if (Object.keys(details).length > 0) return { ok: false, details };
    return { ok: true, value: { checkout: false, inquiry: b.inquiry, call: b.call, pay: null } };
  }
```
**In plain words:**   // Rule 5: checkout off means no pay details are kept.

```js
  let pay = null;
  if (b.checkout === true) {
    if (b.pay === undefined || b.pay === null || typeof b.pay !== 'object' || Array.isArray(b.pay)) {
      details.pay = 'Add the till, paybill or phone number customers should pay';
    } else {
      const parsed = parsePaymentChoice({ method: 'manual', ...b.pay });
      if (!parsed.ok) {
        for (const [field, message] of Object.entries(parsed.details)) {
          details[field === 'method' ? 'pay' : `pay.${field}`] = message;
        }
      } else {
        pay = parsed.value;
      }
    }
  }
```
**In plain words:**   // Rule 4: checkout on needs valid pay details. parsePaymentChoice owns the till/paybill/number rules.         // Re-name the field errors so the web form can show them under the right box: pay.kind, pay.number, pay.account.

```js
  if (Object.keys(details).length > 0) return { ok: false, details };
  return { ok: true, value: { checkout: true, inquiry: b.inquiry, call: b.call, pay } };
}
```
**In plain words:** (no comment above this piece; it continues the piece before it)

```js
export function effectiveBuying(row) {
  const r = row ?? {};
  if (r.pay_method === 'whatsapp' && r.buy_checkout !== false) return { checkout: false, inquiry: true, call: Boolean(r.buy_call) };
  return {
    checkout: r.buy_checkout === undefined || r.buy_checkout === null ? true : Boolean(r.buy_checkout),
    inquiry: r.buy_inquiry === undefined || r.buy_inquiry === null ? false : Boolean(r.buy_inquiry),
    call: Boolean(r.buy_call),
  };
}
```
**In plain words:** PIECE 4: effectiveBuying(row) -> { checkout, inquiry, call }. Real life: before today every shop had Order now, and a shop that picked "WhatsApp" in the setup checklist meant "only WhatsApp". Migration 045 cannot rewrite old rows (row-level security), so the reader does it: pay_method 'whatsapp' = no Order now, WhatsApp on.   // Only a LEGACY row (pay_method 'whatsapp' while buy_checkout is still the untouched default TRUE) is rewritten.   // A row saved by the new code with Order now off has buy_checkout FALSE and is read exactly as saved   // (a Call-only shop also stores pay_method 'whatsapp', and must NOT gain a WhatsApp button).   // A shop with no profile row yet, or an old row: the column defaults are checkout on, inquiry off.


## If you only read this part
- **What it is:** The owner decides how customers buy: "Order now" (checkout), "Ask on WhatsApp" (inquiry), "Call shop" (call), or any mix. The rules for that choice (at least one of the three on, a till/paybill/number when Order now is on) are pure decisions, so they live here, away from Express and Postgres, and can be tested in milliseconds.
- **What breaks without it:** A shop with all three switches off has no way to sell. A shop with Order now on but no pay details gives customers a dead end. These rules stop both before they reach the database.
- **Danger:** If a rule is loosened here the database check (brand_profiles_buy_one_chk / buy_pay_chk) still refuses the row, but the owner sees a 500 instead of a kind message. If effectiveBuying is wrong, an old WhatsApp-only shop would suddenly show an Order now button that cannot take payment.
- **Rules:** 1. Only the keys checkout, inquiry, call and pay are accepted; anything else is named "Not a known field". 2. checkout, inquiry and call must be true or false (not "yes", not 1). 3. At least one of the three must be true. 4. When checkout is true, pay must be given and valid (kind till | paybill | send, plus number, plus account for a paybill). 5. When checkout is false, pay is ignored and cleared (nobody can pay a shop that has no Order now button). Inquiry and call keep what the owner sent. 5b. Whether the shop HAS a WhatsApp or call number is checked by buying.service.js (it needs the datab
- **If something goes wrong:** Symptom: the owner cannot turn off WhatsApp. Cause: she is also turning Order now off. Fix: keep one on. Symptom: "Not a known field" for a field the web form sends. Cause: the form sent a new key. Fix: add it to ALLOWED_KEYS and the service together. Symptom: an old WhatsApp-only shop shows Order now. Cause: effectiveBuying was bypassed. Fix: always read through effectiveBuying.

## Week 31 Day 3 additions (shopper side of How customers buy)

`parseBuyingOptions(body, { hasKeys })`: with `hasKeys: true`, Order now may be saved without pay details (pay becomes null); a typed till is still validated. Default false keeps every old caller unchanged. Test 4b in tests/buyingParams.test.js.
