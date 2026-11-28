# stockLabel.test.js

**FILE:** `apps/api/tests/stockLabel.test.js` (Week 30 Day 3, Batch 4c-1)

> This guide is generated from the explanation at the top of the file itself, so the two always say the same thing.

## WHY THIS FILE EXISTS

Pins down the one rule that says what a stock number means: sold out, low, or in
stock, for one size and for a whole product.

## WHY IMPORTANT

Every screen trusts this rule. A shifted boundary (3 counted as plenty, or 0 counted
as low) would show shoppers the wrong label on every product.

## DANGER

Pure unit test: no database, no server. If you change LOW_STOCK_AT, update the
expected labels here on purpose.

## WHAT IT SOLVES

Catches an off-by-one at the edges (0, 1, 3, 4) and a wrong answer for products with
no sizes or all sizes empty.

## SYSTEM DESIGN PRINCIPLE

Test the boundaries, not the middle. Bugs live at the edges.

## RULES

1. No real database here.
2. One rule per test.

## PRACTICAL EXAMPLE

```
[3, 0, 0] means 3 left in total, so the product is "low", not "in stock".
```

## WHERE USED

npm test -- stockLabel

## HOW TO USE

```
cd apps/api && npm test -- stockLabel   Expect: 7 passed.
```

## PIECE BY PIECE

```
1. zero and below     = THE EMPTY SHELF: sold out.
2. 1 to 3             = THE NEARLY EMPTY SHELF: low.
3. 4 and above        = A FULL ENOUGH SHELF: in stock.
4. no sizes at all    = STOCK NEVER COUNTED: still available.
5. all sizes empty    = EVERY SHELF EMPTY: the product is sold out.
6. total decides      = ADD THE SHELVES: 3 + 0 + 0 is still "low".
```
