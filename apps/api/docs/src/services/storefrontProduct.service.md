# storefrontProduct.service.js: reading ONE product for the public product page

**FILE:** `apps/api/src/services/storefrontProduct.service.js`   **Added in:** Week 30 Day 3, Feature 3b (the product page)
**Tests:** `apps/api/tests/storefrontProduct.service.test.js` (9, no database), `apps/api/tests/storefrontProduct.routes.test.js` (13, real database)

## 1. WHY THIS FILE EXISTS
The shop window (`storefront.controller.js`) lists many products with a little information each. The product page needs everything about ONE product: its name, price, description, up to 3 photos, and its sizes with stock words. This file reads that, in one place.

## 2. WHY IMPORTANT
A stranger reads this. It is the second place (after the shop window) where tenant data leaves the building without a login, so it must show only what the owner is selling and nothing private.

## 3. DANGER
1. A draft, archived or removed product must not come out. Only `status = 'active'` and `deleted_at IS NULL`.
2. Raw stock numbers must not come out (a rival could read how much you hold). Only the words `in_stock`, `low`, `sold_out`, and the number left only when `low`. That part is done by the shared `readPublicOptions`.
3. Photos the owner has not approved must not come out (`approved = TRUE`).
4. It must use the shop-locked `db` handed in by the controller (`req.db`), never the global pool. Then another shop's product id finds nothing.

## 4. WHAT IT SOLVES
`readPublicProduct(db, productId)` returns `{ id, name, description, price_cents, photos: [{ url, position }], stock_label, options }` or `null`.

## 5. SYSTEM DESIGN PRINCIPLE
**Public endpoints expose the minimum** and **reuse, do not copy** (DRY). Sizes and stock words come from the SAME function the shop window uses, so a size can never say "Few left" on the card and "In stock" on its own page.

## 6. RULES
1. Only active, not-deleted products.
2. Only approved photos, seat order, at most 3 (`PUBLIC_PHOTO_MAX`).
3. No photo rows but an old `image_url`: show that one photo.
4. Only the public fields (the service builds the answer field by field, so a new column added to a SELECT later cannot leak by accident).
5. Money stays whole cents.

## 7. PRACTICAL EXAMPLE
```js
const product = await readPublicProduct(req.db, '4f0c...');
// { id, name: 'Ankara dress', description: 'Cotton, lined', price_cents: 250000,
//   photos: [ { url: 'https://res.cloudinary.com/...', position: 0 } ],
//   stock_label: 'low',
//   options: { option1_name: 'Size', option2_name: null, variants: [ ... ] } }
```
A draft product returns `null`.

## 8. DECISIONS
- Three short queries (product, photos, sizes) instead of one big join. A join repeats the product on every photo and size row and has to be un-mixed; three short questions are easier to read and trust.
- `original_url` is shown (the owner's own photo, ADR-015); the page makes it small or large at display time with `photoUrl()`.
- The product query runs first and returns early: a missing product costs one query, not three.

## 9. WHERE USED
`controllers/storefrontProduct.controller.js`.

## 10. TRADEOFFS
+ Simple and protected twice (the WHERE and the database lock).
- Three trips to the database for one page. Fine at this size; add a cache later if the page gets very busy.

## 11. HOW TO USE
Call it with the shop-locked db and a product id that has already been checked to be a UUID (the controller does that).

## PIECE BY PIECE (real life: the shop assistant)
| Part | Real-life picture |
|---|---|
| The product query | The customer asks for "that dress". If it is in the stock room (draft) or gone for good (deleted), the assistant says "we do not have that". |
| The photo query | The photos pinned up for this item, in order, three at most. |
| The fallback | No photos pinned? Use the old tag photo so the page is never blank by accident. |
| `readPublicOptions` | Reading the size tags. It gives sizes with words, never counts. |
| The returned object | The price tag: only what a customer may see. |

## ADDED IN FEATURE 3b: THE TEST LOG
Proved by the 9 service tests (rules on the SQL, photo order, fallback, words not numbers) and the 13 route tests (real database, public door).
