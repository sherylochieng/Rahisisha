# **apps/api/src/services/today.service.js**: the rows behind "Needs you today"

*(Week 31 Day 1, the "Needs you today" page, API part)*

**RELATED FILES**
- [apps/api/src/services/today.service.js](../../../src/services/today.service.js): the code this guide explains.
- [today.controller.md](../controllers/today.controller.md) and [today.routes.md](../routes/today.routes.md): the controller and the route that call it.
- [salesStats.service.js](../../../src/services/salesStats.service.js): `COUNTED_STATUSES`, and the older counts `readOrdersWaiting` / `readWaitingReplies` whose rules this file repeats as lists.
- [stockSummary.service.js](../../../src/services/stockSummary.service.js): `countStockAttention`, the stock rule repeated as a list. [stockLabel.js](../../../src/utils/stockLabel.js): `LOW_STOCK_AT`.
- Tests: [today.shape.test.md](../../tests/today.shape.test.md), [today.happy-path.test.md](../../tests/today.happy-path.test.md), [today.cross-tenant.test.md](../../tests/isolation/today.cross-tenant.test.md).
- Web side: `apps/web/src/lib/todayView.js` (turns this answer into words, tags and links).

## WHY THIS FILE EXISTS
The Overview only had counts ("3 orders waiting"). The Today page needs the rows behind them so the owner can act in one tap. This file answers with the exact counts and the first 20 rows of each kind.

## WHY IMPORTANT
It is the owner's morning to-do list. A wrong row sends her to the wrong order; a missing row means a customer waits. It reads private data, so it must only ever see this shop's rows.

## DANGER
1. It must run on `req.db` (the shop-scoped connection) so row-level security limits every query to one shop. Never give it the shared pool.
2. Its rules must match the Overview counts. If they drift apart the Overview says 3 and the page lists 2. Test 5 of the happy-path suite compares them.
3. Cost rows come from the owner's private cost data. The route is behind `requireAuth`, and buyers never reach it.

## WHAT IT SOLVES
Monday 8am, one request: "2 paid orders to pack (Mary, John), 1 customer waiting for a reply, 2 products nearly gone, 4 items sold with no cost price".

## SYSTEM DESIGN
Layer: **service** (database reads) plus one pure function. Flow:
`Owner phone -> web Today page -> GET /v1/today -> today.controller -> [today.service] -> Postgres (RLS)`.
In: `db`. Out: `{ counts: { all, pack, reply, low, cost }, items: [...] }`. It never writes, never takes input from the visitor and never returns another shop's rows. 1 shop: four small queries. 10,000 shops: each query touches only its own shop's rows and each list is capped at 20, so the answer stays small. Two requests at once: reads only, so no clash.

## SYSTEM DESIGN PRINCIPLE
Functional core (`shapeToday`, pure) and imperative shell (`readToday`, SQL). Defence in depth (RLS plus the shop connection). Single source of truth for the low-stock number (`LOW_STOCK_AT` is passed into the SQL as a parameter).

## RULES
1. Four kinds: **pack** (paid orders not packed yet), **reply** (open chats where the customer spoke last), **low** (active products with 0 to `LOW_STOCK_AT` in total), **cost** (items sold in the last 30 days with no cost price saved).
2. Counts are exact; items are the first `LIMIT_PER_KIND` (20) of each kind.
3. Order: pack oldest first, reply longest waiting first, low emptiest first, cost most units first. Kinds appear in the order pack, reply, low, cost.
4. `counts.all` is the four counts added up.
5. Money in whole cents. Customer phone numbers are never returned.

## DECISIONS
One endpoint with four lists instead of four calls (one round trip on a phone). Rows carry facts; the web file turns them into words, so wording changes never need an API deploy. The cost list is about SALES that had no cost, so adding a cost price fixes future sales, not past ones; the page says so.

## WHERE USED
`today.controller.js` only.

## TRADEOFFS
Three older queries' rules are repeated as lists (a test keeps them in step). With 50 paid orders you see 20 rows and the count 50; the Orders page holds the rest.

## HOW TO USE
```js
import { readToday } from '../services/today.service.js';
const data = await readToday(req.db);
// { counts: { all: 9, pack: 2, reply: 1, low: 2, cost: 4 }, items: [ { kind: 'pack', id, customerName, totalCents, itemCount, createdAt }, ... ] }
```

## REUSE IN FUTURE PROJECTS
1. **Salon booking app:** kinds = bookings to confirm, clients waiting for a reply, products running out. Copy `shapeToday`, replace the four queries.
2. **School fee tracker:** payments to confirm, parents waiting, overdue fees.
Rahisisha-specific: paid M-Pesa orders, WhatsApp chats, cost price. General: one shop-scoped read that returns exact counts plus a capped list per kind. Copy checklist: service, controller, route, the `app.js` mount line, the three tests; first test to run: `today.shape.test.js`.

## LINE BY LINE
```js
export const LIMIT_PER_KIND = 20;  export const MESSAGE_PREVIEW_CHARS = 120;  export const KINDS = ['pack','reply','low','cost'];
```
The cap per kind, how much of a chat message is sent, and the kinds in page order. Real life: a message of 2,000 characters is cut to 120.

```js
const total = (rows) => (rows && rows.length > 0 ? Number(rows[0].total) || 0 : 0);
```
Each SQL row repeats the exact total of its kind (`COUNT(*) OVER ()`), so the first row tells us the count even though only 20 rows come back. No rows means 0. `Number(...)` because Postgres may send counts as text.

