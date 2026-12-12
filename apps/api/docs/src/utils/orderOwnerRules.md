**FILE: apps/api/src/utils/orderOwnerRules.js**

## RELATED FILES

- [apps/api/src/utils/orderOwnerRules.js](../../../src/utils/orderOwnerRules.js) the file itself
- apps/api/docs/src/utils/orderOwnerRules.md its guide (this file)
- [apps/api/tests/orderOwnerRules.test.js](../../../tests/orderOwnerRules.test.js) tests every rule (no database)
- [apps/api/src/controllers/orders.controller.js](../../../src/controllers/orders.controller.js) `listOrders` uses `parseListFilters` and `buildOrderFilter`; `updateOrderStatus` uses `parseCourier`
- [apps/api/src/controllers/ownerOrders.controller.js](../../../src/controllers/ownerOrders.controller.js) the overview uses `NEW_ORDER_SQL` and `NEEDS_FEE_MESSAGE_SQL`; the tick uses `parseMessageStep`
- [apps/api/src/utils/deliveryRules.js](../../../src/utils/deliveryRules.js) the sibling for fee and delivery-number rules
- [sql/migrations/041_order_owner_tracking.sql](../../../../../sql/migrations/041_order_owner_tracking.sql) the columns and CHECKs these rules mirror

## WHY THIS FILE EXISTS

The owner Orders screen filters, searches, sorts and saves a courier. These rules are used by more than one controller and by tests, so they live once, here.

## WHY IMPORTANT

A wrong filter hides a paid order (a lost sale). A wrong search pattern turns `50%` into "match everything". An unchecked courier text could carry 10,000 characters into the database.

## DANGER

1. The SQL pieces are fixed text plus numbered blanks (`$4`, `$5`). What the owner types is **never** glued into the SQL, only passed in the params list. Break that and you open an SQL injection hole.
2. "New" and "needs fee message" are defined once (as SQL pieces). If the list and the overview used different definitions, a card would say 3 and the list would show 2.

## WHAT IT SOLVES

Amina types `wanj`, taps the "Need fee message" card and picks "Oldest first". This file turns those three choices into one safe database question.

## SYSTEM DESIGN

Util layer. Pure functions, no database, no Express.

```
Owner page -> GET /v1/orders?status=paid&q=wanj -> listOrders -> parseListFilters -> buildOrderFilter -> { sql, params } -> Postgres (row-level security keeps this shop only)
```

Many files depend on the shapes returned here; a changed shape means changing the controllers and the tests. For 1 shop or 10,000 shops the cost is the same: the filter is one indexed query per page (`orders_tenant_created_idx`).

## SYSTEM DESIGN PRINCIPLE

Functional core and imperative shell, single source of truth (DRY), defence in depth (API checks plus database CHECKs), least surprise (calling with no options behaves exactly as before).

## RULES

1. `status` is one of the six order statuses.
2. `view` is `new` or `needs_fee_message`.
3. `q` is trimmed, at most 60 characters; blank means no search.
4. `sort` is `newest` (default) or `oldest`.
5. `paidOnly=1` (or `true`) hides unpaid (`created`) orders.
6. Courier name and reference: at most 80 characters, blank means "not given".
7. A message step is one of `ask_place`, `fee`, `packed`, `sent`, `delivered`, `cancelled`.

## HOW TO USE (worked example)

```js
const f = parseListFilters(req.query);                 // { ok:true, value:{...} }
if (!f.ok) return res.status(400).json({ data:null, error:{ code:'validation', message:f.message } });
const { sql, params } = buildOrderFilter(f.value, 4);  // $1..$3 are already used, so start at $4
const { rows } = await req.db.query(`SELECT ... FROM orders o LEFT JOIN customers c ON c.id = o.customer_id WHERE ${sql}`, [a, b, c, ...params]);
```

Result for `?status=paid&q=wanj`: `sql = "o.status = $4 AND (c.name ILIKE $5 ESCAPE '\\')"`, `params = ['paid', '%wanj%']`.

## REUSE IN FUTURE PROJECTS

- **Salon booking app:** filter bookings by status and "unseen", search by client name or phone. Rename the statuses, keep `buildOrderFilter`.
- **School fee tracker:** filter payments by class and "unread", search by pupil name or admission number.
- Specific to Rahisisha: the six statuses, the `254` phone shape. General: `escapeLike`, the `{ sql, params }` habit, the `{ ok, value }` / `{ ok:false, message }` result shape.
- Copy checklist: this file and its test. First test to run: `escapeLike`. Change the two SQL pieces to your own definitions of "new".

