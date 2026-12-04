# stockPageKit.js: test helpers for the Stock page

**FILE:** `apps/api/tests/helpers/stockPageKit.js`   **Added in:** Week 30 Day 5, Batch C1

**RELATED FILES:** [stockPageKit.js](../../../tests/helpers/stockPageKit.js) (code), used by [stock.routes.test.js](../../../tests/stock.routes.test.js), [variants.movements.test.js](../../../tests/variants.movements.test.js), [stock.cross-tenant.test.js](../../../tests/isolation/stock.cross-tenant.test.js)

## WHAT THIS IS
Two helpers. `makeShopProduct(cookie, name, sizes)` creates a product and gives it sizes and stock through the real owner endpoints (`POST /v1/products`, then `PUT /v1/products/:id/variants`), like the product form does. `historyOf(cookie, productId)` reads the stock history.

## HOW TO USE
```js
const dress = await makeShopProduct(cookie, 'Kitenge dress', [{ label: 'M', stock: 3 }, { label: 'L', stock: 5 }]);
const plain = await makeShopProduct(cookie, 'Handbag', [{ label: null, stock: 2 }]);   // one stock number, no sizes
const res = await historyOf(cookie, dress.productId);
```
`makeShopProduct` returns `{ productId, variants }`, where `variants` are the rows the API sent back (`id`, `option1_value`, `stock`, `updated_at`).

## WHEN SOMETHING GOES WRONG
A 201 or 200 expectation failing here = the product or variants endpoint changed shape.

## REUSE IN FUTURE PROJECTS
Build test data through the real API, not the database, so tests also prove the endpoints.

## IF YOU ONLY READ THIS PART
Make a product with sizes in one line; read its history in another.

## UPDATE (Week 30 Day 5, Batch C1b)
One helper added: **`makeBareProduct(cookie, name, extra)`** creates a product with no sizes at all (so it is "not counted"). `extra` may add `{ sku, categoryId }`. It returns the product id. Used by [stock.list.routes.test.md](../stock.list.routes.test.md) and the isolation tests. Real life: the owner added "Cooking oil" and never typed a stock number.
