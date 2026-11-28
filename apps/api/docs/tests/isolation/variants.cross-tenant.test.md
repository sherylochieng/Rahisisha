# variants.cross-tenant.test.js

**FILE:** `apps/api/tests/isolation/variants.cross-tenant.test.js` (Week 30 Day 3, Batch 4c-1)

> This guide is generated from the explanation at the top of the file itself, so the two always say the same thing.

## WHY THIS FILE EXISTS

Proves one shop can never read or change another shop's sizes and stock, even when
it knows the other shop's product id.

## WHY IMPORTANT

Stock is business-private, and a write across shops would let one owner sabotage
another. This is the multi-shop guarantee for the new tables.

## DANGER

Needs the real database. Leaves two throw-away shops behind (the reset script clears
them). Part of the pre-push isolation suite: it MUST close the pool in afterAll or the
push hangs.

## WHAT IT SOLVES

Catches a missing tenant lock on product_variants or a controller that trusts an id
from the request.

## SYSTEM DESIGN PRINCIPLE

Defence in depth: the database lock (forced row level security) is the wall; this
test proves the wall is really there.

## RULES

1. Shop B using shop A's product id gets 404 for both reading and saving.
2. Shop A's table must be exactly the same after B's attempts.
3. Two shops can use the same product name and the same choices without mixing.

## PRACTICAL EXAMPLE

```
Shop A saves M = 5. Shop B tries to set M = 0 on A's product: 404, and A still has 5.
```

## WHERE USED

npm run test:isolation

## HOW TO USE

```
cd apps/api && npm test -- isolation/variants   Expect: 4 passed.
```

## PIECE BY PIECE

```
1. B reads A's product        = LOOKING IN SOMEONE ELSE'S DRAWER: 404.
2. B saves on A's product     = WRITING IN SOMEONE ELSE'S DRAWER: 404, nothing changes.
3. same names, no mixing      = TWO SHOPS WITH THE SAME DRESS KEEP SEPARATE STOCK.
4. a shop id in the body      = TRYING TO NAME ANOTHER SHOP: refused.
5. afterAll pool.end()        = LOCKING THE DOOR ON THE WAY OUT, so the run can finish.
```
