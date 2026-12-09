# lib/api.js: the owner area's API client

**FILE:** `apps/web/src/lib/api.js`   **Updated in:** Week 30 Day 3, Batch 4c-3b (this guide covers only the 4c-3b additions; the file header explains the rest)

## ADDED IN BATCH 4c-3b
1. **`err.code`**: the API's short machine word from `{error:{code}}` (`stale`, `duplicate`, `validation`, `not_found` ...), stapled to the thrown error beside `status` and `details`. Needed because "someone else saved first" and "two rows are the same" both arrive as HTTP 409 and need different messages.
2. **`api.saveVariants(productId, body)`**: `PUT /products/:id/variants`. Replaces the product's whole sizes table in one request (the API either applies all rows or refuses the whole thing). Body comes from `sizesToBody` in `lib/sizesTable.js`.

Nothing else changed. Real life: the counter gets one new form to hand over (the stock sheet) and the clerk now writes the reason code on every refusal slip.

## ADDED IN FEATURE 3 (Week 30 Day 3)
**`api.savePhotos(productId, body)`**: `PUT /products/:id/photos`. Replaces the product's whole photo list in one request. `body` is `{ photos: [address, ...] }` (at most 3, the first is the cover), built by `photosToBody` in `lib/photoRules.js`. The API checks every address belongs to this shop, keeps the cover (`image_url`) in step with the first photo, and answers `{ data: { photos: [{ id, url, position }] } }`. On a 400 the thrown error carries `err.details.photos` (the reason in one short sentence), which `photoErrorText` turns into plain words. Nothing else changed. Real life: handing the display board's new set of photos over the counter in one go.

## ADDED IN PRODUCTS PAGE STEP 2a (Week 30 Day 3)
**`api.getVariants(productId)`**: `GET /products/:id/variants`. Reads the product's current stock sheet (choice names, rows, stock, `updated_at`). The quick stock panel calls it each time it opens so the numbers are never old. Nothing removed.

## ADDED (Delivery tracker)

Three owner methods, appended at the end of `api`:
- `getOrderDetail(id)`: GET /orders/:id/detail.
- `saveDeliveryFee(id, deliveryFeeCents)`: PATCH /orders/:id/delivery-fee (cents; null clears; 400 details.deliveryFeeCents; 409 order_not_open).
- `updateOrderStatus(id, status)`: PATCH /orders/:id with { status } (the API's existing status route).
Used by [OrderActions.md](../components/owner/OrderActions.md).

## ADDED (Week 30 Day 4, owner Orders screen)

Four owner methods appended to `api`, and one existing method widened:
- `listOrders(query)`: GET /orders?... Takes the text built by `toQueryString` in [ownerOrdersView.md](ownerOrdersView.md) (status, view, q, sort, paidOnly, limit, cursor). Answers `{ data, nextCursor }`.
- `getOrdersOverview()`: GET /orders/overview. The numbers for the cards and chips: counts per status, new, needs fee message, today.
- `markOrderOpened(id)`: PATCH /orders/:id/opened. Clears the New tag. Safe to repeat.
- `markMessageSent(id, step)`: PATCH /orders/:id/messages. Saves the "Messaged" tick for one of the six steps. Safe to repeat.
- `updateOrderStatus(id, status, extra = {})`: the only changed line. `extra` is merged into the body, so `{ courierName, courierRef }` can travel with `sent`. Callers that pass two arguments behave exactly as before.
Used by [OwnerOrdersScreen.md](../components/owner/orders/OwnerOrdersScreen.md), [OrderDetailPanel.md](../components/owner/orders/OrderDetailPanel.md), [OrderStatusActions.md](../components/owner/orders/OrderStatusActions.md) and the hooks [useOwnerOrdersList.md](../hooks/useOwnerOrdersList.md), [useOrdersOverview.md](../hooks/useOrdersOverview.md).

## UPDATE (Week 30 Day 5, Batch C1: the Stock page)
Two owner methods added to `api` (nothing existing changed):
- `addStock(variantId, body)`: POST /stock/variants/:variantId/add with `{ quantity, note? }`. Adds to the current stock atomically and writes a history line. Answers `{ data: { stock, movement } }`; 404 not found, 400 bad number, 409 too much.
- `getStockHistory(productId)`: GET /stock/products/:productId/history. Answers `{ data: { product, items } }`, newest first, up to 50 lines.
Used by [useAddStock.md](../hooks/useAddStock.md) and [useStockHistory.md](../hooks/useStockHistory.md).

## UPDATE (Week 30 Day 5, Batch C1b)
Added `api.countStock(productId, body)`: `POST /stock/products/:id/count` with `{ quantity }`; answers `{ variantId, stock }`. It is the first count of a product with none. A product that already has a count is refused with 409 (use `addStock`). Used by [useCountStock.md](../hooks/useCountStock.md). Nothing existing changed.


## UPDATE (Week 30 Day 5, Batch C1b)
Added `api.countStock(productId, body)`: `POST /stock/products/:id/count` with `{ quantity }`; answers `{ variantId, stock }`. It is the first count of a product with none. A product that already has a count is refused with 409 (use `addStock`). Used by [useCountStock.md](../hooks/useCountStock.md). Nothing existing changed.


## UPDATE (Week 30 Day 5, Batch C1b)
Added `api.countStock(productId, body)`: `POST /stock/products/:id/count` with `{ quantity }`; answers `{ variantId, stock }`. It is the first count of a product with none. A product that already has a count is refused with 409 (use `addStock`). Used by [useCountStock.md](../hooks/useCountStock.md). Nothing existing changed.


## UPDATE (Week 30 Day 5, Batch C1b)
Added `api.countStock(productId, body)`: `POST /stock/products/:id/count` with `{ quantity }`; answers `{ variantId, stock }`. It is the first count of a product with none. A product that already has a count is refused with 409 (use `addStock`). Used by [useCountStock.md](../hooks/useCountStock.md). Nothing existing changed.

---

## UPDATE (Week 30 Day 5, Batch C1c web): reduceStock and recountStock

**New related files:** [useUpdateStock.js](../../../src/hooks/useUpdateStock.js) (the only caller; guide [useUpdateStock.md](../hooks/useUpdateStock.md)).

- `api.reduceStock(variantId, { quantity, reason, note? })` -> `POST /v1/stock/variants/:id/reduce`. Answers `{ data: { stock, movement } }`. Asking for more than you have answers 409 with "You only have N, so you cannot reduce by M". Real life: two handbags broke, take them off.
- `api.recountStock(variantId, { quantity, note? })` -> `POST /v1/stock/variants/:id/recount`. Answers `{ data: { stock, before, difference, movement } }`; `movement` is `null` when the count equals the page. Real life: page says 12, shelf has 9.

Both use the same `request()` helper and error shape as `addStock`. Nothing existing changed. If either answers 404 the API is not deployed yet (or the size id is from another shop).

## UPDATE (Week 31 Day 2, Add costs)
New method `api.saveCosts(items, backfill = false)`: POSTs `{ items: [{ name, costCents }], backfill }` to `/v1/costs` and answers `{ data: { results: [{ name, variantsUpdated, linesFilled, futureReady }] } }`. It is called only by [useAddCosts.md](../hooks/useAddCosts.md). A 400 carries `.details` naming the wrong row (for example `items.2.costCents`).

## Week 31 Day 3 additions (How customers buy)

Added `api.markOrderPaid(id, body)` -> POST /orders/:id/mark-paid with `{}` or `{ code }`. Used by useMarkPaid.js.
