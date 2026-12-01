# basketPanel.js: the small rules behind the basket panel

**FILE:** `apps/web/src/lib/basketPanel.js`   **Added in:** Week 30 Day 3, Feature 3b
**Tests:** `apps/web/tests/basketPanel.test.mjs` (9 tests)

## 1. WHY THIS FILE EXISTS
The small calculations the basket panel needs: a line's total, "1 item" / "3 items", the name with its size, and what the `−` button should do.

## 2. WHY IMPORTANT
The shopper reads these just before paying. A wrong total, or a `−` that removes when it should reduce, costs trust.

## 3. DANGER
Totals here are for SHOWING. The server recalculates the real total at checkout.

## 4. WHAT IT SOLVES
| Function | Gives |
|---|---|
| `lineTotalCents(line)` | price x quantity of one line |
| `itemsLabel(count)` | `"1 item"` / `"3 items"` |
| `lineName(line)` | `"Ankara dress"` or `"Ankara dress, M"` |
| `minusAction(line)` | `'reduce'` above 1, `'remove'` at 1 |
| `plusDisabled(line)` | `true` at the limit of 50 |

## 5. SYSTEM DESIGN PRINCIPLE
Functional core, imperative shell: `BasketPanel.js` only draws and forwards taps.

## 6. RULES
1. Pure functions.
2. `−` at quantity 1 REMOVES the line, the same as the small `− 1 +` control on a shop card, so they never disagree.
3. `+` stops at `MAX_QUANTITY`, the server's limit.

## 7. PRACTICAL EXAMPLE
`lineTotalCents({ priceCents: 250000, quantity: 2 })` is `500000`. `minusAction({ quantity: 1 })` is `'remove'`.

## 8. DECISIONS
A separate small file (not inside `cart.js`): `cart.js` holds the basket DATA rules; this holds how the panel PRESENTS them. Imports end in `.js` so plain `node --test` can load it.

## 9. WHERE USED
`components/shop/BasketPanel.js`.

## 10. TRADEOFFS
+ Tiny and exact. - One more small file.

## 11. HOW TO USE
`import { lineTotalCents, minusAction } from '../../lib/basketPanel';`

## PIECE BY PIECE (real life: the order slip)
`lineTotalCents` is "2 dresses x 2,500 = 5,000". `itemsLabel` is "1 item" or "3 items" on the slip. `lineName` is "dress, M". `minusAction` is "take one away, or take the line off if it is the last one". `plusDisabled` is "that is all I can pack".

## ADDED IN THE SINGLE-SHOP FLOW (Batch 1)

New exports, nothing removed: `FOLD_AFTER` (3), `visibleLines`, `hiddenCount`, `foldLabel` (the "Show N more items" fold), `shouldPulse` (flash only when the count goes up from a known number) and `productCountNote` ("2 in your basket"). Tested in [basketFold.test.mjs](../../../tests/basketFold.test.mjs).
