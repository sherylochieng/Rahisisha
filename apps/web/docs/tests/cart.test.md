# cart.test.mjs: the basket rules, especially size-aware lines

**FILE:** `apps/web/tests/cart.test.mjs`   **Added in:** Week 30 Day 3, Feature 3b   **Tests:** 18 (the basket had no tests before)

## 1. WHY THIS FILE EXISTS
To pin down the basket rules, above all the new rule: the same product in two sizes is two lines.

## 2. WHY IMPORTANT
The basket is what the customer is about to pay for. A merge bug means a wrong total or a wrong item.

## 3. DANGER (what breaks without it)
A change could merge two sizes into one line, or leave a size behind when another is removed, with nothing to warn you.

## 4. WHAT IT SOLVES
| What it proves |
|---|
| `lineKey`: product id alone, or `product:size` |
| New product is a line of 1 with no size; same product again raises the quantity (old behaviour kept) |
| Two sizes are two lines; the same size again raises that line only |
| Limits: quantity 50, 30 lines; the old list is never changed |
| `hasLine`, `setQuantity`, `removeItem`, `quantityOf` act on one size only; unsized products still work with no size argument |
| `cartCount` and `cartTotalCents` add up across sizes |
| `toCheckoutItems`: one line per product, sizes added together, no prices, capped at 50 |
| `loadCart` is safe outside a browser |

## 5. SYSTEM DESIGN PRINCIPLE
Test the pure core with plain `node --test`. `loadCart` is only checked for the "no browser" case; storage itself is the browser's job.

## 6. RULES
Imports end in `.js`. One behaviour per test.

## 7. PRACTICAL EXAMPLE
Add dress M, dress L, dress L, a soda: `toCheckoutItems` must give dress x3 and soda x1.

## 8. DECISIONS
Hand-made baskets in each test (no fixtures) so the whole story is visible.

## 9. WHERE USED
`npm test` in `apps/web`.

## 10. TRADEOFFS
+ Instant. - Does not test real browser storage.

## 11. HOW TO USE
`cd apps/web ; npm test`


## 12. PIECE BY PIECE (read the code with real life beside it)

The test file has the same explanations as comments right above each piece of code. Here they are in one place to read away from the code.

### The tools and ready-made data

| Piece | What it is, in simple words |
|---|---|
| `import {` | Everything under test comes from the one basket file (lib/cart.js). No browser is needed because these are plain functions on plain lists. |
| `const SODA =` | A product with no sizes: a KES 80 soda. Prices are in cents (8000). |
| `const dress =` | A small factory: the same dress in any size. dress('v-m','M') is the M, dress('v-l','L') the L. Lets tests build two sizes of ONE product in one line. |

### The checks, one by one

| Check | Real life |
|---|---|
| lineKey: just the product id | The line's name tag. No size: the product id alone, so old saved baskets still match. With a size: 'product:size', so M and L get different tags. |
| addItem: a new product is a line of 1 | First tap of Add puts one soda in the basket, with no size. |
| addItem: the same product again | Tapping Add twice on the soda makes quantity 2, not two separate lines (behaviour from before sizes, kept). |
| addItem: two sizes of one product | The core new rule: a dress in M and a dress in L are two lines, because the shop must pack two different sizes. |
| addItem: the same size again | Adding L twice raises only L. M stays at 1. |
| addItem: never past the quantity limit | Stops at 50 per line and 30 lines. Protects the server, the screen and the M-Pesa total from silly numbers. |
| addItem: does not change the old list | Functions return a NEW list and leave the old one alone. React relies on this to notice that something changed. |
| hasLine | Buy now asks 'is this size already in the basket?' so it never adds it a second time. |
| setQuantity: changes only the named size | Setting L to 4 must not touch M. Like changing one row on a receipt. |
| setQuantity: 0 removes | Quantity 0 removes just that size; typing 9999 is trimmed to the limit. |
| removeItem: takes out one size | Remove on M leaves L in the basket. |
| removeItem and setQuantity without a size | Products with no sizes still work when no size is passed, so the older screens do not break. |
| quantityOf | How many of this size are in the basket? Used for the small - 1 + control on the card. |
| cartCount and cartTotalCents | The basket bar numbers: 3 items, and 2 dresses (2 x 2,500) plus a soda 80 = KES 5,080, added across sizes. |
| toCheckoutItems: one line per product | At checkout the server gets only product id and quantity. Sizes of one dress are added together (1 M + 2 L = 3). No prices are sent; the server uses its own. |
| toCheckoutItems: the summed quantity | 40 M + 40 L would be 80, but the server accepts 50 per product, so it is trimmed to 50. |
| loadCart is safe outside a browser | The server renders pages without a browser or saved basket. This proves loadCart returns an empty basket instead of crashing. |

### How to use this when a test fails

Read the failing test name as a sentence, then find its row above. The "Real life" column tells you which shopper or shop owner would have been hurt, so you know how urgent it is.


---
## ADDED (Week 30 Day 3, Batch 2: safe stock at payment)
Two `toCheckoutItems` tests were **changed on purpose** (they said "sizes added together"; they now say "one entry per size with its variantId", and the 50 cap applies per line) and one test was added: a line without a size has NO `variantId` key at all. Total web tests: 116.
