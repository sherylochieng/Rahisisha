# CardAction.js: the one button at the bottom of every shop card

**FILE:** `apps/web/src/components/shop/CardAction.js`   **Added in:** Week 30 Day 3, Feature 3b
**Tests:** 8 component checks in the sandbox (C1 to C8); the decision rule is tested in `productPage.test.mjs` (`cardAction`)

## 1. WHY THIS FILE EXISTS
It decides and draws the ONE button on each shop card: **Add**, **Choose size** or **Sold out**. All three are the same size and in the same place, so the grid of cards looks even.

## 2. WHY IMPORTANT
Fewer taps means more sales. A simple item (a soda) goes in the basket with one tap. An item that needs a choice (a dress in sizes) takes the shopper to its page, because a card button cannot ask "which size?" and a wrong size means a return and an unhappy customer.

## 3. DANGER
1. Never put a button or link INSIDE the card's link: it is invalid HTML, and a tap on Add would also open the product page. This button lives BELOW the link.
2. The three looks must keep the same height (`h-10`) and width (`w-full`) or the cards stop lining up.

## 4. WHAT IT SOLVES
Props: `slug`, `product` (from the shop list, with `stock_label` and `options`).
| `cardAction(product)` | What is drawn |
|---|---|
| `sold_out` | the grey disabled "Sold out" (from `AddToBasket`) |
| `choose_size` | an orange-outline link "Choose size" to the product page |
| `add` | `AddToBasket`: orange "Add", then a small `− 1 +` control |

## 5. SYSTEM DESIGN PRINCIPLE
Functional core, imperative shell. WHICH button is decided by `cardAction()` in `lib/productPage.js`. This file only draws. DRY: the Add, `− 1 +` and Sold out looks already exist in `AddToBasket`, so they are reused, not copied.

## 6. RULES
1. The owner never chooses this: leaving the sizes empty IS the choice for a one-tap Add.
2. "Choose size" is a link (it navigates); "Add" is a button (it acts).
3. Same height and width for all three.

## 7. PRACTICAL EXAMPLE
`<CardAction slug={slug} product={p} />`

## 8. DECISIONS
- "Choose size" is an orange OUTLINE and "Add" is solid orange: the same size, but the shopper sees at a glance that one more step is needed. If you want both solid, it is a one-line change here.
- Outline text uses `brand-orange-dark` for readability; only the border is bright orange.

## 9. WHERE USED
`app/shop/[slug]/page.js`, under each card's link.

## 10. TRADEOFFS
+ One tiny decision point; the grid stays even. - A shopper who wants a specific size needs one more tap (that is the point).

## 11. HOW TO USE
Place it inside a card, below (not inside) the card's link.

## PIECE BY PIECE (real life: the sign under each shelf item)
`cardAction` is the assistant glancing at the item: "just take one", "ask me about sizes" or "sold out". The `Choose size` link is the sign "ask me about sizes". `AddToBasket` is the "take one" button, which becomes a counter once you have taken one.
