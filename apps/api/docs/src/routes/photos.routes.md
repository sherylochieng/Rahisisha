# photos.routes.js: the addresses for a product's photos

**FILE:** `apps/api/src/routes/photos.routes.js`   **Added in:** Week 30 Day 3, Feature 3 (product photos)

## 1. WHY THIS FILE EXISTS
It connects `GET` and `PUT /v1/products/:productId/photos` to the photos controller. A route file only says "this address goes to that function".

## 2. WHY IMPORTANT
Where the router is **mounted** (`app.js`) decides who can reach it. The mount line carries `requireAuth`, `withTenant` and `blockWritesWhenSuspended`: only a logged-in owner of an active shop can change photos, and only on that shop's own products.

## 3. DANGER
1. Never mount it without `requireAuth` and `withTenant`.
2. Wrap handlers in `asyncHandler` so an error becomes a clean reply.
3. Mount it **above** the plain `/v1/products` router in `app.js`: its address is longer, and the shorter one would otherwise swallow it.

## 4. WHAT IT SOLVES
The wiring for the photo list of one product.

## 5. SYSTEM DESIGN PRINCIPLE
Separation of concerns: routes connect, controllers work.

## 6. RULES
`Router({ mergeParams: true })`, so `:productId` from the mount line is visible inside (the same trick the sizes router uses).

## 7. PRACTICAL EXAMPLE
`PUT /v1/products/8c1f.../photos` with the owner's cookie reaches `putPhotos`.

## 8. DECISIONS
Its own file rather than a line in `products.routes.js`, so each job stays easy to find.

## 9. WHERE USED
`apps/api/src/app.js`:
```js
app.use('/v1/products/:productId/photos', requireAuth, withTenant, blockWritesWhenSuspended, photosRouter);
```

## 10. TRADEOFFS
Tiny and obvious; one more file to open when following a request.

## 11. HOW TO USE
Import the router in `app.js` and mount it before `/v1/products`.

## 12. PIECE BY PIECE
`router.get('/')` is "show me the photos" (look at the display board). `router.put('/')` is "replace the photos" (put up a new set). Both are wrapped in `asyncHandler`.

## 13. REUSE IN FUTURE PROJECTS
For any sub-resource (`/parents/:id/children`), make a `Router({ mergeParams: true })`, mount it before the parent's router, and keep guards on the mount line.
