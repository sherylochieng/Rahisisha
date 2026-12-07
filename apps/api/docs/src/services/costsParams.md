**FILE: apps/api/src/services/costsParams.js** (Week 31 Day 2, Add costs quick list)

RELATED FILES
- [costsParams.js](../../../src/services/costsParams.js) : the code this guide explains.
- [costs.controller.md](../controllers/costs.controller.md) : the controller that calls it.
- [costs.service.md](costs.service.md) : receives the clean values.
- [costsParams.test.md](../../tests/costsParams.test.md) : the checks.

## WHY THIS FILE EXISTS
The Add costs page sends "product name + cost" pairs. Everything from outside is checked here once, with no database, so the service only gets clean values.

## WHY IMPORTANT
The cost price decides every profit number. A negative or giant cost would make profit lie and nobody would notice.

## DANGER
Loosen a rule and a bad number reaches `order_items.cost_cents`. Remove the 50-item limit and one request can lock the database. Both fail silently, which is why a test exists for each rule.

## WHAT IT SOLVES
You type 1200 for Floral dress: the page sends `{ name:'Floral dress', costCents:120000 }` and it is accepted. A typo like -5 gets a clear message naming the row.

## SYSTEM DESIGN
Layer: lib/params, a pure functional core. Flow: `Owner phone -> /costs page -> POST /v1/costs -> controller -> [parseSaveCostsBody] -> costs.service -> Postgres`. In: req.body or req.query. Out: `{ ok, items, backfill }` or `{ ok:false, details }`. It never reads the database, never throws, never trusts a shop id. One shop or 10,000 shops: constant work (max 50 items). Two requests at once: no shared state.

## SYSTEM DESIGN PRINCIPLE
Validate at the edge; functional core; allow-lists and limits; single source of truth for limits (the web twin `MAX_COST_CENTS` in `costPrice.js` must equal it).

## RULES
1. 1 to 50 items. 2. Name is text, 1 to 200 characters after trimming. 3. costCents is a whole number 0 to 2147483647. 4. The same name twice is refused. 5. backfill must be a real boolean; missing means false. 6. page is 1 to 1000, otherwise 1.

## DECISIONS
Money travels as whole cents. Strict on purpose: a stray decimal is refused, not rounded. Backfill defaults to false so a client that forgets it can never rewrite past sales.

## TRADEOFFS
Strict and a little unforgiving; the web page turns text into cents first so the owner never sees this layer.

## HOW TO USE (worked example)
```js
const parsed = parseSaveCostsBody({ items: [{ name: 'Floral dress', costCents: 120000 }], backfill: true });
// -> { ok: true, items: [{ name: 'Floral dress', costCents: 120000 }], backfill: true }
const bad = parseSaveCostsBody({ items: [{ name: 'A', costCents: -1 }] });
// -> { ok: false, details: { 'items.0.costCents': 'Cost must be a whole number of cents from 0 to 2147483647' } }
```

## REUSE IN FUTURE PROJECTS
1. Salon booking app: "service + supply cost" list; copy the file, rename name to service. 2. School fee tracker: "student + fee" bulk update, same shape. Checklist: this file, the controller, the test; change only the MAX_* numbers. General part: the pattern. Rahisisha part: cents (KES) and the product-name idea.

## LINE BY LINE
```js
export const MAX_COST_CENTS = 2147483647;
```
The biggest INTEGER Postgres holds. Above it the database would answer with a 500; here the owner gets a 400 with a message.
```js
const first = (value) => (Array.isArray(value) ? value[0] : value);
const text = (value) => (typeof first(value) === 'string' ? first(value).trim() : '');
```
Express turns `?page=1&page=2` into an array; we take the first and trim spaces. Anything that is not text becomes an empty string.
```js
export function parseCostsQuery(query = {}) { ... }
```
`?page=3` gives `{ page: 3 }`; junk, 0 or above 1000 gives `{ page: 1 }`. Never throws.
```js
export function parseSaveCostsBody(body) { ... }
```
Collects every problem into `details` (keys like `items.2.costCents`) so the 400 tells you exactly which row is wrong. `backfill` must be a boolean; a string "true" is a bug on the caller's side and is refused. The items loop trims names, checks cents are whole numbers in range, and refuses a repeated name, because two different costs for one product would fight each other.

## WHEN SOMETHING GOES WRONG
- 400 on a good-looking list: read `details`; a duplicate name is the usual cause.
- A valid cost refused: it is above 2147483647 cents (about KES 21 million).
- Web and API disagree on the limit: compare `MAX_COST_CENTS` in both files.

## IF YOU ONLY READ THIS PART
Checks the list once at the door: 1 to 50 products, whole-cent costs from 0 up, no repeated names, backfill true or false.
