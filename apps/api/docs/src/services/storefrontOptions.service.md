# storefrontOptions.service.js: the public sizes and stock reader

**FILE:** `apps/api/src/services/storefrontOptions.service.js`
**Added in:** Week 30 Day 3, Batch 4c-2a

## 1. WHY THIS FILE EXISTS
Shoppers need to see "this dress comes in S, M, L" and whether each one is in stock. The shop OWNER already has `variants.service.js` for this, but that file returns exact stock numbers. A stranger must never get those. So this file is the **public twin**: same data, but only labels.

## 2. WHY IMPORTANT
- **Privacy.** Exact stock tells a competitor how well you sell. We reveal a number only when it is 3 or fewer ("Only 2 left"), because that helps the sale.
- **Speed.** A shop page has many products. We read all their sizes in ONE query.

## 3. DANGER (read before editing)
1. Never add `stock` to the public object. Test 3 will fail if you do.
2. Never query inside a loop (the N+1 problem).
3. Always call it with `req.db` (the shop-locked connection) so row level security still protects the data.
4. Sold-out sizes ARE returned (the shop page shows them crossed out). Soft-deleted sizes are NOT.

## 4. FLOW

```
shop page request
      |
storefront.controller (4c-2b) collects product ids
      |
readPublicOptions(db, ids) ---- ONE SQL query (LEFT JOIN) ----> flat rows
      |
shapePublicOptions(rows)  (pure: no database)
      |
Map: productId -> { option1_name, option2_name, stock_label, variants:[...] }
```

## 5. EXAMPLE
Database rows (flat, one per size):

| product_id | option1_name | variant_id | option1_value | stock |
|---|---|---|---|---|
| p1 | Size | v1 | S | 3 |
| p1 | Size | v2 | M | 0 |
| p1 | Size | v3 | L | 5 |
| p2 | null | null | null | null |

Result:
```json
{
  "p1": {
    "option1_name": "Size", "option2_name": null, "stock_label": "low",
    "variants": [
      { "id": "v1", "option1_value": "S", "option2_value": null, "price_cents": null, "stock_label": "low",      "left": 3 },
      { "id": "v2", "option1_value": "M", "option2_value": null, "price_cents": null, "stock_label": "sold_out", "left": null },
      { "id": "v3", "option1_value": "L", "option2_value": null, "price_cents": null, "stock_label": "in_stock", "left": null }
    ]
  },
  "p2": { "option1_name": null, "option2_name": null, "stock_label": "in_stock", "variants": [] }
}
```
Notice: L really has 5, but the shopper only learns "in_stock". p2 has no sizes, so it is "not tracked" and counts as available.

## 6. LINE BY LINE

### `shapePublicOptions(rows)` (pure function)
- `trays = new Map()`: one scratch tray per product. Think of a shop assistant sorting a pile of size tags into one tray per dress.
- `for (const row of rows)`: walk every row once.
- First time we see a product we create its tray with the option names, an empty private `stocks` list and an empty public `variants` list.
- `if (row.variant_id === null) continue;`: a LEFT JOIN gives `null` when the product has no sizes. The tray stays empty, so the product ends up with `variants: []`.
- `const label = stockLabel(row.stock)`: the shared rule (0 or less is sold_out, 1 to 3 low, above 3 in_stock) from `utils/stockLabel.js`.
- `tray.stocks.push(row.stock)`: kept privately only to compute the overall product label.
- `tray.variants.push({...})`: the PUBLIC size. There is no `stock` key. `left` holds the number only when `label === 'low'`.
- Final loop copies **only public parts** of each tray into the result. `tray.stocks` is deliberately left behind.
- `productStockLabel(tray.stocks)`: the overall label. Empty list gives `in_stock`; sold out only when every size is sold out; low when the total is 3 or fewer.

### `readPublicOptions(db, productIds)` (database shell)
- Empty list returns an empty Map immediately (no query).
- The SQL:
  - `FROM products p LEFT JOIN product_variants v`: keep every product even with no sizes.
  - `ON v.product_id = p.id AND v.deleted_at IS NULL`: the "not removed" test is in the JOIN, not the WHERE. If it were in the WHERE, a product whose sizes were all removed would vanish from the page instead of showing as "not tracked".
  - `WHERE p.id = ANY($1::uuid[])`: "id is in my list". `$1` is the whole array as ONE parameter, so no string building and no SQL injection.
  - `p.deleted_at IS NULL`: removed products are skipped.
  - `ORDER BY p.id, v.created_at, v.id`: stable order, sizes in the order the owner saved them (the variants service inserts with `clock_timestamp()` to keep that order).

## 7. DECISIONS AND REJECTED ALTERNATIVES
| Decision | Rejected | Why |
|---|---|---|
| Labels only, number only when low | Send `stock` and hide it in the web app | Anything sent to the browser is public |
| One batched query | One query per product | N products would mean N trips; slow under load |
| LEFT JOIN plus pure grouping | JSON aggregation in SQL | Harder to read and test; a pure function is trivial to unit test |
| Public variant id | Hide it | It is a random UUID; Batch 5 needs it to say which size is bought |
| Separate file from owner service | One service with a "public" flag | A forgotten flag would leak numbers; separate files cannot |

## 8. SECURITY AND PERFORMANCE
- Row level security applies because the caller passes `req.db`. A foreign product id simply returns nothing.
- Only the `left` number can leave, and only for low stock.
- One query per page, however many products. Index `product_variants(product_id)` already exists from migration 005.

## 9. HOW TO TEST BY HAND
In `psql` as `rahisisha_user` with a shop selected, run the SQL above with a product id list and compare with what the page receives after 4c-2b. Check: a product with no sizes shows `variants: []`, a size with stock 3 shows `left: 3`, stock 4 shows `left: null`.

## 10. REUSE IN OTHER PROJECTS
The pattern "private facts in, public labels out, in a pure function" works for anything with sensitive numbers: seats left on an event, appointment slots, rooms available. Swap `stockLabel` for your own rule.

## 11. RELATED FILES
- `src/utils/stockLabel.js`: the label rule (single source of truth)
- `src/services/variants.service.js`: the owner twin (exact numbers)
- `src/controllers/storefront.controller.js`: consumer (4c-2b)
- `tests/storefrontOptions.service.test.js`: the proof


---
## ADDED (Week 30 Day 3, Batch 2: safe stock at payment)
**Related:** [stockReservation.service.js](stockReservation.service.md) (owns `HELD_QTY_SQL`) · [checkout.holds.test.js](../../tests/checkout.holds.test.md) test 8 · [ADR-0004](../../../../../capstone/adr/ADR-0004-safe-stock-at-payment.md)

**What changed:** the public stock word now subtracts live holds, so while Mary holds the last dress the page already says "sold out". Formula: `CASE WHEN v.id IS NULL THEN NULL ELSE GREATEST(v.stock - HELD, 0) END`. The CASE matters: `GREATEST` ignores NULL, so without it a product with no size rows would wrongly show 0.

**When something goes wrong:** a product that is not tracked shows "sold out" -> the CASE guard was removed. A held item still shows "in stock" -> `HELD_QTY_SQL` is not applied.

**Nothing removed:** the word rules (`in_stock`, `low`, `sold_out`) are unchanged.
