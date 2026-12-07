**FILE: apps/api/src/controllers/sales.controller.js**

RELATED FILES
- [sales.controller.js](../../../src/controllers/sales.controller.js) the code
- [sales.routes.js](../../../src/routes/sales.routes.js) the route, guide [sales.routes.md](../routes/sales.routes.md)
- [salesStats.service.js](../../../src/services/salesStats.service.js) the numbers, guide [salesStats.service.md](../services/salesStats.service.md)
- [salesPeriods.js](../../../src/services/salesPeriods.js) the period words, guide [salesPeriods.md](../services/salesPeriods.md)
- Tests: [sales.happy-path.test.js](../../../tests/sales.happy-path.test.js), [sales.cross-tenant.test.js](../../../tests/isolation/sales.cross-tenant.test.js)

## WHY THIS FILE EXISTS
The Sales page asks one question: how did I sell in this period? This controller checks the period word and returns the answer.

## WHY IMPORTANT / DANGER
It is the door to money numbers. A bad period is a clear 400, never a guess. It uses `req.db`, so one shop can never read another shop's sales.

## SYSTEM DESIGN
Layer: controller (thin). Flow: `Sales page -> serverGet('/sales?period=30d') -> requireAuth -> withTenant -> getSales -> salesStats.service -> Postgres RLS`. In: `?period=today|7d|30d|month` (default 7d). Out: `{ data, error: null }` or a 400 naming `period`. Never writes SQL, never changes data.

## RULES
GET only. Read only. Period checked first. Money in whole cents.

## HOW TO USE
`GET /v1/sales?period=7d` with the login cookie. Answer: `{ data: { period, salesCents, orders, averageCents, previousSalesCents, days: [...], bestSellers: [...], attention: { low, soldOut, notSelling } } }`.

## REUSE IN FUTURE PROJECTS
Copy for any "report for a period" endpoint: a school's fee collection per term, a salon's bookings per week.

## LINE BY LINE
```js
const period = parsePeriod(req.query.period);
if (period === null) return res.status(400).json({ data: null, error: { code: 'validation', ..., details: { period: 'Use today, 7d, 30d or month' } } });
```
Bad word: a 400 that names the field, like the other endpoints.
```js
const sales = await readSales(req.db, period);
```
All money numbers come from the service.
```js
const [stockAttention, notSelling] = await Promise.all([countStockAttention(req.db), readNotSelling(req.db)]);
res.json({ data: { ...sales, attention: { ...stockAttention, notSelling } }, error: null });
```
The "What to do" box: stock that needs you (the same rule as the Products page) and live products with no sale in 30 days. They run together.

## WHEN SOMETHING GOES WRONG
400 on a good-looking word: it is not in `PERIODS`. 401: not logged in. Zeros for a shop with sales: its orders are unpaid.

## IF YOU ONLY READ THIS PART
Check the word, ask the service, return the numbers. Nothing else.

## UPDATE (Week 30 Day 5, Selling slowly)
GET /v1/sales now also returns slowSellers (from readSlowSellers) for the same period word, next to bestSellers. It is its own query because it must include products with no sales at all. All other fields are unchanged.

---

## UPDATE (Week 31 Day 1, Sales page)
*Added, nothing removed.* The answer of `GET /v1/sales` gains `profit: { profitCents, marginPercent, missingCost }` (from `readProfit`, the same rule as the profit endpoint), for the Profit tile. The 400 message now says "Use today, 7d, 30d, month or all". **Goes wrong:** the Profit tile shows nothing -> `profit` missing from the answer.
