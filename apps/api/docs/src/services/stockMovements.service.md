# stockMovements.service.js: the stock history writer and reader

**FILE:** `apps/api/src/services/stockMovements.service.js`   **Added in:** Week 30 Day 5, Batch C1

**RELATED FILES**
- [stockMovements.service.js](../../../src/services/stockMovements.service.js) (the code)
- [stockList.service.js](../../../src/services/stockList.service.js) (the Stock list; uses `sizeLabel`) and its guide [stockList.service.md](stockList.service.md)
- [variants.service.js](../../../src/services/variants.service.js) (the product form save writes `adjustment` lines through `recordMovement`)
- [stock.controller.js](../../../src/controllers/stock.controller.js) (calls `addStock` and `readStockHistory`)
- [stockReservation.service.js](../../../src/services/stockReservation.service.js) (checkout writes the `sale` lines)
- Tests: [stock.routes.test.js](../../../tests/stock.routes.test.js), [variants.movements.test.js](../../../tests/variants.movements.test.js), [stock.cross-tenant.test.js](../../../tests/isolation/stock.cross-tenant.test.js)
- Table: `inventory_movements` in `sql/SCHEMA.sql` (table 12)

## 1. WHY THIS FILE EXISTS
The table `inventory_movements` was built so "why is stock at 3?" has a real answer, but only a paid order wrote to it. This file writes the other lines (stock the owner received, stock corrected in the product form) and reads a product's history.

## 2. WHY IMPORTANT
A stock number and its history must never disagree. Every change to `product_variants.stock` writes its line in the **same transaction**, so both happen or neither does.

## 3. DANGER
- Adding a new place that changes stock without calling `recordMovement` leaves a hole in the history.
- `addStock` must stay one atomic `UPDATE ... SET stock = stock + n`. "Read, add, write" would lose a count when two people add at once (test 10).
- The `type` must be one of the five the table allows (`sale, release, adjustment, return, import`), or the database refuses the line.
- Never use a global pool here. Only `req.db`, which carries the shop (row level security).

## 4. WHAT IT SOLVES
Amina counts 12 handbags but the screen says 9. The history shows `+4 Changed in the product form, Tuesday` among the sales, so she sees where the difference came from.

## 5. SYSTEM DESIGN
Layer: service.
```
Stock page -> /v1/stock/... -> stock.controller -> stockMovements.service (YOU ARE HERE) -> req.db -> Postgres (RLS)
Product form -> PUT /variants -> variants.service -> recordMovement (YOU ARE HERE)
```
In: `req.db` and values the controller already checked. Out: plain objects. Never: raw SQL from callers, or a shop id from the request. Scale: reads use the index `inventory_movements_variant_idx`; the history is limited to 50 lines. 10,000 shops each see only their own rows through RLS.

## 6. SYSTEM DESIGN PRINCIPLE
Audit trail (append only), atomicity (number and line in one transaction), single source of truth (`MOVEMENT_TYPES`), defence in depth (RLS + `req.db` + the table's CHECKs + a check before the database).

## 7. RULES
1. Quantity is signed: positive = stock added, negative = stock removed. Zero writes nothing.
2. Received stock is `import`; a hand correction is `adjustment`; checkout writes `sale`.
3. Stock can not pass 100,000 (the table's CHECK); `addStock` refuses first with `too_much`.
4. Lines are never edited or deleted. A mistake is fixed by a new line.
5. Adding stock also sets `updated_at`, so an old product form is refused as stale instead of wiping the new stock.

## 8. PRACTICAL EXAMPLE
`addStock(db, variantId, 10, 'From Gikomba')` -> `{ stock: 12, movement: { type: 'import', quantity: 10, note: 'From Gikomba' } }`.

## 9. DECISIONS
- No new table and no migration: the existing table already had the right shape and RLS.
- Used `import` for received stock and `adjustment` for corrections so no new `type` (which would need a migration).
- `created_at = clock_timestamp()` so lines written in one save keep their order (the default `NOW()` is the same for the whole transaction).

## 10. WHERE USED
`stock.controller.js` (Add stock, history) and `variants.service.js` (form saves).

## 11. TRADEOFFS
History before this feature is only the sales (older changes were never written). Starting from today is honest; old numbers can not be rebuilt accurately.

## 12. HOW TO USE
```js
import { addStock, readStockHistory, recordMovement } from '../services/stockMovements.service.js';
const r = await addStock(req.db, variantId, 10, 'From Gikomba');   // { stock, movement }
const h = await readStockHistory(req.db, productId);               // { product, items } or null
await recordMovement(req.db, { variantId, type: 'adjustment', quantity: 4, note: 'Stock count' });
```

## 13. REUSE IN FUTURE PROJECTS
- Salon selling shampoo: type `sale` when a client buys, `import` when a delivery arrives.
- Farm marketplace: `import` = harvest brought in, `adjustment` = spoilage.
Copy the table, this file and its tests; rename "variant". Rahisisha specific: sizes (variants) and RLS by shop. General: signed quantity, a reason, never edit.

## 14. WHEN SOMETHING GOES WRONG
| Symptom | Likely cause | Where to look |
| --- | --- | --- |
| Add stock worked but history is empty | the INSERT left the transaction | `addStock` |
| `too_much` on a small number | stock already near 100,000 | the size's stock |
| Editing sizes leaves no history | the hook in `variants.service.js` was removed | `replaceVariants` |
| Two lines out of order | `created_at` is not `clock_timestamp()` | `recordMovement` |

## 15. LINE BY LINE
- `MAX_STOCK = 100000`: the table's own limit, so we answer before the database has to.
- `MOVEMENT_TYPES`: the five words the table accepts. `recordMovement` throws early for anything else.
- `class StockError`: a named error (`not_found`, `too_much`) so the controller can answer 404 or 409.
- `recordMovement`: inserts one line. The shop id comes from `current_setting('app.current_tenant')`, exactly like checkout, so a caller can never write for another shop. Returns `null` for a zero quantity.
- `addStock`: `BEGIN`; one `UPDATE ... stock = stock + $2 ... AND stock + $2 <= $3 RETURNING stock`; if no row changed, a second query tells "no such size" from "would pass the limit" and rolls back; otherwise `recordMovement` with `import`; `COMMIT`. The `catch` rolls back for anything that is not already a handled `StockError`.
- `sizeLabel`: `M`, `M / Floral` or `null` (no sizes).
- `readStockHistory`: finds the product (RLS hides other shops, so "not yours" is `null`), then reads the lines newest first joined to the size, with `orderId` set only for sales.

## 16. IF YOU ONLY READ THIS PART
One writer and one reader for the stock history. Every stock change writes its line in the same transaction. Test: `npm test -- stock.routes`.
