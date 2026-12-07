**FILE: apps/api/src/services/setupParams.js** (Week 31 Day 2, setup checklist: checking what the owner sends)

RELATED FILES
- [setupParams.js](../../../src/services/setupParams.js) : the code.
- [setup.service.md](setup.service.md) : saves the safe value this file returns.
- [setup.controller.md](../controllers/setup.controller.md) : calls it and answers 400 with its details.
- [044_payment_choice.md](../../../../../docs/sql/migrations/044_payment_choice.md) : the database limits that back it up.
- [setupParams.test.md](../../tests/setupParams.test.md) : the checks.
- Web twin: apps/web/src/lib/setupView.js.

## WHY THIS FILE EXISTS
The owner types a till, paybill or phone number into the setup page. This is the one place that decides what is allowed.

## WHY IMPORTANT
The number is shown to customers on the "Pay to" card, so a typo or made-up value sends a customer's money to the wrong place.

## DANGER
Loosen a pattern and a customer may be told to pay a number that cannot receive money. Keep the word lists equal to the web twin and the database constraints. It never reads the database.

## WHAT IT SOLVES
`5123456` becomes till 5123456; `0712 345 678` becomes send `254712345678`; `12` is refused as not a till.

## SYSTEM DESIGN
Layer: lib/params (pure functional core). `owner phone -> PUT /v1/setup/payment -> controller -> [parsePaymentChoice] -> service -> Postgres`. In: any body. Out: `{ ok: true, value }` or `{ ok: false, details }`. Never throws.

## SYSTEM DESIGN PRINCIPLE
Validate at the edge; allow-lists; single source of truth for the words; functional core; defence in depth (database CHECK constraints behind it).

## RULES
1. method: whatsapp or manual. 2. manual needs a kind: till, paybill or send. 3. till and paybill numbers are 5 to 7 digits (spaces ignored). 4. a paybill needs an account name, 1 to 30 characters. 5. send needs a Kenyan mobile number, stored as 254XXXXXXXXX. 6. whatsapp stores no kind, number or account. 7. unknown fields are refused.

## DECISIONS / TRADEOFFS
A till or paybill is only displayed to customers (no Safaricom keys), so a shape check is the most we can do. The owner is told to check the name matches their M-Pesa name.

## HOW TO USE (worked example)
```js
const r = parsePaymentChoice({ method: 'manual', kind: 'till', number: '5123456 ' });
if (!r.ok) return res.status(400).json({ data: null, error: { code: 'validation', message: 'Request validation failed', details: r.details } });
await savePayment(req.db, req.tenantId, r.value);
```

## REUSE IN FUTURE PROJECTS
1. Salon app: how clients pay a deposit. 2. Farm marketplace: how buyers pay a farmer. Checklist: copy this file, the service, controller and test; change the lists.

## LINE BY LINE
`PAY_METHODS` and `PAY_KINDS` are the allowed words. `text` trims strings and turns anything else into ''. In `parsePaymentChoice`: unknown keys are listed in `details`; a bad `method` stops early; `whatsapp` returns an all-null value; for `manual` the `kind` must be allowed; for `send` the number goes through `normalizePhone` (which throws, so it is wrapped in try/catch); for till and paybill a regex `^\d{5,7}$`; a paybill also needs `account`.

## WHEN SOMETHING GOES WRONG
A valid till is refused: it is not 5 to 7 digits. A phone is refused: not a Kenyan 07 or 01 mobile. A new field is ignored: add it to `ALLOWED_KEYS`.

## IF YOU ONLY READ THIS PART
Four fields in, a safe value or a details object out.
