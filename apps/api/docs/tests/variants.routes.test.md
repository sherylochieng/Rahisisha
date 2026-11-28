# variants.routes.test.js

**FILE:** `apps/api/tests/variants.routes.test.js` (Week 30 Day 3, Batch 4c-1)

> This guide is generated from the explanation at the top of the file itself, so the two always say the same thing.

## WHY THIS FILE EXISTS

Proves the owner's "Sizes, colours and stock" API works end to end through the real
HTTP door and a real database: reading a blank table, saving, labels, the stale
refusal, removing and re-adding a choice, every bad form, products with no options,
and that the database itself refuses a duplicate choice.

## WHY IMPORTANT

Stock is money. If a save could wipe newer stock, accept negative numbers, or list
"Medium" twice, shoppers would be sold things that are not there.

## DANGER

Needs the real database (migration 034 applied). Creates throw-away shops and
products and leaves them behind; the reset script clears them.

## WHAT IT SOLVES

Catches a broken save, a missing stale check, a wrong label, an unchecked limit, and
a database rule that quietly went missing.

## SYSTEM DESIGN PRINCIPLE

Test the behaviour a user would see, through the real door, with a real database.
The tests share one shop and one product and run in order on purpose.

## RULES

1. Never read the database to "prove" a save; ask the API (the one exception is the
   test that proves the database wall itself).
2. Every refusal test checks the table did NOT change.

## PRACTICAL EXAMPLE

```
Mama Njeri saves S+Floral 3, S+Kitenge 0, M+Floral 5. The table comes back with
labels low, sold_out, in_stock. Saving again from an old page is refused as stale.
```

## DECISIONS

- Bad-form details are keyed by path ("variants.1.stock") for the web form.
- The unique-index test talks to the database directly on purpose: it proves the
  wall exists even if the API were bypassed.

## WHERE USED

npm test -- variants.routes

## TRADEOFFS

+ Real database, real wiring. - Leaves test shops behind.

## HOW TO USE

```
cd apps/api && npm test -- variants.routes   Expect: 14 passed.
```

## PIECE BY PIECE

```
1. no login / unknown / bad id  = THE DOOR CHECKS: 401, 404, 404.
2. blank table                  = A NEW PRODUCT: no names, no rows, in stock.
3. save + read back             = WRITE THE TABLE, THEN LOOK AGAIN.
4. labels                       = 3 LEFT IS LOW, 0 IS SOLD OUT, 5 IS FINE.
5. stale                        = AN OLD PAGE CAN NOT OVERWRITE NEWER STOCK.
6. remove and re-add            = TAKE A CHOICE OUT, PUT IT BACK.
7. bad forms                    = THE CLERK POINTING AT THE WRONG BOX.
8. no options                   = ONE PLAIN STOCK NUMBER.
9. the database wall            = EVEN A DIRECT WRITE CAN NOT LIST "M" TWICE.
```
