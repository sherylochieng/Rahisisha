# variants.routes.js

**FILE:** `apps/api/src/routes/variants.routes.js` (Week 30 Day 3, Batch 4c-1)

> This guide is generated from the explanation at the top of the file itself, so the two always say the same thing.

## WHY THIS FILE EXISTS

The addresses for a product's options and stock. Only the map; the work lives in the
controller and the service.

## WHY IMPORTANT

app.js mounts this behind login, the shop lock and the suspended-shop guard, so a
logged-out visitor, another shop, or a suspended shop (for writes) is stopped before
any code here runs.

## DANGER

1. mergeParams: true is REQUIRED. The product id sits in the parent address
   (/v1/products/:productId/variants); without it req.params.productId is undefined.
2. Mount it BEFORE or after the products router, never inside it, so each file keeps
   one job.

## WHAT IT SOLVES

Two clear addresses: read the table, save the table.

## SYSTEM DESIGN PRINCIPLE

Separation of concerns: routes = addresses, controller = request rules, service =
database. Sizes are their own sub-resource of a product.

## RULES

1. GET / shows, PUT / saves. No other verbs.
2. Wrap every handler in asyncHandler so a crash reaches the error handler.

## PRACTICAL EXAMPLE

```
GET /v1/products/9c1e.../variants  ->  the owner's table.
```

## WHERE USED

app.js: app.use('/v1/products/:productId/variants', requireAuth, withTenant,
                blockWritesWhenSuspended, variantsRouter)

## TRADEOFFS

+ Tiny, obvious. - A separate mount line in app.js.

## HOW TO USE

```
import variantsRouter from './routes/variants.routes.js';
```
