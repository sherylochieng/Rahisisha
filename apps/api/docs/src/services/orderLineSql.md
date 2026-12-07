# **apps/api/src/services/orderLineSql.js**: the SQL pieces Today and Sales share

*(Week 31 Day 1, Sales page)*

**RELATED FILES**
- [apps/api/src/services/orderLineSql.js](../../../src/services/orderLineSql.js): the code this guide explains.
- [today.service.md](today.service.md): uses all four pieces (they were moved here from that file, unchanged).
- [salesProducts.service.md](salesProducts.service.md): uses them for the Sales products table.
- Test: [orderLineSql.test.md](../../tests/orderLineSql.test.md).

## WHY THIS FILE EXISTS
Today and the Sales products table both need "the Nairobi day of a time", "a bag of numbered query values" and "the category of an order line". Two copies would drift; one file keeps them equal.

## WHY IMPORTANT
The category rule decides which products an owner sees when she filters by category. The bag keeps every typed word out of the SQL text (the defence against SQL injection).

## DANGER
Changing a piece changes BOTH pages. A wrong `$n` number binds the wrong value. Never put a visitor's text into `LINE_CATEGORY` or `categoryCondition`: only values passed through `bag.add`.

## WHAT IT SOLVES
"Kitenge dress" sold from the phone has no size, but the shop has a product called Kitenge dress, so its category is found, the same way on Today and on Sales.

## SYSTEM DESIGN
Layer: service helper (strings and a tiny counter; no database call). Flow: `today.service / salesProducts.service -> [orderLineSql] -> SQL text + values -> Postgres (RLS)`. In: a column, a value or a slug. Out: SQL text. Never: runs a query or reads the clock. One shop or 10,000: no cost.

## SYSTEM DESIGN PRINCIPLE
DRY, single source of truth, parameterised queries, functional core.

## RULES
1. `bag().add` returns `$1, $2...` in the order values were added. 2. `LINE_CATEGORY` needs the order line aliased `oi` and defines `lv`, `lp`, `lc`. 3. `categoryCondition(b, 'none')` means no category or an unknown product.

## DECISIONS
A size's product wins; otherwise the oldest live product with the same saved name (orders store the NAME, not an id). Tradeoff: two products with the same name count as one.

## LINE BY LINE
```js
export const localDate = (column) => `(${column} AT TIME ZONE 'Africa/Nairobi')::date`;
```
Turns a timestamp column into its Nairobi calendar day. Real life: a sale at 23:30 on Thursday counts for Thursday, not Friday (UTC).
```js
export function bag() { const list = []; return { list, add(value) { list.push(value); return `$${list.length}`; } }; }
```
`add` stores a value and returns its placeholder. `list` goes to `db.query(text, list)`. One bag per query: reusing one continues the numbering and the query fails.
```js
export const LINE_CATEGORY = `LEFT JOIN product_variants lv ... LEFT JOIN products lp ... LEFT JOIN categories lc ...`;
```
Finds an order line's category: through its size's product if the size is known, else through the oldest live product with the same name. LEFT JOINs keep lines whose product is gone (they become "No category").
```js
export const categoryCondition = (b, slug) => (slug === 'none' ? 'lc.id IS NULL' : `lc.slug = ${b.add(slug)}`);
```
"No category" is a plain test; any other slug is a bound value.

## HOW TO USE
```js
const b = bag();
const sql = `SELECT ... FROM order_items oi ${LINE_CATEGORY} WHERE ${categoryCondition(b, 'shoes')}`;
await db.query(sql, b.list);
```

## REUSE IN FUTURE PROJECTS
- Salon app: report by service category; copy `bag` and the join, rename the tables. - School fee app: fee line to fee category is the same shape.
- Checklist: this file, its test, the callers; first test: `tests/orderLineSql.test.js`. Specific to Rahisisha: the Nairobi zone and table names. General: `bag`.

## WHEN SOMETHING GOES WRONG
| Symptom | Cause | Where | Fix |
|---|---|---|---|
| "bind message supplies N parameters" | a bag reused for two queries | the caller | one bag per query |
| Product under No category though it has one | the name on the order line differs from the product name | `LINE_CATEGORY` fallback | rename or add a product id later |

## IF YOU ONLY READ THIS PART
Four shared SQL pieces: Nairobi day, numbered values, order line to category, category test. Change them once, both pages follow.
