# productPage.test.mjs: the product page rules

**FILE:** `apps/web/tests/productPage.test.mjs`   **Added in:** Week 30 Day 3, Feature 3b   **Tests:** 29 (run with `npm test` in `apps/web`)

## 1. WHY THIS FILE EXISTS
To pin down every decision of the public product page: photos, sizes, whether the shopper may buy, the stock note and the basket line.

## 2. WHY IMPORTANT
These rules decide whether a shopper can pay. A wrong yes sells a sold-out size; a wrong no loses a sale.

## 3. DANGER (what breaks without it)
A change that lets a shopper buy without choosing a size, or buy a sold-out size, would pass silently.

## 4. WHAT IT SOLVES
| Group | What it proves |
|---|---|
| Photos | Order kept; never more than 3; junk gives an empty list; `clampIndex` stays inside and handles odd input |
| Sizes | `sizeLabel`, `heading`, `sizeChoices` keep the owner's order, mark sold out, give `left` only for low; nameless sizes skipped; `findChoice` |
| May buy | Needs a size; an unknown size counts as none; an available size is fine; sold-out size refused; sold-out product refused; unsized product buys straight away; sentences for each refusal |
| Stock note | "Only 2 left" for low; nothing for plenty or sold out; "Few left" for a low unsized product |
| Basket line | Carries the cover photo and the chosen size; an unsized product has none |
| Card button | `cardAction`: sizes in stock say `choose_size`; no sizes say `add`; sold out says `sold_out`; nameless sizes do not count; missing data is a safe `add` |

## 5. SYSTEM DESIGN PRINCIPLE
Test the pure core with plain `node --test`: no browser, no React, milliseconds.

## 6. RULES
Imports end in `.js`. One behaviour per test, named in plain words.

## 7. PRACTICAL EXAMPLE
`buyState(DRESS, sizeChoices(OPTIONS), null)` must equal `{ ok: false, reason: 'pick_size' }`.

## 8. DECISIONS
Small hand-made products (a dress with three sizes, a mug) instead of fixtures, so each test shows its whole story.

## 9. WHERE USED
`npm test` in `apps/web`.

## 10. TRADEOFFS
+ Instant and exact. - Does not draw anything; the component checks and the page build cover drawing.

## 11. HOW TO USE
`cd apps/web ; npm test`


## 12. PIECE BY PIECE (read the code with real life beside it)

The test file has the same explanations as comments right above each piece of code. Here they are in one place to read away from the code.

### The tools and ready-made data

| Piece | What it is, in simple words |
|---|---|
| `import {` | All the decisions of the product page and the card button live in lib/productPage.js as plain functions. This file checks each decision on its own. |
| `const OPTIONS =` | A made-up dress with three sizes: M (only 2 left), L (plenty), S (sold out). The three cases a real shop has. |
| `const DRESS =` | The product around those sizes: KES 2,500, two photos (front, back). |
| `const MUG =` | The opposite case: a KES 500 mug with no photos and no sizes. Many small shops sell items like this. |

### The checks, one by one

| Check | Real life |
|---|---|
| galleryUrls: addresses in the given order | The big photo and thumbnails follow the owner's order; the first is the cover. |
| galleryUrls: never more than 3 | Even if the server sent 5 photos, the page shows 3. The shop rule is 3 per product. |
| galleryUrls: junk and missing | Broken data (null, missing url, a number) is skipped. The page shows a letter tile instead of crashing. |
| clampIndex: stays inside | Tapping a thumbnail can never point past the last photo. |
| clampIndex: odd input | NaN, text or no photos at all gives photo 0, a safe default. |
| sizeLabel | Builds the chip text: 'M', or 'M Floral' when a product has two options. |
| heading | The title above the chips: 'Size' or 'Size, Pattern'. |
| sizeChoices: keeps the owner | Chips appear in the order the owner typed (S, M, L), and sold-out ones are marked to be struck through. |
| sizeChoices: "left" only | Only a nearly-gone size gets a number ('Only 2 left'); plenty and sold-out show none. The exact stock count is never revealed. |
| sizeChoices: a size with no name | A size row with no name is ignored, so the shopper never sees an empty chip. |
| findChoice | Finds the chosen chip by id, or null. Used when the shopper taps one. |
| buyState: a product with sizes needs a size | Add to basket and Buy now stay blocked until a size is chosen. Nothing is pre-selected, so nobody gets the wrong size by accident. |
| buyState: an unknown size id | A made-up size id counts as 'no size chosen'. |
| buyState: an available size | Pick M (2 left): allowed. |
| buyState: a sold-out size | Even if the screen somehow sent a sold-out size, the rule refuses it. The rule is not only the greyed-out look. |
| buyState: a sold-out product | A sold-out product is refused whatever else is true. |
| buyState: a product with no sizes | The mug can be bought straight away. |
| reasonText | Plain words for each refusal: 'Choose a size first.' / 'Sorry, this is sold out.' |
| stockNote: "Only 2 left" | A low size shows the urgency note, which helps the shop sell (and tells the truth). |
| stockNote: nothing for a size with plenty | No note when stock is plenty or the size is sold out, so there is no noise. |
| stockNote: before a size is chosen | Before choosing, a low product says 'Few left'. A healthy one says nothing. |
| basketProduct: carries the cover photo | What goes into the basket: id, name, price, cover photo and the chosen size (id and label). |
| basketProduct: an unsized product | No size gives variantId null and an empty label; no photo gives null. The basket handles both. |
| cardAction: a product with sizes | On a shop card, a product with sizes gets 'Choose size' (opens the page), because a size must be picked. |
| cardAction: a product with no sizes | No sizes means a one-tap 'Add' on the card. The owner never sets this; leaving sizes empty is the choice. |
| cardAction: a sold-out product | Sold out gives a grey disabled button whatever the sizes. |
| cardAction: sizes with no name | Nameless sizes do not count, so it is a plain Add. |
| cardAction: missing data | Missing data gives a safe 'Add', never a crash on a public page. |

### How to use this when a test fails

Read the failing test name as a sentence, then find its row above. The "Real life" column tells you which shopper or shop owner would have been hurt, so you know how urgent it is.


---
## ADDED (Week 30 Day 3, Batch 2: size prices shown)
Five tests: `sizeChoices` carries the size price or null; `priceFor` (own price wins, else product); `displayPrice` ("from" only when sizes differ; a chosen size shows exactly its price); `basketProduct` carries the chosen size's price. Real life: dress 2,500, L 2,800. Total web tests: 121.
