# variants.controller.js

**FILE:** `apps/api/src/controllers/variants.controller.js` (Week 30 Day 3, Batch 4c-1)

> This guide is generated from the explanation at the top of the file itself, so the two always say the same thing.

## WHY THIS FILE EXISTS

The two web doors for a product's options and stock:
  GET /v1/products/:productId/variants   show the table
  PUT /v1/products/:productId/variants   save the whole table
It checks what the owner sent, asks the service to do the database work, and turns
the result (or a labelled error) into a clean HTTP answer.

## WHY IMPORTANT

This is the gate. Whatever the owner's screen sends, nothing wrong gets past here:
no negative stock, no unknown boxes, no two rows for the same choice, no options on
a product that says it has none.

## DANGER

1. The shop comes from the login (req.tenantId), never from the request body. The
   form is strict, so an extra field such as "tenantId" is refused.
2. Stock is the exact number here (the OWNER sees it). Shoppers must never get this
   answer. The public shop answer gives labels only (a later step).
3. Errors keep one shape: { data: null, error: { code, message, details? } }.

## WHAT IT SOLVES

Clear, per-box error messages for the form, and one atomic save for the table.

## SYSTEM DESIGN PRINCIPLE

Validate at the edge, once. Zod describes the shape and the cross-field rules in one
place; the database repeats the important limits as a second wall.

## RULES

1. At most 2 option names, at most 30 rows, names and choices 1 to 30 characters.
2. No option names -> zero rows, or ONE row with no choices (the plain "how many do I
   have" number for a product with nothing to choose).
3. Option names -> every row has choice 1; it has choice 2 only if option 2 exists.
4. stock is a whole number 0 to 100000; priceCents (optional) a whole number >= 0.
5. A row that already exists must send back its id and updatedAt (the stale check).
6. Status codes: 200 saved/shown, 400 bad form, 404 not found, 409 stale or duplicate.

## PRACTICAL EXAMPLE

```
PUT { "option1Name":"Size","option2Name":"Pattern","variants":[
       {"option1Value":"S","option2Value":"Floral","stock":3},
       {"option1Value":"M","option2Value":"Floral","stock":5}]}
-> 200 { data: { option1_name:"Size", option2_name:"Pattern", stock_label:"in_stock",
                 variants:[ {id, option1_value:"S", stock:3, stock_label:"low", ...}, ...] } }
```

## DECISIONS

- Bad-form details are keyed by path, for example "variants.2.stock", so the web form
  can put the red message beside row 3's stock box.
- 404 for an unknown product AND for a malformed id, so nobody learns anything by
  guessing ids.

## WHERE USED

routes/variants.routes.js (mounted in app.js behind login + shop lock)

## TRADEOFFS

+ One call saves everything. - The owner's browser sends the whole table each time.

## HOW TO USE

```
curl.exe -X PUT http://localhost:3000/v1/products/<id>/variants `
  -H "Content-Type: application/json" -b cookie.txt `
  -d '{"option1Name":"Size","variants":[{"option1Value":"M","stock":5}]}'
```

## PIECE BY PIECE

```
  word / valueText / Row / Body = THE CHECKLIST for the form (Zod).
  Body.superRefine              = THE RULES THAT COMPARE BOXES with each other.
  isUuid / notFound             = THE SAME PLAIN "NOT FOUND" for a wrong or unknown id.
  getVariants / putVariants     = THE TWO DOORS.
  sendServiceError              = TURN A LABELLED SLIP INTO AN HTTP ANSWER.
```

## UPDATE (Week 30 Day 7, Batch C2: cost price per size)
**What changed:** each size row in `PUT /v1/products/:id/variants` may carry `costCents`.

**LINE BY LINE (only the new pieces):**
```js
costCents: z.number().int().min(0).max(2147483647).nullable().optional()
```
Whole cents only, never negative, fits the database INTEGER; `nullable` lets the owner clear it; `optional` lets an older page leave it out. Bad values (-5, 12.5, "abc") get a 400 before touching the database.
```js
costCents: v.costCents   // NOT v.costCents ?? null
```
Passed through untouched on purpose: `?? null` would turn "left out" into "clear" and silently erase costs.

**Real life:** you type KES 900 cost on a dress size; the page sends `costCents: 90000`.

### When something goes wrong (cost price)
| Symptom | Likely cause | Where to look | Fix |
|---|---|---|---|
| Cost vanishes after saving sizes from an older page | The page sent `costCents: null` instead of leaving it out | the PUT body in the browser network tab | Leave `costCents` out to keep; send `null` only to clear |
| Cost shows as 0 on old sales | `costForLine` returned 0 instead of null | `tests/orderLines.test.js` tests 28 to 31 | A missing cost must stay `null`, never 0 |
| Buyer can see the cost | A storefront query selected `cost_cents` | `tests/variants.cost.test.js` privacy test | Remove the column from that SELECT |

**If you only read this part:** validate in the controller, pass `undefined` through, let the service decide. Test: `tests/variants.cost.test.js`.
