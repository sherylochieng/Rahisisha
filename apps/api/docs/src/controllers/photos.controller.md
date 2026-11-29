# photos.controller.js: the two doors for a product's photos

**FILE:** `apps/api/src/controllers/photos.controller.js`   **Added in:** Week 30 Day 3, Feature 3 (product photos)
**Tests:** `apps/api/tests/photos.routes.test.js`, `apps/api/tests/isolation/photos.cross-tenant.test.js`

## 1. WHY THIS FILE EXISTS
It handles `GET /v1/products/:productId/photos` (the photos in order) and `PUT /v1/products/:productId/photos` (save the whole list, up to 3).

## 2. WHY IMPORTANT
The photo list is saved here, so this is where a bad address or a fourth photo is turned away with a clear message, before anything reaches the database.

## 3. DANGER
1. It must stay behind `requireAuth` + `withTenant` (see `app.js`). The shop comes from the login cookie (`req.tenantId`), **never** from the request body.
2. **Every** address is checked with `isShopImageUrl()`: https, our Cloudinary, and inside this shop's folder. Without it a shop could save another shop's photo, or a harmful link, as its product picture.
3. Do not skip the check "because the web app already checked". The browser is not a lock; this file is.

## 4. WHAT IT SOLVES
Up to 3 photos per product, in order, owned by the shop that saves them.

## 5. SYSTEM DESIGN PRINCIPLE
**Thin controller:** check the request (Zod), check the addresses (`cloudinary.service`), then hand to the service (`productPhotos.service`). No photo rules live here.

## 6. RULES
1. Body: `{ "photos": ["https://res.cloudinary.com/...", ...] }`, nothing else (`.strict()`).
2. More than 3 photos, a repeated address, or an address that is not this shop's photo: **400** `validation`, with `details.photos` holding the reason.
3. A product that does not exist (or is another shop's): **404**.
4. Replies use the usual envelope `{ data, error }`.

## 7. PRACTICAL EXAMPLE
`PUT /v1/products/8c1f.../photos` with `{ "photos": [".../rahisisha/<shop>/close-up.jpg", ".../rahisisha/<shop>/front.jpg"] }` answers `200 { data: { photos: [ {id, url, position: 0}, {id, url, position: 1} ] }, error: null }`.

## 8. DECISIONS
- GET and PUT return the same shape (`{ photos: [...] }`), so the web app reads both alike.
- The "3" is not written here: the Zod limit reads `PRODUCT_PHOTO_MAX` from the service.
- Errors mirror the products controller's `imageUrl` refusal (same envelope), with the box named `photos`.

## 9. WHERE USED
`apps/api/src/routes/photos.routes.js`.

## 10. TRADEOFFS
+ Small, every rule in one visible place.
- No public route here. The public shop and the coming product page read photos through the public storefront routes.

## 11. HOW TO USE
Called by the web app (`apps/web/src/lib/api.js`: `savePhotos`; the edit page reads `/products/:id/photos` on the server).

## 12. PIECE BY PIECE
- `Body = z.object({ photos: z.array(z.string().max(500)).max(3, '...') }).strict()`: the shape we accept. `strict()` refuses unknown extra fields, so nobody can sneak in `tenantId` or `position`. (Real life: the form at the counter has one box; a form with extra scribbles is handed back.)
- `isUuid(productId)` then 404: a nonsense id in the web address is "not found", not an error page.
- `refusedPhotos(res, message)`: one place that builds the 400 answer for the `photos` box.
- `getPhotos`: read via the service, 404 if `null`, else `{ data: { photos } }`.
- `putPhotos`: parse the body (Zod) -> check every address (`urls.every(isShopImageUrl)`, one bad address refuses the lot, like a clerk checking every photo for the shop's stamp before keeping any) -> call `replacePhotos` -> map `PhotosError`: `not_found` to 404, others to 400. Anything that is not a `PhotosError` is a real bug and is re-thrown so the central error handler answers 500 and the bug is visible.

## 13. REUSE IN FUTURE PROJECTS
Any "attach up to N files that must belong to the caller" endpoint can copy this: Zod for shape, one ownership check per item, one service call, map service errors to HTTP in one place.
