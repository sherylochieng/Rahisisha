# variants.service.js

**FILE:** `apps/api/src/services/variants.service.js` (Week 30 Day 3, Batch 4c-1)

> This guide is generated from the explanation at the top of the file itself, so the two always say the same thing.

## WHY THIS FILE EXISTS

All the database work for a product's options and stock ("Size: S, M, L",
"Pattern: Floral, Kitenge", and how many of each). The controller handles the web
request; this file handles the database. One job per file.

## WHY IMPORTANT

Stock is money. A wrong number here means selling what is not there, or hiding what
is. The save is done in ONE transaction (all or nothing), and it refuses to overwrite
stock that changed since the owner opened the page.

## DANGER

1. Every query uses the shop-locked connection (req.db). Row level security means
   one shop can never read or change another shop's sizes, even without a WHERE.
2. The save is a "replace the whole list" operation. Rows missing from the list are
   removed (soft delete). The stale check (updated_at) is what stops an old page from
   wiping newer stock. Do not remove it.
3. BEGIN/COMMIT are explicit because the connection does not start a transaction by
   itself. Always ROLLBACK on any error.

## WHAT IT SOLVES

"Show me my product's options and stock" and "save the whole table in one go".

## SYSTEM DESIGN PRINCIPLE

Separation of concerns (SQL here, web rules in the controller, the meaning of a stock
number in utils/stockLabel.js) and optimistic concurrency: instead of locking the
owner's screen, we let anyone work, and refuse only a save that would overwrite a
newer change. That stays fast under pressure and still never loses stock.

## RULES

1. The service throws VariantsError with a short code; the controller turns the code
   into an HTTP answer. The service never touches req or res.
2. Codes: not_found (no such product), stale (changed since you opened it),
   unknown_variant (an id that is not this product's), duplicate (same choice twice).
3. Old rows are soft-deleted (deleted_at), never erased, so later orders can still
   point at them.

## PRACTICAL EXAMPLE

```
Mama Njeri opens her dress, sees S=3, M=5. A customer buys one M (Batch 5), so M=4.
Her old page still says M=5. If she saves, the row's updated_at no longer matches, so
the save is refused with "stale" and she is asked to refresh. Her 4 is never replaced
by an old 5.
```

## DECISIONS

- One bulk save (readVariantSet / replaceVariants) instead of many tiny endpoints:
  it matches the single "Add product" button and is atomic.
- The product row is locked (FOR UPDATE) during a save, so two saves of the same
  product take turns instead of colliding.
- A two-row swap (S becomes M while M becomes S) can hit the unique index mid-way and
  is reported as "duplicate". Rare; the owner just renames in two saves.

## WHERE USED

controllers/variants.controller.js

## TRADEOFFS

+ Atomic, safe against stale pages, simple for the web form.
- A stale save refuses the WHOLE save, not only the changed row. The owner refreshes
  and tries again, which is rare and clear.

## HOW TO USE

```
import { readVariantSet, replaceVariants, VariantsError } from '../services/variants.service.js';
const data = await readVariantSet(req.db, productId);
```

## PIECE BY PIECE

```
  VariantsError     = A LABELLED SLIP: "this went wrong, reason: stale".
  toVariant / toSet = TURN DATABASE ROWS INTO THE SHAPE THE WEB SEES (with labels).
  readProduct       = "DOES THIS PRODUCT EXIST FOR THIS SHOP?"
  readVariantSet    = "SHOW ME THE WHOLE TABLE".
  replaceVariants   = "SAVE THE WHOLE TABLE": lock, rename options, update, add, remove.
```

## UPDATE (Week 30 Day 5, Batch C1: stock history)
Saving the sizes table now also writes the stock history (table inventory_movements) through recordMovement in stockMovements.service.js, in the same transaction as the save. A row whose number changed writes the difference as an adjustment ("Changed in the product form"); a new size that starts with stock writes its starting number ("Starting stock when the size was added"); an unchanged number or a size that starts at 0 writes nothing. The new-size INSERT now has RETURNING id for this. The stale check is unchanged, and it is what makes the difference exact. Nothing was removed.
