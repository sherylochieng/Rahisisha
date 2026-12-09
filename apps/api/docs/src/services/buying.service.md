# **buying.service.js** (guide)


**FILE:** `apps/api/src/services/buying.service.js`


## RELATED FILES
- [apps/api/src/services/buying.service.js](../../../src/services/buying.service.js) (the code this guide explains)
- [apps/api/docs/src/services/buying.service.md](buying.service.md): its own guide
- [apps/api/src/services/buyingParams.js](../../../src/services/buyingParams.js): the pure rules: parseBuyingOptions (checked before saving) and effectiveBuying (used when reading)
- [apps/api/src/controllers/buying.controller.js](../../../src/controllers/buying.controller.js): the owner's GET/PUT and the public shop window answer
- [apps/api/src/routes/buying.routes.js](../../../src/routes/buying.routes.js): GET and PUT /v1/buying
- [apps/api/src/routes/checkout.routes.js](../../../src/routes/checkout.routes.js): GET /v1/storefront/:slug/buying (the public answer, switches only)
- [apps/api/src/services/setup.service.js](../../../src/services/setup.service.js): savePayment keeps these switches in step with the setup checklist's payment choice
- [apps/api/src/services/manualPayment.service.js](../../../src/services/manualPayment.service.js): reads the same pay details to show the customer the "Pay to" card
- sql/migrations/045_how_customers_buy.sql, sql/SCHEMA.sql  the columns buy_checkout, buy_inquiry, buy_call
- apps/api/tests/buying.happy-path.test.js, apps/api/tests/isolation/buying.cross-tenant.test.js  tests

## WHY THIS FILE EXISTS
Reading and saving "how do customers buy from this shop" is a job of its own: three switches (Order now, Ask on WhatsApp, Call shop) plus the till, paybill or number that customers pay. The controller stays thin and the database work lives here.

## WHY IMPORTANT
Everything the shopper sees (which buttons, whether a "Pay to" card exists) comes from this one place. If it is wrong, shoppers see a button that goes nowhere.

## DANGER
1. saveBuying must refuse "Ask on WhatsApp" when the shop has no WhatsApp number and "Call shop" when it has no call number; otherwise a button opens a chat or a call to nobody.
2. readPublicBuying is PUBLIC. It must never return the till, paybill or pay number: those appear only after an order exists (manualPayment.service.js). It returns the call number only when the owner turned Call shop on.
3. Never open a database connection that is not locked to one shop (req.db is).

## WHAT IT SOLVES
Real life: Zawadi turns Ask on WhatsApp and Order now ON, types till 5123456, saves. A shopper opening her product page gets { checkout: true, inquiry: true, call: false }. Mama Mboga, with no WhatsApp, can turn only Call shop ON; her call number is then given to shoppers.

## SYSTEM DESIGN
Architecture: layered (route -> controller -> service -> Postgres). Layer: service (imperative shell around the pure rules).
Flow: Owner phone -> settings page -> PUT /v1/buying -> buying.controller -> parseBuyingOptions -> [buying.service.saveBuying] -> brand_profiles.
      Shopper phone -> product page -> GET /v1/storefront/:slug/buying -> controller -> [buying.service.readPublicBuying] -> two or three booleans.
In: a database handle locked to one shop (req.db), the tenant id, a checked value. Out: plain objects. Must never: log or return pay details publicly, run without a locked handle.
Dependants: the settings page, the product page, setup.service.js. A changed shape of readBuying means changing the web hook and tests.
Scale and safety: one row per shop, read by primary key (tenant_id has a unique index), so 10,000 shops cost the same as 1. Two saves at once: the last one wins (ON CONFLICT DO UPDATE), and the database CHECKs refuse any half-written state.
Position: sits beside setup.service.js (the setup checklist) and shopProfile.service.js (the contact numbers it reads).

## SYSTEM DESIGN PRINCIPLE
Single source of truth (the switches live in brand_profiles only), least privilege (the public read returns the minimum), defence in depth (service check, then database CHECK), idempotency (saving the same choice twice changes nothing).

## RULES
1. checkout true saves pay_method 'manual' with the pay details; checkout false saves pay_method 'whatsapp' with no details (the old setup checklist meaning, so the checklist step still ticks).
2. inquiry true needs a WhatsApp number on the profile; call true needs a call number.
3. The public read returns booleans, plus callNumber only when call is on.

## WHY IT IS USED
The controller calls readBuying/saveBuying/readPublicBuying. Without this file each controller would write its own SQL.

## PRACTICAL EXAMPLE
const r = await saveBuying(req.db, req.tenantId, { checkout: true, inquiry: true, call: false, pay: { kind: 'till', number: '5123456', account: null } });
r -> { ok: true, data: { checkout: true, inquiry: true, call: false, pay: { kind: 'till', number: '5123456', account: null }, ... } }

