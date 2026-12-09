**FILE: apps/api/tests/ownerOrders.routes.test.js**

## RELATED FILES

- [apps/api/tests/ownerOrders.routes.test.js](../../tests/ownerOrders.routes.test.js) the file itself
- apps/api/docs/tests/ownerOrders.routes.test.md its guide (this file)
- [apps/api/src/controllers/ownerOrders.controller.js](../../src/controllers/ownerOrders.controller.js) overview, opened and message tick (under test)
- [apps/api/src/controllers/orders.controller.js](../../src/controllers/orders.controller.js) the filtered list and the courier on Sent (under test)
- [apps/api/src/controllers/orderDelivery.controller.js](../../src/controllers/orderDelivery.controller.js) the detail answer (under test)
- [apps/api/src/utils/orderOwnerRules.js](../../src/utils/orderOwnerRules.js) the rules the routes use
- [apps/api/tests/orderOwnerRules.test.js](../../tests/orderOwnerRules.test.js) the same rules, alone and fast
- [apps/api/tests/helpers/orderKit.js](../../tests/helpers/orderKit.js) `makeOrder` and `asShop`
- [apps/api/tests/helpers/categoryKit.js](../../tests/helpers/categoryKit.js) `signupTestShop`

## WHAT THIS IS

29 integration tests: real login cookie, the real app, a real Postgres with row-level security. They prove the owner Orders screen's API: filters, search, sort, paging, overview numbers, the New label, the Messaged tick, the courier, and that shop B can never see or change shop A.

## WHY IT MATTERS

This is the screen the owner uses all day. A wrong count, a missing order, or a leak of another shop's customer name or phone would hurt trust at once.

## DANGER

It writes real rows (to throw-away test shops). Order-sensitive tests set fixed `created_at` values; never switch them to "now". Names in the tests never look like hex words, so a name search does not also match an order number by accident.

## SYSTEM DESIGN

`Jest -> supertest -> app.js (login, shop lock) -> controller -> Postgres with RLS`. Two shops in one file prove isolation.

## HOW TO USE

```
cd apps/api
npm test -- tests/ownerOrders.routes
```
The test database must have migration 041 (or be built from the new `SCHEMA.sql`). Expected: `Tests: 29 passed, 29 total`.

## REUSE IN FUTURE PROJECTS

Copy the two-shop `beforeAll`, the small wrappers (`list`, `overview`, `opened`, `tick`, `setStatus`, `detail`) and `tune()` for any list screen with filters and a per-shop overview (a salon's bookings, a school's fee payments).

## THE TESTS, AND HOW TO USE THIS WHEN A TEST FAILS