## LINE BY LINE

```js
export const ORDER_STATUSES = ['created','paid','packed','sent','delivered','cancelled'];
```
The six statuses (same as the database CHECK on `orders.status` and the state machine in `orders.controller.js`).

```js
export const MESSAGE_STEPS = ['ask_place','fee','packed','sent','delivered','cancelled'];
```
The six WhatsApp steps the owner can tick. Must equal the CHECK `orders_messages_sent_chk`. If you add a seventh step, change both and the web templates.

```js
export const NEW_ORDER_SQL = "(o.opened_at IS NULL AND o.status NOT IN ('created','cancelled'))";
```
"New" = not opened yet **and** a real order. Alias `o` is the `orders` table, so every query using it must say `FROM orders o`. Real life: no red sticker on a slip that was cancelled or never paid.

```js
export const NEEDS_FEE_MESSAGE_SQL = "(o.status IN ('paid','packed') AND NOT ('fee' = ANY(o.messages_sent)))";
```
Paid or packed, and `'fee'` is not in the ticked list. `ANY(list)` means "is in the list".

```js
export function escapeLike(text) { return String(text).replace(/[\\%_]/g, (ch) => `\\${ch}`); }
```
In a LIKE pattern, `%` means "anything" and `_` means "any one character". This puts a backslash before `%`, `_` and `\` so they mean themselves. Real life: a customer called `50%_off`.

```js
export function phoneDigitsFor(q) {
  const digits = String(q).replace(/\D/g, '');
  if (digits.length < 3) return null;
  return digits.startsWith('0') ? `254${digits.slice(1)}` : digits;
}
```
Keeps digits only. Fewer than 3 digits is "not a phone search" (typing `07` must not search everything). Stored numbers are `2547XXXXXXXX`, so a typed `07..` becomes `2547..`. Example: `0712 345` -> `254712345`.

```js
export function refPrefixFor(q) {
  const cleaned = String(q).replace(/^#/, '').trim();
  return /^[0-9a-f]{3,32}$/i.test(cleaned) ? cleaned.toLowerCase() : null;
}
```
The short number the owner sees (`A41F`) is the first characters of the order id without dashes. Accepts an optional `#` and 3 to 32 hex characters, lower-cases them. `Wanjiru` is not hex, so it gives null.

```js
export function parseListFilters(query) { ... return { ok:true, value:{ status, view, search, sort, paidOnly } }; }
```
Checks each option one by one and returns `{ ok:false, field, message }` for the first bad one. A missing option stays `null` (or `newest`, `false`), so an empty call is the old behaviour. `?q=a&q=b` arrives as a list, which is refused as "must be text".

```js
export function buildOrderFilter(filters, firstParam = 1) { ... }
```
Builds the conditions. The inner `add(value)` pushes a value into `params` and returns its placeholder (`$4`, `$5`...), so numbering can never get out of step. The search adds one OR group: name (`ILIKE` with `ESCAPE`), phone (only when the text looks like a phone) and order number (only when it looks like hex). With no options it returns `TRUE`.

```js
export function parseCourier(body) { ... }
```
For `courierName` and `courierRef`: missing or null becomes `null`; non-text is refused; trimmed; over 80 characters is refused; blank becomes `null`. Returns `details` per field so the web can show the message under the right box.

```js
export function parseMessageStep(body) { ... }
```
Accepts `{ step }` only when it is one of the six names.

## WHEN SOMETHING GOES WRONG

| Symptom | Cause | Where to look | Fix |
|---|---|---|---|
| Searching `50%` returns every order | `escapeLike` not applied | `buildOrderFilter`, the name branch | restore `escapeLike`; test 13 guards it |
| A card says 3, the list shows 2 | one of them stopped using the shared SQL piece | grep for `opened_at IS NULL` | use `NEW_ORDER_SQL` everywhere |
| Phone search finds nothing | owner typed with a `+` or the number is stored without 254 | `phoneDigitsFor`, stored `customers.phone` | numbers are stored as `2547...`; digits are kept, `0` becomes `254` |
| 500 "bind message supplies N parameters" | the controller passed the wrong start number | `buildOrderFilter(filters, 4)` | start must be one more than the controller's own last `$n` |
| Short order number finds nothing | fewer than 3 characters, or not hex | `refPrefixFor` | type at least 3 characters from 0-9 and a-f |

## IF YOU ONLY READ THIS PART

One file decides what the owner may filter, search, sort and save. SQL is fixed text with numbered blanks and the typed values travel separately. "New" and "needs fee message" are defined once.

## ADDED (Week 30 Day 4, follow-up: search by M-Pesa code)

A customer can now quote the M-Pesa code from their phone instead of the order number, and the owner types it into the same search box.

```js
export function receiptFor(q) {
  const cleaned = String(q).trim();
  return /^[A-Za-z0-9]{8,12}$/.test(cleaned) ? cleaned.toUpperCase() : null;
}
```
- Real M-Pesa codes are 10 letters and digits (UL36I4MJ5P). 8 to 12 is accepted so a slightly different code still works. Anything with a space or symbol is not a code.
- The code is turned to upper case, because that is how M-Pesa stores it. The owner can type it in any letter case.
- Only an EXACT code matches, never part of one. A short word can never match a code and the lookup stays fast (the table has an index on shop and code).

In `buildOrderFilter`, when `receiptFor` gives a code, one more alternative joins the OR list:

```sql
EXISTS (SELECT 1 FROM payment_attempts pa WHERE pa.order_id = o.id AND pa.status = 'paid' AND pa.mpesa_reference = $n)
```
- The code lives on the PAID payment attempt, not on the order, so the question is "does this order have a paid attempt with exactly this code?".
- The code travels only as a parameter ($n), never inside the SQL text.
- Row-level security on `payment_attempts` keeps the lookup inside the signed-in shop, so shop B can never find shop A's order by a code (test 27b).

When something goes wrong: a customer's code finds nothing. Likely cause: the order has no PAID attempt with that code, or the code was typed with a space or a typo. Look at the order's detail panel (it shows the M-Pesa code) and compare.

## Week 31 Day 3 addition (how customers buy)
- New constant **WAITING_PAYMENT_SQL** and a third list view **'waiting'** (`GET /v1/orders?view=waiting`): the "Waiting for payment" tab.
- The order search now also matches an M-Pesa code the owner typed when marking paid (`orders.mpesa_code`), next to the existing match on the paid attempt's receipt.
- Nothing was removed; the error message for a bad view now lists three words instead of two.

## Week 31 Day 4 update

Added `PAID_ORDER_SQL` (status in paid, packed, sent, delivered), the one definition of a paid order, used by the payments list, summary and dashboard. Change the paid statuses here only.

## Week 31 Day 4 update (Reports and Payments search)

The search box rules were moved, unchanged, into one exported function so Orders and Payments search the same way.

**Line by line (new pieces only):**

- `buildSearchClause(search, add)` : returns one SQL piece (name, phone digits, ORD- or hex order number, paid attempt code, o.mpesa_code, and now the amount) or an empty string.
- `buildOrderFilter` calls it where the long block used to be; every comment that explained the search was kept inside the new function.
- New: a number of 1 to 7 digits (commas and KES allowed) matches an order whose total is exactly that many shillings.
- New: `refPrefixFor` strips a leading ORD- so you can type exactly what the order card shows.

**Real life:** Typing ORD-AB12CD34 or 3,500 into either search box finds the order.

**When something goes wrong:** Orders search stopped matching something -> compare buildSearchClause with the old block in git history; the Orders tests (orders.search*) pin it.

**Nothing was removed:** every earlier section above is unchanged; only the lines named here were added or adjusted.

---

## UPDATE (Week 31 Day 5): an order number is never searched as a phone number

RELATED FILES

- [apps/api/src/utils/orderOwnerRules.js](../../../src/utils/orderOwnerRules.js): buildSearchClause changed
- [apps/api/tests/orderOwnerRules.test.js](../../../tests/orderOwnerRules.test.js): tests 11 and 12
- [apps/api/tests/paymentsSearch.happy-path.test.js](../../../tests/paymentsSearch.happy-path.test.js): the test that failed in CI

WHY: in CI the Payments search test 3 failed once. Typing an order number such as #2f5a4c made the search keep only the digits (254) and look for that as a phone number. Every test phone starts 2547, so all three customers matched instead of one. It only happens when the random order number's digits happen to look like part of a phone number, which is why it passed most runs.

WHAT: text that starts with # or ORD- now skips the phone match and is searched as an order number only. Plain phone numbers (0712 345 678) behave exactly as before. 4 lines added, nothing removed.

WHEN SOMETHING GOES WRONG: if typing #A41F shows customers that have nothing to do with order A41F, check the looksLikeOrderNumber line in buildSearchClause.
