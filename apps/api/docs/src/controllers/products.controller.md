# products.controller.js

**Location:** `apps/api/src/controllers/products.controller.js`

---

## WHY THIS FILE EXISTS

It holds the **work** for each `/v1/products` address: check the input, ask the database, send the answer.

Routes only point to it. Controllers do the thinking.

---

## WHY IMPORTANT

This is where products are created, read, changed and removed. It is also where tenant safety can be broken by one careless line.

---

## DANGER

- Using `pool.query` instead of `req.db` skips the tenant check.
- Forgetting `tenant_id` in an INSERT saves a row that RLS cannot place.
- Taking `tenant_id` from the request body lets one shop pretend to be another.

---

## WHAT IT SOLVES

Five endpoints: list (with cursor pagination), create, get one, update, soft delete.

---

## SYSTEM DESIGN PRINCIPLE

- **Validate before the database** (zod).
- **Always `req.db`**, never `pool.query`.
- **Identity from the token** (`req.tenantId`), not from the body.
- **Soft delete** keeps history safe.
- **Money as integer cents.**

---

## WHERE YOU WILL USE THIS IN FUTURE PROJECTS

Any CRUD resource: customers, invoices, bookings, tickets. Copy the pattern.

---

## TRADEOFFS

- **Cursor pagination** is stable and fast, but you cannot jump to "page 20".
- **Soft delete** keeps history, but every query must remember `deleted_at IS NULL`.
- **`COALESCE` PATCH** is simple, but you cannot set a field to `null` on purpose.

---

## HOW TO USE

Routes import the functions and wrap each in `asyncHandler`:

```js
router.get('/', asyncHandler(listProducts));
```

---

## THE FUNCTIONS, ONE BY ONE

### validationError(res, zodError)

Turns zod's list of problems into the standard sad note:

```json
{ "error": { "code": "validation", "message": "Request validation failed",
             "details": { "name": "Required" } } }
```

- Loops over `zodError.issues`.
- Uses `issue.path.join('.')` as the key, so nested fields like `items.0.quantity` each get their own line.
- Always status **400**.

### listProducts: GET /v1/products

- `limit` is capped at 100 so nobody can ask for 10,000 rows.
- Fetches **limit + 1** rows. If the extra row arrives, there is a next page.
- `nextCursor` is the id of the last row we return, or `null` on the last page.
- `WHERE deleted_at IS NULL AND ($1::uuid IS NULL OR id > $1) ORDER BY id`.

**Think of it like this:** a bookmark. "Give me 10 after this one."

### createProduct: POST /v1/products

- `safeParse` validates without throwing.
- Defaults: `sku = null`, `description = null`, `status = 'draft'`.
- INSERT includes `tenant_id` from `req.tenantId`.
- Returns **201**.
- Duplicate SKU in the same shop (Postgres `23505`) returns **409**. Other errors are re-thrown so the central handler answers.

### getProduct: GET /v1/products/:id

- Returns **404** if not found, soft-deleted, **or belonging to another tenant** (RLS hides it).
- Same answer in all cases, so a thief cannot tell whether an ID exists.

### updateProduct: PATCH /v1/products/:id

- `ProductCreate.partial()` makes every field optional.
- `COALESCE($1, name)` means "use the new value, or keep the old one".
- `?? null` turns `undefined` into `null` so the query works.

### deleteProduct: DELETE /v1/products/:id

- **Soft delete:** sets `deleted_at = NOW()`.
- Old orders still make sense because the product row still exists.
- Returns **204** with no body, or **404** if nothing matched.

---

## KNOWN POINTS TO WATCH

- `priceCents` uses `.nonnegative()`, so **0 is allowed**. Change to `.positive()` if free products should be refused.
- Not found / duplicate responses have no `code` field. Only validation errors are required to.

## ADDED IN BATCH 4a-1 (Week 30 Day 3): CATEGORY

- `ProductCreate` accepts `categoryId` (uuid, `null` allowed). It must be a real, active category; `refusedCategory()` answers 400 `{error:{code:'validation', details:{categoryId:'Unknown category'}}}` otherwise.
- Create stores `category_id`. The list returns `category_id`.
- Update uses the same three-way rule as the photo: not sent = keep, an id = set it, `null` = clear it (`CASE WHEN $9::boolean THEN $10::uuid ELSE category_id END`).
- Proved by `tests/products.category.test.js`.

## ADDED IN BATCH 4a-3 (Week 30 Day 3): OWNER LIST BY CATEGORY

