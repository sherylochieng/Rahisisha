# orderLines.js: turning a basket into trusted order lines (the one rulebook)

**FILE:** `apps/api/src/utils/orderLines.js`   **Added in:** Week 30 Day 3, Batch 2
**RELATED FILES:**
- Code: [orderLines.js](../../../src/utils/orderLines.js)
- Used by: [checkout.controller.js](../../../src/controllers/checkout.controller.js) ([guide](../controllers/checkout.controller.md)), [checkoutStock.service.js](../../../src/services/checkoutStock.service.js) ([guide](../services/checkoutStock.service.md)), [stockReservation.service.js](../../../src/services/stockReservation.service.js) ([guide](../services/stockReservation.service.md))
- Mirror on the web: [cart.js](../../../../web/src/lib/cart.js) ([guide](../../../../web/docs/src/lib/cart.md)) uses the SAME key rule
- Tests: [orderLines.test.js](../../../tests/orderLines.test.js) ([guide](../../tests/orderLines.test.md)) · [ADR-0004](../../../../../capstone/adr/ADR-0004-safe-stock-at-payment.md)

## 1. WHY THIS FILE EXISTS
A basket from the website says "2 of product X, size M". The server must decide what that really means: which size row, what price, is the size valid, is the quantity sane. This file holds those rules as plain functions with no database, so they are easy to test and are written once.

## 2. WHY IMPORTANT
This is where a shopper's request becomes money. The price comes from here (never from the shopper) and the size rule comes from here.

## 3. DANGER IF YOU OMIT IT
The rules would be copied into checkout, the stock check and the hold code. One copy gets fixed later, the others do not, and a dress can be priced one way on the card and another way at the till.

## 4. WHAT IT SOLVES
`resolveOrderLines(items, productsById, variants)` returns `{ lines, problems }`.
- `lines`: `{ key, productId, variantId, sized, name, variantLabel, quantity, unitPriceCents }`
- `problems`: `{ key, productId, name, reason }` with reason `pick_size`, `unknown_size` or `too_many`.
Helpers: `lineKey`, `hasNamedSize`, `variantLabel`, `priceForLine`, `displayName`, `totalCents`, `lineProblemDetails`, `lineProblemMessage`, `MAX_LINE_QUANTITY` (50).

## 5. SYSTEM DESIGN PRINCIPLE
**Functional core, imperative shell.** The decisions are pure (same input, same output, no database). The controller is the thin shell that reads the database and calls this. Also **never trust the client**: the shopper's price is ignored.

## 6. RULES
1. Line key: the product id alone when the line has no named size, otherwise `productId:variantId`. The website uses the same rule, so the red "not enough" box lines up with the right basket line.
2. A product with named sizes REQUIRES a variantId (`pick_size`). A variantId from another product is `unknown_size`.
3. One nameless size row means "tracked, auto-picked": no size needed, stock counted.
4. No size rows at all means "not tracked": the line is allowed and stock is never checked.
5. Price: the size's own `price_cents` if it is a whole number, otherwise the product price.
6. The same size sent twice becomes one line with the quantities added. More than 50 on one line is `too_many` (the limit is per line, not per product).
7. An unknown product is skipped (the controller already answers 404 for it).

## 7. PRACTICAL EXAMPLE
```js
// dress costs 2500.00, size L costs 2800.00, size M has no own price
resolveOrderLines(
  [{ productId: 'p1', variantId: 'vM', quantity: 1 }, { productId: 'p1', variantId: 'vL', quantity: 2 }],
  new Map([['p1', { id: 'p1', name: 'Ankara dress', price_cents: 250000 }]]),
  variants);
// lines: M x1 at 250000, L x2 at 280000.  totalCents(lines) = 810000
```

## 8. DECISIONS
- Size has its own stock AND price (it is how real shops sell: an XL can cost more).
- Problems are returned as a list, not thrown, so the shopper sees ALL the problems at once.
- Prices are whole cents, never decimals, to avoid rounding errors in money.

## 9. WHERE USED
Checkout (STEP 4b), the pay step, the stock check (`checkLinesStock`), the hold code (line keys).

## 10. TRADEOFFS
+ Testable without a database (27 tests run in milliseconds). + One rulebook.
- The web keeps a small mirror of the key rule. A test on each side keeps them equal; if you change the key rule you must change BOTH.

## 11. HOW TO USE
Load the products and the live sizes (one query each), then call `resolveOrderLines`. If `problems` is not empty answer 400 with `lineProblemMessage(problems)` and `lineProblemDetails(problems)`. Otherwise use `lines` for the total and for the order rows.

## 12. WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS
| Symptom | Likely cause | Where to look | Fix |
|---|---|---|---|
| Tests 1 to 4 fail | The key or label format changed | `lineKey`, `variantLabel`, `displayName` | Restore; if intentional change `cart.js` and its tests too |
| Tests 5 to 8 fail | Price rule changed | `priceForLine` | Size price wins only when it is a whole number |
| Tests 10 to 16 fail | Size or limit rule changed | `resolveOrderLines` branches | Compare with RULES 2 to 6 |
| Test 17 fails | Code started reading a client price | Any use of `item.price` | Delete it: price comes only from the database |
| Shopper sees "choose a size" for a product with one size | The size row has a name, so it counts as named | The product's size rows | Remove the name, or let the shopper pick |

## 13. REUSE IN FUTURE PROJECTS
Any "cart to order" step: restaurant orders with portions, ticket types, hotel rooms with different rates. Keep the pattern: pure resolver, list of problems, price from the server.

## PIECE BY PIECE
| Part | Real-life picture |
|---|---|
| `lineKey` | The label on a hanger: "dress" or "dress, size M". |
| `hasNamedSize` | Does this hanger have a size tag at all? |
| `priceForLine` | The price tag on the size, or the dress price if the size has none. |
| `resolveOrderLines` | The shop assistant reading the shopper's list, fixing it up, and calling out every item she cannot find. |
| `totalCents` | The till adding up the lines. |
| `lineProblemDetails` / `Message` | The assistant telling the shopper exactly which item to fix. |

## UPDATE (Week 30 Day 7, Batch C2: cost price per size)
**What changed:** new exported `costForLine(variant)` and a `costCents` field on every merged line.

**LINE BY LINE (only the new pieces):**
```js
export function costForLine(variant) { ... }
```
Returns the size's cost if it is a whole number (0 or more), otherwise `null`. A missing, text or negative cost is "not set", never 0, because 0 would claim the item cost nothing and inflate profit.
```js
costCents: costForLine(variant)
```
Copies the cost onto the line at the moment of the sale. Checkout then saves it in `order_items.cost_cents`, so later cost changes never rewrite old profit.

**Real life:** you sold a dress when it cost KES 900. Next month the cost rises to 1,100. That old sale still shows 900.

### When something goes wrong (cost price)
| Symptom | Likely cause | Where to look | Fix |
|---|---|---|---|
| Cost vanishes after saving sizes from an older page | The page sent `costCents: null` instead of leaving it out | the PUT body in the browser network tab | Leave `costCents` out to keep; send `null` only to clear |
| Cost shows as 0 on old sales | `costForLine` returned 0 instead of null | `tests/orderLines.test.js` tests 28 to 31 | A missing cost must stay `null`, never 0 |
| Buyer can see the cost | A storefront query selected `cost_cents` | `tests/variants.cost.test.js` privacy test | Remove the column from that SELECT |

**If you only read this part:** `costForLine` = number or null, never 0 by default. Tests 28 to 31 in `tests/orderLines.test.js`.
