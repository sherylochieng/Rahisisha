# productPhotos.service.js: reading and saving a product's photos (up to 3)

**FILE:** `apps/api/src/services/productPhotos.service.js`   **Added in:** Week 30 Day 3, Feature 3 (product photos)
**Tests:** `apps/api/tests/productPhotos.service.test.js` (11, no database), `apps/api/tests/photos.routes.test.js` (16, real database)

## 1. WHY THIS FILE EXISTS
This is the one place that reads a product's photos and the one place that saves them. Everything about "how many, in what order, which one is the cover" is decided here, so no other file can disagree.

## 2. WHY IMPORTANT
Photos sell. A wrong order shows the wrong picture in the shop window, and a missing limit would let one shop fill the page (and the storage bill).

## 3. DANGER
1. Always pass `req.db` (the connection locked to the shop). Row level security is what stops shop A from touching shop B's photos. Never use the plain pool here.
2. This file does **not** check that an address is a real photo of this shop. The controller does that (`isShopImageUrl`) before calling here. Never call `replacePhotos` with addresses nobody has checked.
3. `products.image_url` (the cover shortcut) is written **only here**. If you write it somewhere else, the cover and the first photo can drift apart.
4. `replacePhotos` runs its own `BEGIN` / `COMMIT`. Do not call it inside another transaction.

## 4. WHAT IT SOLVES
- `PRODUCT_PHOTO_MAX`: the one number, 3.
- `readPhotos(db, productId)`: the photos in order, or `null` when the product does not exist (or belongs to another shop, which looks the same).
- `replacePhotos(db, tenantId, productId, urls)`: save the whole list in one go.
- `PhotosError`: an Error with a short code (`not_found`, `too_many`, `duplicate`).

## 5. SYSTEM DESIGN PRINCIPLE
**Replace the whole list**, instead of add / remove / move one by one. With at most 3 photos it is simpler, atomic (all or nothing) and has no half-saved states. It is the same idea as the sizes table.

## 6. RULES
1. At most 3 photos, else `PhotosError('too_many')`.
2. The same address twice is `PhotosError('duplicate')`.
3. The order in the list is position 0, 1, 2. Position 0 is the cover.
4. After saving, `products.image_url` is the first photo, or null for an empty list.
5. Owner photos are saved as `approved = TRUE`.
6. A bad list is refused **before** the database is touched (no `BEGIN`).

## 7. PRACTICAL EXAMPLE
Mama Njeri has [front, back]. She adds a close-up and makes it the cover. The web app sends [close-up, front, back]. `replacePhotos` locks the product, deletes the two old rows, writes three rows at positions 0, 1, 2 and sets `image_url` to the close-up. The shop window now shows the close-up.

## 8. DECISIONS
- **Delete and re-insert** the (at most 3) rows instead of updating them. Swapping two positions with updates would briefly break the "one photo per position" rule. (`enhanced_url` is unused today; when the enhancement idea arrives, switch to "update by address" so enhancements are kept.)
- **`SELECT ... FOR UPDATE`** on the product row: two phones saving the same product at the same moment are lined up, never mixed.
- **Last save wins** (no version check like the sizes have): stock is money, photos are not.

## 9. WHERE USED
`apps/api/src/controllers/photos.controller.js`.

## 10. TRADEOFFS
+ Simple, atomic, cannot leave a half-saved gallery.
- If the same product is edited on two phones, the later save replaces the earlier list.
- A photo removed from a product stays at Cloudinary (clean-up is future work).

## 11. HOW TO USE
```js
import { readPhotos, replacePhotos, PhotosError, PRODUCT_PHOTO_MAX } from '../services/productPhotos.service.js';
const photos = await readPhotos(req.db, productId);                   // null = no such product
const saved  = await replacePhotos(req.db, req.tenantId, productId, [url1, url2]);
```

## 12. PIECE BY PIECE
- `PRODUCT_PHOTO_MAX = 3`: the number of hooks on the display board.
- `class PhotosError extends Error { code }`: a normal error with a short word, so the controller can turn `too_many` into a polite 400 without reading the sentence.
- `toPhoto(row)`: renames the column `original_url` to `url`, the word the web app thinks in.
- `findProduct(db, id, forUpdate)`: "does this product exist and is it not deleted?" With `forUpdate` the row is **locked** until the transaction ends. Row level security hides other shops' products, so "someone else's product" is simply "not found".
- `readRows`: the photo rows ordered by `position`.
- `readPhotos`: find the product (null if missing), then the rows.
- `replacePhotos`, step by step: (1) refuse more than 3 or repeats **before** touching the database (the clerk counts the photos on the counter before opening the drawer); (2) `BEGIN` and lock the product; (3) `DELETE` the old rows, `INSERT` the new ones at positions 0, 1, 2; (4) `UPDATE products SET image_url` to the first photo, so the shop window and the product list match the cover; (5) `COMMIT`. Any failure on the way is a `ROLLBACK`, so the old photos stay exactly as they were.

## 13. REUSE IN FUTURE PROJECTS
"Replace the whole small list in one transaction, lock the parent row, keep a denormalised shortcut (the cover) in step" is a good pattern for any short ordered list: product images, checklist items, tags. Copy the file, change the table and column names.