| # | What it proves | Who is hurt if it fails | Urgency |
|---|---|---|---|
| 1 | no options = all orders newest first + new fields | the old Orders page | **critical** |
| 2 | `paidOnly=1` hides unpaid | owner sees orders nobody paid for | high |
| 3 | status filter | status chips show wrong orders | high |
| 4 | bad option = 400 naming the field | typos silently show a wrong list | medium |
| 5 | `view=new` + opening removes it | New label never clears or shows on wrong orders | high |
| 6 | `view=needs_fee_message` follows the fee tick | owner forgets to tell a customer the fee | high |
| 7 | name search, case-insensitive | owner cannot find a customer | high |
| 8 | phone search | owner cannot find by number | high |
| 9 | order-number search (with/without #) | owner cannot find by order number | medium |
| 10 | `%` and `_` do not match everything | search shows the whole list | medium |
| 11 | status + search together | chip and search fight each other | medium |
| 12 | `sort=oldest` | "Oldest first" switch lies | medium |
| 13 | paging both directions, no skips or repeats | orders vanish or repeat on page 2 | **critical** |
| 14 | overview counts, New, needs fee, today (Kenya) | cards and chips show wrong numbers | **critical** |
| 15 | empty shop gets zeros | new shop sees an error | medium |
| 16 | no login = 401, `/overview` not read as an id | screen breaks or leaks | **critical** |
| 17 | opened keeps the first time | New time keeps moving | low |
| 18 | opening/ticking do not change `updated_at` | the shopper's tracking changes by itself | medium |
| 19 | a step is added once, never twice | double ticks | medium |
| 20 | bad step = 400, nothing saved | junk ticks | medium |
| 21 | bad and unknown ids = 404 | database errors leak | medium |
| 22 | Sent saves the courier; detail shows it | courier never reaches the owner | high |
| 23 | Sent without courier works; later status keeps it | Sent blocked, or courier erased | high |
| 24 | courier ignored unless moving to Sent | Packed carries a courier by accident | low |
| 25 | too-long courier = 400, status does not move | half-saved change | medium |
| 26 | changing status clears New | order stays New after the owner acted | medium |
| 27 | shop B cannot find shop A (list, name, phone, number) | **privacy breach** | **critical** |
| 28 | overview is per shop | shop sees another shop's numbers | **critical** |
| 29 | shop B cannot open/tick/ship shop A's order | one shop edits another | **critical** |

Fix the **critical** rows first (1, 13, 14, 16, 27, 28, 29), then high, then the rest.

## LINE BY LINE (the helpers)

```js
const list = (shop, qs = '') => request(app).get(`/v1/orders${qs ? `?${qs}` : ''}`).set('Cookie', shop.cookie);
```
One short wrapper per door, so a test reads like a sentence: `await list(shop, 'status=packed')`. `shop.cookie` is the owner's login.

```js
async function tune(shop, orderId, { name, createdAt, opened: isOpened } = {}) { ... }
```
Writes a known customer name and a fixed time on an order (through `asShop`, the shop-locked helper), and can mark an order "already opened". Real life: writing a known name and date on a practice order slip so the test knows what must come back.

```js
const ids = (res) => res.body.data.map((o) => o.id);
```
Turns a list answer into just the order ids, so tests compare lists of ids.

```js
for (let guard = 0; guard < 6; guard += 1) { ... cursor = res.body.nextCursor; if (!cursor) break; }
```
Test 13 reads the list one order per page, in both directions, and checks that the pages joined together equal the full list with no repeats. `guard` stops an endless loop if paging ever breaks.

```js
expect(res.body.data).toEqual({ counts:{ all:5, ... }, newCount:2, needsFeeMessage:1, today:{ orders:3, totalCents:400000 } });
```
Test 14 builds a shop with six orders on purpose, so every number is known: one unpaid (left out of `all`), one old delivered (not today), two unopened real orders, one with the fee ticked.

## WHEN SOMETHING GOES WRONG

| Symptom | Cause | Where to look | Fix |
|---|---|---|---|
| Every test fails with `column "opened_at" does not exist` | test database lacks migration 041 | the database the test uses | run migration 041 or rebuild from `SCHEMA.sql` |
| Test 14 numbers are off by one | a helper order has a different status or time | `beforeAll` of the overview block | re-count the orders it builds |
| Test 14 "today" off after 9 pm | the Kenya time zone was removed from the controller | `getOrdersOverview` | restore `AT TIME ZONE 'Africa/Nairobi'` |
| Test 16 fails | `/overview` listed after `/:id` | `orders.routes.js` | move it above |
| A search test finds extra orders | a test name looks like hex (e.g. "Dad") | the names in `beforeAll` | rename it |
| 27-29 fail | a query left the shop-locked connection | the controller | use `req.db`, never the raw pool |

## IF YOU ONLY READ THIS PART

29 tests prove the owner screen's API with two real shops. If 27, 28 or 29 fail, stop everything: one shop can see or change another's orders.

## ADDED (Week 30 Day 4, follow-up: search by M-Pesa code)

| Test | Real life: who is hurt if it fails |
|---|---|
| 9b. search finds an order by its exact M-Pesa code, in any letter case, but not by part of it | A customer quotes their code and the owner cannot find the order; or a half-typed code matches the wrong order. |
| 27b. shop B cannot find shop A orders by M-Pesa code | Another shop could find your customer's payment by a code: a privacy and money-trust breach. Fix first. |

If 27b fails, check that `payment_attempts` still has row-level security on and that the lookup runs through the signed-in shop's connection.

## Week 31 Day 3 addition (how customers buy)
The exact-shape expectation in this test was widened additively for the new payment fields (the overview now returns `waiting`; the order list returns five payment fields). Nothing older was removed.
