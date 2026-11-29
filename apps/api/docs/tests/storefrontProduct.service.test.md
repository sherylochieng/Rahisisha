# storefrontProduct.service.test.js: the product page rules, without a database

**FILE:** `apps/api/tests/storefrontProduct.service.test.js`   **Added in:** Week 30 Day 3, Feature 3b
**Tests:** 9 (run with `npm test -- storefrontProduct.service`)

## 1. WHY THIS FILE EXISTS
To check the rules of `readPublicProduct` quickly and exactly, with a fake database that answers each query in turn and remembers the SQL it was asked.

## 2. WHY IMPORTANT
The service decides what a stranger may see. Each rule needs a test that turns red the moment someone breaks it.

## 3. DANGER (what breaks without it)
A change that leaks a stock number or shows a draft product would pass silently.

## 4. WHAT IT SOLVES
| # | What it proves |
|---|---|
| 1 | No such public product: `null`, and it stops after ONE query |
| 2 | The product query only allows `active` and not-deleted |
| 3 | The photo query allows only approved photos, in seat order, at most 3 |
| 4 | Photos come out as `{ url, position }` in the given order |
| 5 | No photo rows but an old `image_url`: that one photo is shown |
| 6 | No photos and no old cover: an empty list |
| 7 | A product with no sizes counts as available, with empty options |
| 8 | Sizes come out as words, `left` only for low, and no raw stock number anywhere |
| 9 | Only the public fields come out (no SKU, no status) |

## 5. SYSTEM DESIGN PRINCIPLE
Test the decision logic with a fake collaborator (a stand-in database); test the wiring separately against the real one (the routes test).

## 6. RULES
The fake answers in the order the service asks. If the service's query order changes, these tests fail loudly and need a small update. That is a deliberate trade.

## 7. PRACTICAL EXAMPLE
`fakeDb([[productRow], [photoRows], [sizeRows]])` answers: the product, then its photos, then its sizes.

## 8. DECISIONS
Test 8 searches the whole JSON for the number `50` to prove a stock of 50 never leaks.

## 9. WHERE USED
`npm test` and CI.

## 10. TRADEOFFS
+ Very fast. - Tied to the order of queries.

## 11. HOW TO USE
`cd apps/api ; npm test -- storefrontProduct.service`


## 12. PIECE BY PIECE (read the code with real life beside it)

The test file has the same explanations as comments right above each piece of code. Here they are in one place to read away from the code.

### The tools and ready-made data

| Piece | What it is, in simple words |
|---|---|
| `import { readPublicProduct` | The function under test, plus the photo limit constant (3) so the test and the code share one number. |
| `function fakeDb` | A pretend database. It hands back prepared answers one by one and writes down each SQL it was asked. So no real database is needed, and we can inspect the exact SQL, like reading a waiter's order slip. |
| `const PRODUCT =` | A normal product row, KES 2,500 (250000 cents). Reused by most tests. |

### The checks, one by one

| Check | Real life |
|---|---|
| 1. no such public product | The shopper opens a link to a missing product. Answer is null and it stops after ONE query, with no wasted photo or size lookups. |
| 2. the product query only allows | Reads the SQL itself: only active and not-deleted products. A draft or removed item can never reach the public. |
| 3. the photo query only allows | The SQL asks only for approved photos, in position order, at most 3. |
| 4. photos come out | Photos leave as {url, position}, in the owner's order. |
| 5. no photo rows but an old image_url | Products from before the photo feature have only one old image. It is shown as the single photo. |
| 6. no photos and no old cover | No photos at all gives an empty list; the page draws a letter tile. |
| 7. a product with no sizes | No sizes means in stock with empty options, not an error. |
| 8. sizes come out as WORDS | Stock 2, 50 and 0 become low, in_stock and sold_out. 'left' shows only for the low size and the raw number 50 never appears. Competitors must not read a shop's real stock. |
| 9. only the public fields | A row with secret columns (sku, status) comes out with only the 7 public fields. Adding a new database column cannot leak by accident. |

### How to use this when a test fails

Read the failing test name as a sentence, then find its row above. The "Real life" column tells you which shopper or shop owner would have been hurt, so you know how urgent it is.
