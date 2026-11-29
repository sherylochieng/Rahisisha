# basketPanel.test.mjs: the basket panel number rules

**FILE:** `apps/web/tests/basketPanel.test.mjs`   **Added in:** Week 30 Day 3, Feature 3b   **Tests:** 9

## 1. WHY THIS FILE EXISTS
To pin down the rules behind the basket panel: line totals, the "1 item / 3 items" words, names with sizes, and what the `−` and `+` buttons do.

## 2. WHY IMPORTANT
The shopper reads these just before paying.

## 3. DANGER (what breaks without it)
A change could make `−` at 1 do nothing, or let `+` pass the limit of 50 that the server refuses.

## 4. WHAT IT SOLVES
Totals (2 x 2,500 = 5,000); "1 item" vs "N items"; the name with and without a size; `−` reduces above 1 and removes at 1 (and at a broken 0); `+` is disabled only at 50; the limit equals the server's 50.

## 5. SYSTEM DESIGN PRINCIPLE
Test the pure core with plain `node --test`: no browser, milliseconds.

## 6. RULES
Imports end in `.js`. One behaviour per test, named in plain words.

## 7. PRACTICAL EXAMPLE
`minusAction({ quantity: 1 })` must be `'remove'`; `{ quantity: 3 }` must be `'reduce'`.

## 8. DECISIONS
Hand-made lines (no fixtures) so each test shows its whole story.

## 9. WHERE USED
`npm test` in `apps/web`.

## 10. TRADEOFFS
+ Instant. - Does not draw the panel (the component checks do).

## 11. HOW TO USE
`cd apps/web ; npm test`


## 12. PIECE BY PIECE (read the code with real life beside it)

The test file has the same explanations as comments right above each piece of code. Here they are in one place to read away from the code.

### The tools and ready-made data

| Piece | What it is, in simple words |
|---|---|
| `import { lineTotalCents` | The five small helpers the basket sheet uses to show each line. |
| `import { MAX_QUANTITY }` | The real limit (50) is imported, not typed again here, so if the limit changes this test follows it (DRY). |
| `const LINE =` | One ready-made basket line: 2 Ankara dresses, size M, KES 2,500 each (prices are stored in cents). Reused so each test stays short. |

### The checks, one by one

| Check | Real life |
|---|---|
| lineTotalCents | Price times quantity: 2 dresses at 2,500 shows 5,000. This is the number the shopper reads before paying. |
| itemsLabel | '1 item' vs '3 items'. Small words, but a wrong 'item(s)' looks careless on a payment screen. |
| lineName: adds the size | The shopper sees 'Ankara dress, M' so they know which size they are paying for. |
| lineName: no size | A soda has no size. It must show 'Soda', not 'Soda, ' with a dangling comma. |
| minusAction: reduces above 1 | At 2 or more, tapping the minus button lowers the quantity by one. |
| minusAction: removes the line at 1 | At 1, the minus button takes the item out. Matches what a shopper expects when they tap minus on the last one. |
| minusAction: a broken quantity | Defensive: if old saved data holds 0, the minus still removes it instead of making -1. |
| plusDisabled | The plus button greys out at the limit (50) so the shopper is stopped on screen, not by a server error at checkout. |
| the limit matches the server limit | A tripwire: the server refuses more than 50, so if either number changes alone this fails loudly. |

### How to use this when a test fails

Read the failing test name as a sentence, then find its row above. The "Real life" column tells you which shopper or shop owner would have been hurt, so you know how urgent it is.
