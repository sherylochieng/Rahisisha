# productHref.test.mjs: the product page address

**FILE:** `apps/web/tests/productHref.test.mjs`   **Added in:** Week 30 Day 3, Feature 3b   **Tests:** 4

## 1. WHY THIS FILE EXISTS
To pin down the address of the product page so a typo never ships a broken link on every shop card.

## 2. WHY IMPORTANT
Every card links through `productHref`. If it is wrong, no shopper can open a product.

## 3. DANGER (what breaks without it)
A renamed route folder or a changed shape would break every link while all other tests stay green.

## 4. WHAT IT SOLVES
The normal address; a real UUID kept as is; odd characters encoded so they cannot break out of the path; slug and id stay in their own places.

## 5. SYSTEM DESIGN PRINCIPLE
Test the single source of truth for addresses once, not on every screen.

## 6. RULES
Plain `node --test`; imports end in `.js`.

## 7. PRACTICAL EXAMPLE
`productHref('brio', 'abc')` must equal `/shop/brio/p/abc`.

## 8. DECISIONS
Tests describe behaviour in plain words so a failure reads like a sentence.

## 9. WHERE USED
`npm test` in `apps/web`.

## 10. TRADEOFFS
+ Instant. - Does not click a real link (the page build does that).

## 11. HOW TO USE
`cd apps/web ; npm test`


## 12. PIECE BY PIECE (read the code with real life beside it)

The test file has the same explanations as comments right above each piece of code. Here they are in one place to read away from the code.

### The tools and ready-made data

| Piece | What it is, in simple words |
|---|---|
| `import { productHref }` | The one function under test. Every shop card and the basket use this same function, so testing it once covers every link. |

### The checks, one by one

| Check | Real life |
|---|---|
| builds /shop/<slug>/p/<id> | Like checking a street address is written 'Number, Street, Town': the normal case, a shop slug and a product id give the right path. |
| a real product id is kept as it is | Real ids are long UUIDs (letters, digits, dashes). Proves they pass through untouched, so the page can find the product. |
| odd characters are encoded | A shop name or id with a space, slash or ? could send the shopper to the wrong page. Encoding makes them harmless, like putting a sealed envelope inside a bigger one. |
| slug and id stay in their own places | Splits the address on '/' and checks every piece sits in its slot: shop, slug, p, id. Catches a swapped order that still looks almost right. |

### How to use this when a test fails

Read the failing test name as a sentence, then find its row above. The "Real life" column tells you which shopper or shop owner would have been hurt, so you know how urgent it is.
