# salesCategories.service.js

**FILE: apps/api/src/services/salesCategories.service.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [src/services/salesCategories.service.js](../../../src/services/salesCategories.service.js) : the code itself.
- [apps/api/docs/src/services/salesCategories.service.md](salesCategories.service.md) : its own guide
- [apps/api/tests/reportsMoney.happy-path.test.js](../../../tests/reportsMoney.happy-path.test.js) : tested by (two shops)
- [apps/api/src/controllers/reportsMoney.controller.js](../../../src/controllers/reportsMoney.controller.js) : calls readSalesByCategory
- [apps/api/src/services/orderLineSql.js](../../../src/services/orderLineSql.js) : LINE_CATEGORY (the join from an order line to its category) and localDate
- [apps/api/src/services/salesStats.service.js](../../../src/services/salesStats.service.js) : COUNTED_STATUSES, the one list of statuses that count as sold (the Sales page uses it too)
- [apps/api/src/services/salesProducts.service.js](../../../src/services/salesProducts.service.js) : the Sales page, which groups the same lines by product
- [apps/api/src/services/reportRange.js](../../../src/services/reportRange.js) : makes the { from, to } days

## WHY THIS FILE EXISTS

An owner asks "what kind of product earns me the most?". This groups what was sold by category.

## WHY IMPORTANT

It guides what to stock more of. It must agree with the Sales page, which counts the same orders the same way.

## DANGER

1. A different list of "sold" statuses would disagree with Sales. 2. Dropping products that have no category would make the total smaller than the real sales: they go under "No category".
  3. The category join must be the shared one, or a renamed product gets counted in the wrong category.

## WHAT IT SOLVES

Real life: Dresses KES 41,000, Shoes KES 22,500, Bags KES 12,300, and KES 2,100 under No category, for this month.

## SYSTEM DESIGN PRINCIPLE

Single source of truth (COUNTED_STATUSES, LINE_CATEGORY, localDate); parameterised queries.

## SYSTEM DESIGN

Architecture: service layer, read only, tenant-locked client. Flow: Reports page -> GET /v1/reports/sales-categories -> controller -> [readSalesByCategory] -> Postgres.
  In: db and { from, to }. Out: { totals, categories }. Must never: write, or build HTTP replies.
  Scale: one grouped query over one shop's order lines within at most 366 days.

## RULES

1. Counted statuses only. 2. The day is the day the order was placed (like the Sales page). 3. Money = quantity times the unit price saved on the line. 4. Biggest first; No category is a normal row.

## WHY IT IS USED

Called by the Sales by category report page.

## PRACTICAL EXAMPLE

await readSalesByCategory(req.db, { from: '2026-12-01', to: '2026-12-09' }) -> { totals: { cents: 7790000, units: 61 }, categories: [{ slug: 'dresses', name: 'Dresses', units: 28, cents: 4100000 }, ...] }

## DECISIONS

Day of the order, not the day it was paid, so this report matches the Sales page; the Payments report is the one that follows money received.

## WHERE USED

reportsMoney.controller.js (getSalesCategories).

## TRADEOFFS

Gain: matches Sales. Cost: an order placed on 30 November and paid on 2 December counts in November here but in December in the Payments report. Say so on the page.

## HOW TO USE

await readSalesByCategory(req.db, range) and send it.

## REUSE IN FUTURE PROJECTS

1. A farm produce marketplace: sales by crop type. 2. A salon app: takings by service type. Swap LINE_CATEGORY for your category join.
  Copy checklist: this file, orderLineSql.js, the counted statuses; first test to run: reportsMoney.happy-path.test.js.

## WHEN SOMETHING GOES WRONG

Symptom: total differs from Sales for the same days. Cause: different statuses or day rule. Compare COUNTED_STATUSES and the day column with salesProducts.service.js.
  Symptom: everything is under No category. Cause: the products have no category; add categories on the Products page.

## EXPLAINED PIECE BY PIECE

One query groups sold lines by category; the totals are added up from those rows.

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import { LINE_CATEGORY, localDate } from './orderLineSql.js';
import { COUNTED_STATUSES } from './salesStats.service.js';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
export async function readSalesByCategory(db, { from, to }) {
  // Real life: Dresses, 28 units, KES 41,000. "No category" comes from lines whose product has no category.
  const { rows } = await db.query(
    `SELECT COALESCE(lc.slug, 'none') AS slug,
            COALESCE(lc.name, 'No category') AS name,
            SUM(oi.quantity)::int AS units,
            SUM(oi.quantity::bigint * oi.unit_price_cents)::bigint AS cents
       FROM order_items oi
       JOIN orders o ON o.id = oi.order_id ${LINE_CATEGORY}
      WHERE o.status = ANY($1::text[])
        AND ${localDate('o.created_at')} BETWEEN $2::date AND $3::date
      GROUP BY lc.slug, lc.name
      ORDER BY 4 DESC, 2 ASC`,
    [COUNTED_STATUSES, from, to],
  );
  const categories = rows.map((r) => ({ slug: r.slug, name: r.name, units: r.units, cents: Number(r.cents) }));
  return {
    totals: { cents: categories.reduce((n, c) => n + c.cents, 0), units: categories.reduce((n, c) => n + c.units, 0) },
    categories,
  };
}
```

readSalesByCategory(db, { from, to }). db MUST be the tenant-scoped connection (req.db).

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Symptom: total differs from Sales for the same days. Cause: different statuses or day rule. Compare COUNTED_STATUSES and the day column with salesProducts.service.js.
  Symptom: everything is under No category. Cause: the products have no category; add categories on the Products page.

## If you only read this part

- **Why This File Exists:**   An owner asks "what kind of product earns me the most?". This groups what was sold by category.
- **What It Solves:**   Real life: Dresses KES 41,000, Shoes KES 22,500, Bags KES 12,300, and KES 2,100 under No category, for this month.
- **How To Use:**   await readSalesByCategory(req.db, range) and send it.
