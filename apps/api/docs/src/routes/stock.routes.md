# stock.routes.js: the Stock page addresses

**FILE:** `apps/api/src/routes/stock.routes.js`   **Added in:** Week 30 Day 5, Batch C1

**RELATED FILES**
- [stock.routes.js](../../../src/routes/stock.routes.js) (the code), [stock.controller.js](../../../src/controllers/stock.controller.js) with guide [stock.controller.md](../controllers/stock.controller.md)
- [app.js](../../../src/app.js) (mounts it at `/v1/stock`)
- Test: [stock.routes.test.js](../../../tests/stock.routes.test.js)

## WHY / IMPORTANT / DANGER
It only maps addresses to controller functions. It must be mounted behind `requireAuth`, `withTenant` and `blockWritesWhenSuspended` (`app.js` does this); mounted bare there is no `req.db` and nothing is tied to a shop.

## SYSTEM DESIGN
Layer: route. `browser -> app.js guards -> stock.routes (YOU ARE HERE) -> stock.controller`. Never: logic. Every handler is wrapped in `asyncHandler` so a thrown error reaches the shared error handler.

## RULES / HOW TO USE
`GET /` the list; `POST /variants/:variantId/add` add received stock; `GET /products/:productId/history` the history.
`app.use('/v1/stock', requireAuth, withTenant, blockWritesWhenSuspended, stockRouter)`

## REUSE IN FUTURE PROJECTS
One router file per module, a few lines each.

## WHEN SOMETHING GOES WRONG
404 on every address = not mounted in `app.js`. 401 = not signed in. 403 on POST = the shop is suspended.

## LINE BY LINE
`Router()` makes a mini app. `router.get('/', asyncHandler(getStock))` and the other two lines connect an address to a function. `export default router` lets `app.js` mount it.

## IF YOU ONLY READ THIS PART
Three lines wire the Stock addresses.

## UPDATE (Week 30 Day 5, Batch C1b)
Two lines added: `router.get('/recent', ...)` (the Recent changes strip) and `router.post('/products/:productId/count', ...)` (the first stock count). The existing three lines are unchanged. All five addresses sit behind requireAuth, withTenant and blockWritesWhenSuspended (set in app.js).

## UPDATE (Week 30 Day 5, Batch C1c)
Two new addresses behind the same requireAuth, withTenant and blockWritesWhenSuspended: `POST /v1/stock/variants/:variantId/reduce` and `POST /v1/stock/variants/:variantId/recount`. Nothing existing changed. (The first count of a product with no sizes stays `POST /v1/stock/products/:productId/count`.)