## DECISIONS
Keep pay_method for the checklist instead of a new "pay mode" column: one more column would have two sources of truth for the same answer.
Look up the numbers in the same query as the save, so the check and the write cannot disagree.

## WHERE USED
buying.controller.js, tests.

## TRADEOFFS
Gain: one place, easy to test. Cost: the checklist's pay_method is now partly derived from the switches (documented here and in setup.service.js). Change it when automatic M-Pesa arrives (pay_method NULL with keys).

## HOW TO USE
const view = await readBuying(req.db);                 // owner settings page
const out = await saveBuying(req.db, req.tenantId, parsed.value);  // after parseBuyingOptions says ok
if (!out.ok) return 400 with out.details;
const pub = await readPublicBuying(req.db);            // shop window

## REUSE IN FUTURE PROJECTS
1. Salon booking app: switches "Book online / Message / Call" in a salon_settings row; copy the three functions, rename the columns, drop the pay details.
2. School fee tracker: "Pay by M-Pesa / Pay at the bursar" settings; same read/save/public-read split.
Specific to Rahisisha: pay_method values and the Kenyan numbers. General: the owner-read, owner-save, public-read trio.
Copy checklist: this file, buyingParams.js, the migration columns, the tests. First test to run: buying.happy-path.test.js.

## WHEN SOMETHING GOES WRONG
Symptom: 400 "Add a WhatsApp number first". Cause: inquiry on, profile has no WhatsApp number. Fix: save the number in Shop profile first.
Symptom: a shopper sees Order now but gets "not set up". Cause: an old shop with checkout default ON and no pay details. Fix: the owner opens How customers buy and saves a till.
Symptom: 500 "column buy_checkout does not exist". Cause: migration 045 not run. Fix: run it.

## EXPLAINED PIECE BY PIECE
PIECE 1  shapeBuying    turns a database row into the owner's view.
PIECE 2  readBuying     the owner reads the settings.
PIECE 3  saveBuying     the owner saves the settings (with the number checks).
PIECE 4  readPublicBuying  the shop window's minimum answer.
PIECE 5  isCheckoutOn      the guard createCheckout uses (is Order now switched on?).
PIECE 6  hasMpesaKeys      tells the pay step to send a prompt or show the Pay to card.

## LINE BY LINE
Each block of code is quoted, followed by the explanation written above it in the file.

```js
import { effectiveBuying } from './buyingParams.js';
```
**In plain words:** (no comment above this piece; it continues the piece before it)

```js
export function shapeBuying(row) {
  const r = row ?? {};
  const eff = effectiveBuying(r);
  return {
    ...eff,
    pay: eff.checkout && r.pay_method === 'manual'
      ? { kind: r.pay_kind, number: r.pay_number, account: r.pay_account ?? null }
      : null,
    hasWhatsapp: Boolean(r.whatsapp_number),
    hasCallNumber: Boolean(r.call_number),
  };
}
```
**In plain words:** PIECE 1: shapeBuying(row) -> the owner's view. Real life: the clerk reads the settings card and writes them neatly on a slip. NULL columns (an old shop) read as the old behaviour.     // The pay details exist only while Order now is on.     // Lets the settings page say "add a WhatsApp number first" before the owner taps Save.

```js
const COLUMNS = 'whatsapp_number, call_number, buy_checkout, buy_inquiry, buy_call, pay_method, pay_kind, pay_number, pay_account';
```
**In plain words:** The columns every read needs, written once.

```js
export async function readBuying(db) {
  const { rows } = await db.query(`SELECT ${COLUMNS} FROM brand_profiles LIMIT 1`);
  return shapeBuying(rows[0]);
}
```
**In plain words:** PIECE 2: readBuying(db). Real life: the owner opens "How customers buy" and sees the current switches.

```js
export async function saveBuying(db, tenantId, value) {
  const current = await readBuying(db);
  const details = {};
  if (value.inquiry && !current.hasWhatsapp) details.inquiry = 'Add a WhatsApp number in your shop profile first';
  if (value.call && !current.hasCallNumber) details.call = 'Add a call number in your shop profile first';
  if (Object.keys(details).length > 0) return { ok: false, details };
```
**In plain words:** PIECE 3: saveBuying(db, tenantId, value) -> { ok:true, data } | { ok:false, details }. Real life: the owner taps Save. We first look at the contact numbers (a chat button needs a chat number), then write one row.

```js
  const pay = value.checkout ? value.pay : null;
  await db.query(
    `INSERT INTO brand_profiles (tenant_id, buy_checkout, buy_inquiry, buy_call, pay_method, pay_kind, pay_number, pay_account)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     ON CONFLICT (tenant_id) DO UPDATE SET
       buy_checkout = EXCLUDED.buy_checkout, buy_inquiry = EXCLUDED.buy_inquiry, buy_call = EXCLUDED.buy_call,
       pay_method = EXCLUDED.pay_method, pay_kind = EXCLUDED.pay_kind,
       pay_number = EXCLUDED.pay_number, pay_account = EXCLUDED.pay_account, updated_at = NOW()`,
    [tenantId, value.checkout, value.inquiry, value.call, value.checkout ? 'manual' : 'whatsapp',
      pay ? pay.kind : null, pay ? pay.number : null, pay ? pay.account : null],
  );
  return { ok: true, data: await readBuying(db) };
}
```
**In plain words:** (no comment above this piece; it continues the piece before it)

