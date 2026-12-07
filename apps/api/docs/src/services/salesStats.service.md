**FILE: apps/api/src/services/salesStats.service.js**

RELATED FILES
- [salesStats.service.js](../../../src/services/salesStats.service.js) the code
- [salesPeriods.js](../../../src/services/salesPeriods.js) the window of each period, guide [salesPeriods.md](salesPeriods.md)
- [sales.controller.js](../../../src/controllers/sales.controller.js) the Sales page endpoint, guide [sales.controller.md](../controllers/sales.controller.md)
- [dashboard.controller.js](../../../src/controllers/dashboard.controller.js) the Overview numbers, guide [dashboard.controller.md](../controllers/dashboard.controller.md)
- Tests: [sales.happy-path.test.js](../../../tests/sales.happy-path.test.js), [dashboard.overview.test.js](../../../tests/dashboard.overview.test.js), [sales.cross-tenant.test.js](../../../tests/isolation/sales.cross-tenant.test.js)

## WHY THIS FILE EXISTS
The Overview and the Sales pages need the same numbers. This file counts them once, so the two pages can never disagree.

## WHY IMPORTANT / DANGER
Money. If an unpaid or cancelled order were counted, the owner would think she earned money she did not. `COUNTED_STATUSES` is the one list that decides what counts, and tests prove an unpaid and a cancelled order stay out.

## WHAT IT SOLVES
"How much did I sell this week, and what sold best?" for Amina's Boutique, plus customers, orders waiting and chats waiting.

## SYSTEM DESIGN
Layer: service. Flow: `Owner browser -> Next.js page -> serverGet -> /v1/sales or /v1/dashboard -> controller -> salesStats.service -> req.db -> Postgres RLS`. In: `req.db` and a checked period word. Out: plain objects with money in whole cents. It never uses a global pool (that would skip row level security) and never puts caller text into SQL. Scale: each query is cut to one shop by RLS and to a date window by indexes `orders_tenant_created_idx` and `order_items_order_idx`. Two requests at once are safe: it only reads.

## RULES
1. Sales = orders in paid, packed, sent, delivered. Not `created` (unpaid), not `cancelled`.
2. A sale belongs to the Nairobi day of `created_at`.
3. Money is whole cents; divide by 100 only for display.
4. Best sellers are grouped by the product name saved on the order.
5. Delivery fees are not in `total_cents`, so they are not sales.

## DECISIONS
- `created_at` is the sale time because no `paid_at` exists. An order is created when the shopper starts paying, usually paid within minutes.
- "Customers" = people with at least one counted order, so a chat that never bought is not a customer.
- "Waiting for a reply" = open chats whose last message came from the customer. There is no read marker yet, so this is more honest than "unread".
- Several small queries instead of one giant one: each is easy to read and test.

## HOW TO USE
```js
import { readSales, readOverview } from '../services/salesStats.service.js';
const sales = await readSales(req.db, '30d');
const overview = await readOverview(req.db);
```

## REUSE IN FUTURE PROJECTS
1. Salon app: `COUNTED_STATUSES` = confirmed and completed bookings; best sellers = best services.
2. Farm marketplace: best sellers = best crops. Change table and column names and the status list.
Copy checklist: this file and `salesPeriods.js`, their tests, the test kit. First test: `npm test -- sales.happy-path`.

## LINE BY LINE
```js
export const COUNTED_STATUSES = ['paid', 'packed', 'sent', 'delivered'];
```
Passed to SQL as `$1` and used as `status = ANY($1::text[])`. Never pasted into the text.
```js
const localDate = (column) => `(${column} AT TIME ZONE 'Africa/Nairobi')::date`;
```
Turns a stored time into the Nairobi calendar day, so a 23:30 sale is on the right day.
```js
WITH w AS (SELECT ${start} AS s, (${days})::int AS d)
```
A one-row table with the first day `s` and the number of days `d` of the window. `start` and `days` come from the fixed strings in `PERIOD_SQL`.
```sql
FROM w CROSS JOIN generate_series(w.s, w.s + (w.d - 1), interval '1 day') AS g(day)
LEFT JOIN orders o ON <nairobi date of o.created_at> = g.day::date AND o.status = ANY($1::text[])
GROUP BY g.day ORDER BY g.day
```
`generate_series` prints every day of the window; `LEFT JOIN` attaches each day's counted orders, or none. So a day with no sales is still a row with 0. The bars never have gaps. `to_char(g.day, 'YYYY-MM-DD')` returns the day as text, so a computer set to Nairobi time cannot shift it by a day.
```sql
... AND date >= w.s - w.d AND date < w.s
```
The period before, of the same length. For "today" it is yesterday; for 7 days it is the 7 days before.
```sql
GROUP BY oi.product_name ORDER BY sold DESC, cents DESC, name LIMIT 5
```
Top 5 by items sold. Ties by money, then name, so the order is always the same.
```js
averageCents: orders > 0 ? Math.round(salesCents / orders) : 0
```
Never divides by zero. A shop with no sales gets 0.
`readCustomers` groups counted orders by customer: total buyers, buyers whose first order was in the last 7 days, and buyers with 2 or more orders. `readOrdersWaiting` counts `status = 'paid'`. `readWaitingReplies` looks at the latest message of each open chat. `readNotSelling` counts live products with no counted sale in 30 days. `readShopFlags` reads `brand_profiles.list_in_marketplace`. `readOverview` runs them together with `Promise.all`.

## WHEN SOMETHING GOES WRONG
- Today's sales are 0 but orders exist: they are `created` (unpaid). Correct.
- A number is a day out: the time zone in [salesPeriods.js](../../../src/services/salesPeriods.js).
- Empty results in a script: you used another connection than `req.db`; row level security hides everything.
- Test 1 of the happy path shows Ghost item money: `COUNTED_STATUSES` lets an unpaid or cancelled order in.

## IF YOU ONLY READ THIS PART
Only paid orders count. Days are Nairobi days. One service feeds both pages. Always pass `req.db`.

## UPDATE (Week 30 Day 5, Selling slowly)
New function readSlowSellers(db, period): up to five live products (active, not deleted) with the fewest items sold in the period, products with no sales first, then A to Z. Returns [{ id, name, sold }]. A sale is matched to a product by the name saved on the order or by one of the product's sizes (the same rule as readNotSelling). Only paid, packed, sent and delivered orders count. Drafts and deleted products are never listed. The id lets the web page link each row to the product. Nothing else in this file changed.

---

## UPDATE (Week 31 Day 1, Sales page): All time
*Added, nothing removed.* `readSales(db, 'all')`: the totals (sales, orders), the comparison and the best sellers cover every counted order. The bars would be hundreds of columns wide, so they show the last 30 days (the 30d window). The totals come from one extra query over all counted orders. **Goes wrong:** All time total equals only 30 days -> the totals query was removed.
