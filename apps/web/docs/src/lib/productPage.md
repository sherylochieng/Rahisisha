# productPage.js: every decision of the product page, in plain functions

**FILE:** `apps/web/src/lib/productPage.js`   **Added in:** Week 30 Day 3, Feature 3b (the product page)
**Tests:** `apps/web/tests/productPage.test.mjs` (24 tests)

## 1. WHY THIS FILE EXISTS
All the DECISIONS of the public product page live here: which photos to show, what the size choices are, whether the shopper may buy yet, what the stock note says and what goes in the basket. The page and its two components only draw and call these.

## 2. WHY IMPORTANT
The page is where the shopper decides to pay. A wrong "you can buy" (no size picked, a sold-out size) costs a sale or an angry customer. Rules in pure functions are tested in milliseconds without a browser.

## 3. DANGER
1. The numbers are for SHOWING. Stock words come from the server; the real stock check happens at payment. `buyState` is never a promise that stock exists.
2. Never invent a price. The page shows the product's price only; the server re-reads the real price at checkout. A different price for one size comes with the safe-stock feature.
3. Never trust a photo index from outside: always `clampIndex` it.

## 4. WHAT IT SOLVES
| Function | What it gives |
|---|---|
| `galleryUrls(product)` | The photo addresses to show, max 3 |
| `clampIndex(i, count)` | A safe photo number, never out of range |
| `sizeLabel(variant)` | `"M"` or `"M Floral"` |
| `heading(options)` | `"Size"` or `"Size, Pattern"` |
| `sizeChoices(options)` | The chips: `{ id, label, soldOut, left }`, in the owner's order |
| `findChoice(choices, id)` | The chosen chip or `null` |
| `buyState(product, choices, chosenId)` | `{ ok, reason }` where reason is `null`, `'pick_size'` or `'sold_out'` |
| `reasonText(reason)` | The plain sentence for a refusal |
| `stockNote(product, choice)` | `{ text, tone }` ("Only 2 left") or `null` |
| `basketProduct(product, choice)` | What `addItem()` wants, with the cover photo and size |

## 5. SYSTEM DESIGN PRINCIPLE
**Functional core, imperative shell.** This is the pure core (no React, no browser, no network). The components are the thin shell that holds the clicks and the picture.

## 6. RULES
1. Pure functions only.
2. At most 3 photos are ever shown (the same limit as the owner screen, the API and the database).
3. A product with sizes cannot be bought until one available size is chosen.
4. A sold-out product, or a sold-out size, can never be bought, even if the screen sent it.

## 7. PRACTICAL EXAMPLE
```js
const choices = sizeChoices(product.options);
buyState(product, choices, null);    // { ok: false, reason: 'pick_size' }
buyState(product, choices, 'v-m');   // { ok: true,  reason: null }
```

## 8. DECISIONS
- No size is pre-selected. A shopper who must choose should choose; a pre-selected "S" gets bought by mistake.
- Sold-out sizes stay in the list (struck through, not selectable), in the owner's order, so S, M, L stay in order and the shopper sees the full range.
- Imports end in `.js` so plain `node --test` can load the file.

## 9. WHERE USED
`ProductGallery.js`, `ProductBuyBox.js`, `app/shop/[slug]/p/[id]/page.js`.

## 10. TRADEOFFS
+ Everything decided in one tested place. - The component still has to remember WHICH size is chosen (that is state, not a rule).

## 11. HOW TO USE
`import { sizeChoices, buyState } from '../../lib/productPage';`

## PIECE BY PIECE (real life: the assistant at the counter)
`galleryUrls` lays the photos out front first, never more than three. `clampIndex` says "photo 7 of 3? the last one". `sizeLabel` is the tag on the rail. `sizeChoices` is the rail of tags (a line through a tag means sold out). `buyState` is the assistant saying "which size?" or "sorry, none left". `stockNote` is "only 2 left" said softly. `basketProduct` writes the order slip line.
## ADDED IN THE SECOND STEP: `cardAction(product)`

Decides the button on a shop card from what the owner entered: `'sold_out'` when the product word is `sold_out`; `'choose_size'` when the product has at least one NAMED size; otherwise `'add'`. Missing data gives a safe `'add'`, never a crash. Tested by 5 more tests in `productPage.test.mjs` (now 29). Used by `components/shop/CardAction.js`.