```js
const pack = (raw.pack ?? []).map((r) => ({ kind: 'pack', id: r.id, customerName: r.customer_name ?? null, totalCents: Number(r.total_cents) || 0, itemCount: ..., createdAt: ... }));
```
One object per paid order. A customer with no saved name becomes `null` (the web page writes "Customer"). No phone is copied, on purpose.

```js
const reply = ... lastMessage: String(r.body ?? '').slice(0, MESSAGE_PREVIEW_CHARS)
```
Only the start of the message, so a very long message never makes the answer big.

```js
state: stock <= 0 ? 'out' : 'low'
```
Nothing left reads "sold out"; 1 to 3 left reads "running low".

```js
id: null, // sales are saved by product NAME
```
`order_items` stores the product name, not an id, so a cost row has no id; the web links to the Products list searched for that name (same as Best sellers).

```js
return { counts: {...all...}, items: [...pack, ...reply, ...low, ...cost] };
```
The answer: counts first, rows in page order.

**The four SQL reads** (inside `readToday`, run together with `Promise.all`):
- **pack:** `WHERE o.status = 'paid' ORDER BY o.created_at ASC LIMIT 20`, with a sub-select adding up item quantities. Same rule as `readOrdersWaiting`.
- **reply:** each open chat joined to its newest message (`JOIN LATERAL ... ORDER BY created_at DESC LIMIT 1`); keep it when that message is `inbound`. Same rule as `readWaitingReplies`.
- **low:** each product's total stock (`SUM(GREATEST(stock, 0))`), active and not deleted, total `<= $1` where `$1` is `LOW_STOCK_AT`. A product with no size rows never joins, so it is "not counted", never "sold out". Same rule as `countStockAttention`.
- **cost:** `order_items` whose order is a real sale (`COUNTED_STATUSES`) in the last 30 days with `cost_cents IS NULL`, grouped by product name, most units first.

## WHEN SOMETHING GOES WRONG
| Symptom | Likely cause | Where to look | Fix |
|---|---|---|---|
| Today count differs from the Overview | a rule drifted | happy-path test 5 | make the rule match the older query again |
| Empty lists for a busy shop | the request ran without the shop connection | `withTenant` on the `/v1/today` mount in `app.js` | restore the mount line |
| 500 error | a column was renamed | the server log | fix the SQL |
| "Sold out" shows for an untracked product | the join to sizes was changed to a LEFT JOIN | the `low` query | keep the inner join |

## IF YOU ONLY READ THIS PART
`readToday(req.db)` returns exact counts and the first 20 rows of four kinds (pack, reply, low, cost), for this shop only. `shapeToday` is pure and tested. Run `tests/today.shape.test.js` first.

---

## UPDATE (Week 31 Day 1): search, sort, pills, category and pages
*Added, nothing above was removed.*
- `readToday(db, options)` now takes the options from [todayParams.md](todayParams.md). With no options it behaves as before (all, no search, first page) and the answer gains `list` and `categories`.
- **Counts stay exact and unfiltered.** The four counts come from the same four builders with `LIMIT 1` and `COUNT(*) OVER ()`, so searching never changes a tile number.
- **One builder per kind** (`packQuery`, `replyQuery`, `lowQuery`, `costQuery`). Each collects WHERE pieces and bound values together, so the position numbers `$1, $2...` never drift. Sort and pill words come from the allow-lists and map to fixed SQL. The search word (`ILIKE` with `likePattern`) and the category are bound parameters only.
- **Pills:** pack `old` = 2+ days, `today` = paid today (Africa/Nairobi), `big` = from KES 5,000 (`BIG_ORDER_CENTS`); reply `hour` / `old` (1 day) / `today`; low `out` / `low` / `last`; cost `many` (3+ sold) / `week`.
- **Category on order lines:** through the size's product, otherwise the product with the same saved name. `none` means no category or an unknown product. Chats take no category.
- **Pages:** 20 per page on a specific filter. A page past the end re-queries the last page. For `all`, each kind returns its first 20 and `list.total` is null.
- **Answer:** `{ counts, items, list:{filter,total,page,pages,pageSize}, categories:[{slug,name,count}] }`. Categories are empty on `all` and `reply`.
- **Goes wrong:** a pill shows nothing -> check its WHERE line in the kind's builder; page numbers off by one -> `offset = (page - 1) * 20`; category menu empty -> `readCategories`.

---

## UPDATE (Week 31 Day 1, All tile): sort and pills on All
*Added, nothing removed.*
- **`ALL_PILL_FOR_KIND`** maps each All pill to each kind's own pill (`today` -> pack `today`, reply `today`; `overdue` -> pack `old`, reply `old`, low `out`; `big` -> pack `big`). A kind with no entry returns no rows under that pill (a stock product has no "big").
- **Sort on All:** `kind` keeps the old order. `newest` / `oldest` run the orders and messages queries with that sort, then **`mixByTime`** merges the two lists by their time (`createdAt` or `at`) and puts stock, then costs, after them. Each kind still shows at most 20 rows, and the tile counts stay exact and unfiltered.
- **Real life:** "Newest first" puts Brian's message from 5 minutes ago above Mary's order from this morning.
- **Goes wrong:** order of mixed rows looks wrong -> `mixByTime` reads `createdAt ?? at`; a pill hides a whole kind unexpectedly -> its entry in `ALL_PILL_FOR_KIND`.

---

## UPDATE (Week 31 Day 1, Sales page): shared SQL pieces
*Moved, not changed.* `localDate`, `bag`, `LINE_CATEGORY` and `categoryCondition` now live in [orderLineSql.md](orderLineSql.md) and are imported here, so the Sales products table uses the very same rules. Today's behaviour is unchanged (all 37 Today API tests pass).