- `GET /v1/products` accepts `?category=<slug>` or `?category=none` (products with no aisle). A badly shaped word is a 400 with `details.category`; a well-shaped unused word returns an empty list.
- Every product in the list now also carries `category_name` (null when it has no aisle), by a LEFT JOIN, so the owner page needs no second request.
- New handler `listProductCategories`: `GET /v1/products/categories` answers `{ categories: [{slug, name}], uncategorised }` for the owner's filter buttons (drafts and archived included).
- Nothing removed; the existing columns and the cursor paging are unchanged.

## ADDED IN BATCH 4c-3a (Week 30 Day 3): STOCK LINE ON THE OWNER LIST

- `GET /v1/products` now returns three extra fields on every product: `stock_label` (`in_stock`, `low` or `sold_out`), `stock_total` (the real number, because this is the owner's own list) and `sizes_count`.
- They come from `services/stockSummary.service.js` with ONE extra query for the whole page (never one per product).
- A product with no size rows is "stock not tracked": `in_stock`, `stock_total: null`, `sizes_count: 0`. Products created before the sizes feature look exactly as before.
- In the code: the page of rows is now called `page`, and `data` is each row with the summary merged in (`{ ...r, ...(summaries.get(r.id) ?? NOT_TRACKED) }`). The cursor still comes from the last row of the page, so paging is unchanged.
- Security: the real total is only on this owner route. The public storefront never gets it (it gets labels only, from `storefrontOptions.service.js`).
- Proved by `tests/products.stock.test.js` and `tests/stockSummary.service.test.js`.
- Nothing removed; no existing field changed.

---
## ADDED (Week 30 Day 3, Products page, step 1)
**RELATED FILES (new):** [productFilters.js](../services/productFilters.md) (the filter words and SQL) · [productCounts.service.js](../services/productCounts.service.md) (pill numbers) · [037 migration guide](../../../../../docs/sql/migrations/037_product_marketplace_flag.md) · tests [products.listing.test.js](../../tests/products.listing.test.md), [productFilters.test.js](../../tests/productFilters.test.md), [products.listing.cross-tenant.test.js](../../tests/isolation/products.listing.cross-tenant.test.md)

**What changed (nothing removed):**
1. `listInMarketplace` (true/false) is accepted on create and PATCH, and every product in the list and in "get one" carries `list_in_marketplace`. Off by default.
2. `GET /v1/products` accepts `?show=visible|hidden`, `?marketplace=yes|no`, `?stock=low|out|none` and `?q=<search>` next to `limit`, `cursor` and `category`. A bad word is a 400 with `details` naming the field.
3. New handler `getProductCounts` for `GET /v1/products/summary`: `{ all, visible, hidden, marketplace, low, soldOut, notCounted }`.

**In the code:**
- `ProductCreate` gets `listInMarketplace: z.boolean().optional()`. Because PATCH uses `ProductCreate.partial()`, the same line covers both.
- `createProduct`: `listInMarketplace = false` by default, written as `$9` in the INSERT.
- `updateProduct`: `list_in_marketplace = COALESCE($11::boolean, list_in_marketplace)` and the argument is `listInMarketplace ?? null`. DANGER: `?? null` only turns "not sent" into null. Writing `|| null` would turn `false` into "keep", and the owner could never switch a product off (test 5 guards it).
- `listProducts`: calls `parseProductFilters(req.query)` first (400 on a bad word); the SQL gets `${STOCK_TOTALS_JOIN}` and `${FILTER_SQL}`; the parameter list is `[cursor, limit+1, category, show, marketplace, stock, likePattern(q), LOW_STOCK_AT]`.
- `getProductCounts`: one line over `readProductCounts(req.db)`.

**If something goes wrong:** pill number differs from its list -> a rule exists in two places (keep it only in `productFilters.js`); a 500 on every product call after deploy -> migration 037 not applied to that database.


---

## UPDATE (Week 30 Day 5): list order

`listProducts` now builds its cursor condition and `ORDER BY` from `SORT_SQL[f.sort]` ([productFilters.js](../../../src/services/productFilters.js)) instead of `p.id > $1` and `ORDER BY p.id`. Default is newest first. New query word `?sort=newest|oldest`. The cursor is unchanged for callers (still the last id), so the web app's cursor check keeps working. Tests: [products.sort.test.md](../../tests/products.sort.test.md).

---

## UPDATE (Week 31 Day 5): the plan limit

`createProduct` now asks `checkProductRoom` ([plan.service.md](../services/plan.service.md)) after the category check and before the INSERT. If the shop's plan limit is switched on and the shop is full, it answers `403 plan_limit_reached` with the friendly sentence and saves nothing. While `PLAN_LIMITS_ENFORCED` is not exactly `true` (the default, the testing setting) the check always says yes, so nothing changes for current shops. Existing products are never hidden or deleted when a limit is hit. Tests: [plan.routes.test.md](../../tests/plan.routes.test.md).
