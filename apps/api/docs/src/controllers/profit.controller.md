# profit.controller.js: the doorman of GET /v1/sales/profit

**File:** `apps/api/src/controllers/profit.controller.js`
**Guide:** `apps/api/docs/src/controllers/profit.controller.md`
**Added:** Week 30 Day 7 (Batch C3)

**RELATED FILES**
- [profit.controller.js](../../../src/controllers/profit.controller.js): the code
- [profit.service.md](../services/profit.service.md): the maths and the query
- [salesPeriods.md](../services/salesPeriods.md): `parsePeriod`
- [sales.routes.md](../routes/sales.routes.md): the route
- [profit.happy-path.test.md](../../tests/profit.happy-path.test.md): tested through the real route

## WHY THIS FILE EXISTS / WHY IMPORTANT
It checks the two things an owner can ask for (period and how many products), refuses bad ones with a normal 400, and sends the service's answer in the usual `{ data, error }` shape. It keeps junk out of the service.

## DANGER
Never read a shop id from the request: `req.db` is already scoped to the signed-in shop by `withTenant`. Never put the limit into SQL text.

## WHAT IT SOLVES
The Overview card asks `?period=month&limit=5`. A typo like `?period=week` gets a clear 400.

## SYSTEM DESIGN
Controller layer. `app.js (requireAuth, withTenant) -> sales.routes -> [profit.controller] -> profit.service -> Postgres`. In: `period` (default 7d, same as the Sales page) and `limit` (default 5). Out: `{ data, error: null }`. Must never run SQL itself.

## RULES
`period` is today, 7d, 30d or month. `limit` is a whole number 1 to 50. Read only.

## LINE BY LINE
```js
function parseLimit(value) {
  if (value === undefined || value === '') return DEFAULT_LIMIT;
  if (typeof value !== 'string' || !/^\d{1,3}$/.test(value)) return null;
  const n = Number(value);
  return n >= 1 && n <= MAX_LIMIT ? n : null;
}
```
Nothing given means 5. Otherwise it must be 1 to 3 digits only (so `2.5`, `-1`, `abc` and arrays fail), then between 1 and 50. `null` means "not allowed". Real life: `?limit=999999` can never ask the database for a huge list.

```js
const period = parsePeriod(req.query.period);
if (period === null) return res.status(400).json({ ... details: { period: 'Use today, 7d, 30d or month' } });
```
The same message the Sales page gives, so the web app treats both alike.

```js
const profit = await readProfit(req.db, period, limit);
res.json({ data: profit, error: null });
```
`req.db` is the shop-scoped connection, so the answer can only contain this shop's lines.

## HOW TO USE
`router.get('/profit', asyncHandler(getProfit));` then `GET /v1/sales/profit?period=month&limit=5`.

## REUSE IN FUTURE PROJECTS
Salon app: `GET /v1/bookings/profit`. Farm marketplace: `GET /v1/sales/profit` per crop. Copy this file and the service, change the names.

## WHEN SOMETHING GOES WRONG
| Symptom | Cause | Fix |
|---|---|---|
| 400 on period | misspelled period | use today, 7d, 30d or month |
| 400 on limit | 0, above 50, or not a whole number | send 1 to 50 |
| 401 | not signed in | sign in |
| 500 | migration 043 not run | run it, check the server log |

## IF YOU ONLY READ THIS PART
Check the two inputs, call the service, send `{ data, error }`. Never touch tenant ids or SQL here.

---

## UPDATE (Week 31 Day 1, Sales page)
*Adjusted.* The 400 message now says "Use today, 7d, 30d, month or all", because the period `all` is valid (the profit rule is the same, over every counted order).