```js
export async function readPublicBuying(db) {
  const { rows } = await db.query(`SELECT ${COLUMNS} FROM brand_profiles LIMIT 1`);
  const r = rows[0] ?? {};
  const eff = effectiveBuying(r);
  const inquiry = eff.inquiry && Boolean(r.whatsapp_number);
  const call = eff.call && Boolean(r.call_number);
  return { checkout: eff.checkout, inquiry, call, callNumber: call ? r.call_number : null };
}
```
**In plain words:** PIECE 4: readPublicBuying(db) -> what the shop window may know. Real life: the shop's window sign says which doors are open; it does not show the till number.   // An inquiry switch is shown only if there is a chat number to open; same for the call switch.

```js
export async function isCheckoutOn(db) {
  const { rows } = await db.query('SELECT buy_checkout, buy_inquiry, buy_call, pay_method FROM brand_profiles LIMIT 1');
  return effectiveBuying(rows[0]).checkout;
}
```
**In plain words:** PIECE 5: isCheckoutOn(db) -> true when this shop shows Order now. Real life: before the shopkeeper writes an order in the book, she checks the "we take orders" sign is up. createCheckout calls this so a WhatsApp-only or call-only shop cannot be sent orders by a stale page or a hand-made request.

```js
export async function hasMpesaKeys(db) {
  const { rows } = await db.query('SELECT 1 FROM daraja_configs LIMIT 1');
  return rows.length > 0;
}
```
**In plain words:** PIECE 6: hasMpesaKeys(db) -> true when this shop has its own automatic M-Pesa settings (a daraja_configs row). Real life: does this shop have a card machine, or only a till number on a sign? Decides the pay step: prompt on the phone, or the Pay to card.


## If you only read this part
- **What it is:** Reading and saving "how do customers buy from this shop" is a job of its own: three switches (Order now, Ask on WhatsApp, Call shop) plus the till, paybill or number that customers pay. The controller stays thin and the database work lives here.
- **What breaks without it:** Everything the shopper sees (which buttons, whether a "Pay to" card exists) comes from this one place. If it is wrong, shoppers see a button that goes nowhere.
- **Danger:** 1. saveBuying must refuse "Ask on WhatsApp" when the shop has no WhatsApp number and "Call shop" when it has no call number; otherwise a button opens a chat or a call to nobody. 2. readPublicBuying is PUBLIC. It must never return the till, paybill or pay number: those appear only after an order exists (manualPayment.service.js). It returns the call number only when the owner turned Call shop on. 3. Never open a database connection that is not locked to one shop (req.db is).
- **Rules:** 1. checkout true saves pay_method 'manual' with the pay details; checkout false saves pay_method 'whatsapp' with no details (the old setup checklist meaning, so the checklist step still ticks). 2. inquiry true needs a WhatsApp number on the profile; call true needs a call number. 3. The public read returns booleans, plus callNumber only when call is on.
- **If something goes wrong:** Symptom: 400 "Add a WhatsApp number first". Cause: inquiry on, profile has no WhatsApp number. Fix: save the number in Shop profile first. Symptom: a shopper sees Order now but gets "not set up". Cause: an old shop with checkout default ON and no pay details. Fix: the owner opens How customers buy and saves a till. Symptom: 500 "column buy_checkout does not exist". Cause: migration 045 not run. Fix: run it.

## Week 31 Day 3 additions (shopper side of How customers buy)

`readPublicBuying` returns `whatsappNumber` only when the inquiry switch is on (the owner's yes, same idea as the call number). `saveBuying` stores `pay_method` NULL (not 'whatsapp') when Order now is on with no till, so the shop is not read as WhatsApp-only.

## Week 31 Day 3 follow-up (the saved till wins over M-Pesa keys)

New `hasManualPay(db)`: true when the owner saved a till, paybill or number (pay_method 'manual' with a number). Used by the checkout pay step so her explicit choice wins over M-Pesa keys.

## Week 31 Day 4 update (added, nothing above was removed)

`readPublicBuying` now also returns `handPay` (true/false): `hasManualPay(db) || !hasMpesaKeys(db)`, the same rule `payCheckoutOrder` uses to choose between the Pay to card and an M-Pesa prompt. It is only a yes/no; the till, paybill and number are still never in the public answer (test 18 checks the till does not appear).

When something goes wrong: checkout wording says "Pay with M-Pesa" but the shop shows a Pay to card -> compare `handPay` in `GET /v1/storefront/:slug/buying` with the rule in `checkout.controller.js`; they must match.
