**FILE: apps/api/src/services/customers.service.js** (Week 31 Day 2, Customers page)

RELATED FILES
- [customers.service.js](../../../src/services/customers.service.js) : the code.
- [customersParams.md](customersParams.md) : the options and the day limits.
- [salesStats.service.md](salesStats.service.md) : COUNTED_STATUSES.
- [customers.controller.md](../controllers/customers.controller.md) : calls it with req.db.
- [customers.shape.test.md](../../tests/customers.shape.test.md), [customers.happy-path.test.md](../../tests/customers.happy-path.test.md), [customers.cross-tenant.test.md](../../tests/isolation/customers.cross-tenant.test.md) : the checks.

## WHY THIS FILE EXISTS
"Who are my customers, who is new, who comes back, who has gone quiet?" It reads every customer who has a paid order with orders, spent and last order date, and one customer's order history.

## WHY IMPORTANT
It turns your orders into people you can message, which is how a small shop grows repeat sales.

## DANGER
- `db` must be `req.db`, or one shop reads another's customers.
- Only paid orders (COUNTED_STATUSES) count, so an unpaid cart never makes someone a customer.
- Phones are private to the shop.

## WHAT IT SOLVES
Wanjiru Kamau: 9 orders, KES 38,400, last order 2 days ago, a repeat buyer. Mercy Atieno: last order 74 days ago, gone quiet.

## SYSTEM DESIGN
Layer: service (database reads) with pure shaping functions. `page -> GET /v1/customers -> controller -> [readCustomers] -> Postgres (RLS)`. One grouped pass per customer; 20 rows per page whatever the size of the shop.

## SYSTEM DESIGN PRINCIPLE
Functional core (shape functions are pure); single source of truth (COUNTED_STATUSES, day limits, localDate); parameterised queries; defence in depth (RLS plus req.db).

## RULES
1. A customer here has at least one paid order. 2. Orders and spent count paid orders only. 3. NEW: first paid order fewer than 30 days ago. 4. REPEAT: 2 or more paid orders. 5. GONE QUIET: last paid order 60 or more days ago. 6. Tile totals cover everyone; search narrows only the rows. 7. A page past the end goes to the last page. 8. A bad or other-shop id gives null.

## DECISIONS / TRADEOFFS
Customers who only chatted and never paid are not listed yet. Default sort is spent. A customer can be both repeat and gone quiet. Dates are Nairobi dates.

## HOW TO USE (worked example)
```js
const a = await readCustomers(req.db, { filter: 'quiet', q: '', sort: 'recent', page: 1 });
const one = await readCustomer(req.db, id); // null when it is not this shop's
```

## REUSE IN FUTURE PROJECTS
1. Salon app: clients with bookings. 2. Farm marketplace: buyers with orders. Checklist: this file, params, controller, route, tests; change the counted statuses and table names.

## LINE BY LINE
`FLAGGED` is one query text: `t` is today in Nairobi; `agg` joins customers to their paid orders and groups per customer (count, sum, first and last order); `flagged` adds `is_new`, `is_repeat` and `is_quiet` by comparing dates with the two limits ($2, $3). `ORDER_BY` holds the only sort text that reaches SQL, with name and id as tie-breakers so pages never repeat or skip. `shapeCustomers` turns database text numbers into real numbers and dates into ISO text. `readCustomers` runs the totals (all, new, repeat, quiet) and one page; the filter adds one fixed condition; search is a bound pattern on the name, and on the phone when it has 3 or more digits (0712 is read as 254712). `shapeCustomer` builds the customer page; a customer with no paid orders gets zero stats. `readCustomer` reads the customer, their flags, and their latest 20 orders except unpaid carts, with the product names joined as text.

## WHEN SOMETHING GOES WRONG
Empty list for a busy shop: no order is paid yet or the shop connection is missing. A customer missing: they never paid.

## IF YOU ONLY READ THIS PART
People with at least one paid order, their totals, and new, repeat and gone quiet flags.

## UPDATE (Week 31 Day 2, WhatsApp message builder)
Each list item now carries `lastOrder` (`{ id, createdAt, items }`, or `null`): the customer's newest paid order (paid, packed, sent, delivered), so the web row button can say "your order #3F9A1C on 28 Sept (Floral dress, M)". It is ONE extra query per page (at most 20 customers) using `DISTINCT ON (customer_id)`, and a pure function `withLastOrders(items, rows)` attaches it. Nothing existing changed: `shapeCustomers` returns exactly what it did, the customer page answer is unchanged. Tests: customers.shape.test.js (6), customers.happy-path.test.js (10). Unpaid carts and cancelled orders are never a customer's last order.

LINE BY LINE: `withLastOrders` builds a map from customer id to `{ id, createdAt (ISO), items }`, then returns each item plus `lastOrder` (or null). In `readCustomers`, step 3 reads `pageIds`, skips the query when the page is empty, and runs `SELECT DISTINCT ON (o.customer_id) ... WHERE o.customer_id = ANY($1::uuid[]) AND o.status = ANY($2::text[]) ORDER BY o.customer_id, o.created_at DESC, o.id`. The items text is built exactly like the customer page's.
WHEN SOMETHING GOES WRONG: lastOrder is null for someone with orders -> their orders are not in a counted status. A slow list -> check the order index on customer_id.
