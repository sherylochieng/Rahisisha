# ProductBuyBox.js: sizes, stock note, Buy now and Add to basket

**FILE:** `apps/web/src/components/shop/ProductBuyBox.js`   **Added in:** Week 30 Day 3, Feature 3b
**Tests:** 25 component checks in the sandbox (B1 to B19 and V1 to V6); the rules are in `productPage.test.mjs` and `cart.test.mjs`

## 1. WHY THIS FILE EXISTS
The "decide and buy" part of the product page: the size chips, the stock note and the two buttons.

## 2. WHY IMPORTANT
This is the moment a shopper becomes a buyer. It must be impossible to buy the wrong thing (no size chosen, a sold-out size) and quick for an impatient shopper: one tap on Buy now goes straight to checkout.

## 3. DANGER
1. **Buy now must SAVE the basket before leaving the page.** If it only asked React to update, the next page could open before the basket was written and show an empty basket. It writes to storage itself (`saveCart`) and then navigates.
2. Pressing Buy now twice must not add two. If the exact item in this size is already in the basket, it only goes to checkout (`hasLine`).
3. Stock words are for SHOWING. The real stock check is at payment time on the server.

## 4. WHAT IT SOLVES
Props: `slug`, `product`. Sizes as chips (sold-out ones struck through and disabled, none pre-selected); **Add to basket**, which stays on the page and says "Added to basket ✓ In your basket: N. View basket"; **View basket**, which opens the basket panel; **Buy now**, which puts the item in (once) and goes straight to checkout; a plain sentence when the shopper tries without choosing a size.

**Where do the buttons take the shopper?**
| Button | What happens |
|---|---|
| Add to basket | The item goes in the basket. The shopper stays on the page and keeps browsing. |
| View basket | The basket panel opens (change quantities, remove, Checkout or Keep shopping). |
| Buy now | The item goes in (never twice) and the shopper lands on the checkout page, skipping the panel. |

**On a phone the two buttons sit in a bar fixed to the bottom** (with the price on the left when there is room), so the shopper never scrolls back up to buy. From `md` (laptop width) the bar is part of the page again. The page has no BasketBar of its own, because two bars would overlap; the basket is reached through "View basket" or the Basket chip at the top.

## 5. SYSTEM DESIGN PRINCIPLE
Functional core, imperative shell. WHAT is allowed (`buyState`, `stockNote`, `basketProduct`) is in `lib/productPage.js`, tested without a browser. This file only holds the shopper's CHOICE and the clicks. DRY: it reuses the basket rules and the stock wording.

## 6. RULES
1. Always ask `buyState` before adding. Never add on a refused state.
2. Chips are real buttons in a radio group (`role="radiogroup"`, `role="radio"`, `aria-checked`).
3. A sold-out chip is disabled and carries the words "(Sold out)" for screen readers.
4. The message under the buttons is `aria-live`, so it is spoken when it appears.
5. It must be inside `<CartProvider slug="...">`.

## 7. PRACTICAL EXAMPLE
`<CartProvider slug={slug}><ProductBuyBox slug={slug} product={product} /></CartProvider>`

## 8. DECISIONS
- Add to basket stays ENABLED with no size chosen and tells the shopper why. A greyed-out button makes people wonder what is wrong.
- Buy now is the orange main button (impatient shopper); Add to basket is the quiet outlined one.
- Size-specific prices are NOT shown yet: checkout charges the product's price, so the page must not promise a different one.

## 9. WHERE USED
`app/shop/[slug]/p/[id]/page.js`.

## 10. TRADEOFFS
+ One clear place for the buying decision. - Buy now writes to storage directly, a small duplication of what the provider does, because reliability matters more here.

## 11. HOW TO USE
Import it in the product page inside `CartProvider`.

## PIECE BY PIECE (real life: the assistant at the counter)
`chosenId` is which size tag the shopper touched. `notice` is the assistant's sentence ("Which size?"). `choices` is the rail of tags. `state` is the assistant checking: size chosen? any left? `addToBasket` puts the item in the basket. `buyNow` puts it in the basket AND walks to the till (`router.push`).


---
## ADDED (Week 30 Day 3, Batch 2: size prices shown)
The big price now lives in this component (moved from the product page, because it follows the chosen size and only this component remembers the size). Before a size is chosen it reads "From KES x" when sizes cost different amounts. The mobile bar price also follows the size. Rules: [productPage.md](../../lib/productPage.md).
**When something goes wrong:** the price does not change when you tap a size: check `shownPrice = displayPrice(product, chosen)` and that the size has a `price_cents` in the API answer.

## CHANGED IN THE SINGLE-SHOP FLOW (Batch 1)

After the first add, "Add to basket" becomes a - n + stepper (edits this product and size only). A bold "View basket" with "N in your basket" sits under the buttons and opens the pop-up. "Buy now" still adds the item and goes to checkout.

## Week 31 Day 3 additions (shopper side of How customers buy)

New props `buying` (default: Order now only) and `shopName`. When Order now is on the bar is as before, with the orange button now reading **Order now** (it said Buy now). Ask on WhatsApp and Call shop are outline buttons (`ContactButtons`) under it, side by side. When Order now is off the basket buttons and View basket are hidden. The page link typed into the WhatsApp message is read in the browser after load.

## UPDATE (Week 31 Day 4, Interest and visits)

Now uses useTrackEvent (apps/web/src/hooks/useTrackEvent.js) and kindForButton (apps/web/src/lib/trackEvent.js) to count a tap on Ask on WhatsApp or Call shop for this product. Guide: apps/web/docs/src/hooks/useTrackEvent.md. Nothing was removed.
