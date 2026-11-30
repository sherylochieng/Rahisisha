# cart.js: all the rules of the customer's basket

**FILE:** `apps/web/src/lib/cart.js`   **First added:** Week 30 (basket)   **Updated in:** Week 30 Day 3, Feature 3b (size-aware lines)
**Tests:** `apps/web/tests/cart.test.mjs` (18 tests, new in Feature 3b)

## 1. WHY THIS FILE EXISTS
One place for every basket rule: add a product, change a quantity, remove a line, count items, add up the total, remember the basket (and the customer's name and phone) on their phone. Screens only call these small functions.

## 2. WHY IMPORTANT
The basket is what the customer is about to PAY for. Rules scattered over five screens means a total that differs from the real one.

## 3. DANGER
1. Prices here are only for SHOWING. The server reads the real price from the database at checkout.
2. Browser storage can be full, blocked or empty; every read and write is in `try/catch`.
3. Nothing secret is stored here, only a name and a phone number.

## 4. WHAT IT SOLVES
The basket survives a refresh, each shop has its own basket, and the name and phone are remembered.

## 5. SYSTEM DESIGN PRINCIPLE
Separation of concerns and pure functions: they take a list and return a NEW list. Only `loadCart` and `saveCart` touch the browser's storage.

## 6. RULES
1. Quantity per line is 1 to 50, lines are at most 30 (the same limits as the server).
2. A line is one product in one size. The same product in the same size again raises the quantity.
3. Storage keys carry the shop's address word, so shops never mix.

## 7. PRACTICAL EXAMPLE
```js
let basket = [];
basket = addItem(basket, { id: 'p1', name: 'Dress', price_cents: 250000, variantId: 'v-m', variantLabel: 'M' });
basket = addItem(basket, { id: 'p1', name: 'Dress', price_cents: 250000, variantId: 'v-l', variantLabel: 'L' });
basket.length;               // 2: the M and the L are separate lines
toCheckoutItems(basket);     // [{ productId: 'p1', quantity: 2 }]
```

## 8. DECISIONS
`localStorage` (not cookies): the basket never needs to travel to the server until checkout. We store only what is needed to SHOW the basket.

## 9. WHERE USED
`CartProvider`, `AddToBasket`, `BasketBar`, `BasketLink`, `CheckoutForm`, `CheckoutFlow`, `ProductBuyBox`.

## 10. TRADEOFFS
+ No account, no server cost. - The basket lives on ONE phone.

## 11. HOW TO USE
`import { loadCart, saveCart, addItem, cartCount } from '../lib/cart';`

## WHAT CHANGED IN FEATURE 3b (additions only, nothing removed)
| Change | Why | Old behaviour kept? |
|---|---|---|
| `lineKey(productId, variantId = null)` | The identity of a line: the product id alone, or `productId:variantId` | Yes: with no size it equals the product id, so every saved basket matches |
| `hasLine(items, productId, variantId)` | "Is this exact item in this size already in the basket?" (used by Buy now so it never adds twice) | New |
| `addItem` | Matches by `lineKey`; stores `variantId` and `variantLabel` | Yes: a product with no size behaves exactly as before |
| `setQuantity`, `removeItem`, `quantityOf` | Optional last argument `variantId` | Yes: leave it out and nothing changes |
| `loadCart` | Reads `variantId` and `variantLabel` back; old saved lines get `null` and `''` | Yes |
| `toCheckoutItems` | The checkout address takes ONE line per product, so sizes of one product are added together (capped at 50) | Yes for unsized baskets: same output |

Until the safe-stock feature, checkout does not receive the size. The chosen size is shown in the basket and remembered, and will start travelling to the server then.

## PIECE BY PIECE
`lineKey` is the label on a line of the order slip: "dress" or "dress, M". `keyOfLine` reads that label from a saved line. `addItem` writes a new line or adds one to the matching one. `toCheckoutItems` adds up the sizes of one product for the till, which wants one line per product.


---
## ADDED (Week 30 Day 3, Batch 2: safe stock at payment)
**What changed:** `toCheckoutItems` now sends ONE entry per basket line with its `variantId` (only when the line has a size), quantity capped at 50 per line. Before, it added the sizes of a product together and sent no size. Related: [orderLines guide](../../../../api/docs/src/utils/orderLines.md) (same key rule on the server) · [cart.test.md](../../tests/cart.test.md) · [ADR-0004](../../../../../capstone/adr/ADR-0004-safe-stock-at-payment.md)

**Real life:** the order slip now reads "dress M x1" and "dress L x2", not "3 dresses".

**When something goes wrong:** the red "not enough" box shows on the wrong line -> the line key rule differs from the server's (`orderLines.js lineKey`). Keep both equal.

## UPDATED (Week 30 Day 3, baskets): parseCart and the change signal

Three small additions in `cart.js`; nothing was removed:

- `parseCart(raw)`: the "keep only well-formed lines" clean-up that used to sit inside `loadCart`, moved into its own exported function so the all-baskets code in [baskets.js](baskets.md) reads every shop's basket with the SAME rule (DRY). `loadCart` now calls it and behaves exactly as before: broken text gives `[]`, odd lines are dropped, quantities are capped at 50, at most 30 lines.
- `BASKETS_CHANGED_EVENT` (`'rahisisha:baskets-changed'`) and `announceBasketsChanged()`: the browser only tells OTHER tabs when storage changes, so `saveCart` and `clearCart` now also send this small signal in THIS tab. Real life: you tap Add and the number on the header bag goes up at once. If the browser has no `Event` support the signal is skipped and the bag updates on the next page load.
- `saveCart` and `clearCart` each gained one line that calls `announceBasketsChanged()` after writing or removing.

Tested by the round-trip test in `baskets.test.mjs` (real `saveCart` and `clearCart`, a fake window, and the signal counted).
