**FILE: apps/api/tests/stockBuy.happy-path.test.js** (Week 31 Day 2)

RELATED FILES: [stockBuy.happy-path.test.js](../../tests/stockBuy.happy-path.test.js), [stockBuy.service.md](../src/services/stockBuy.service.md), [stockBuy.controller.md](../src/controllers/stockBuy.controller.md).

## WHAT THIS IS
Eight tests on a real database.

## THE DATA (shop StockBuy)
Floral dress M: 0 left, sold 12 (listed, buy 12). Floral dress L: 20 left (not listed). Kitenge top L: 2 left, sold 9 (buy 7). Gamma bag, no size words: 1 left, sold 4 and also 50 sold 40 days ago (buy 3). Ankara skirt M: 3 left, sold 3 (buy 1). Plain dress: never sold. Draft top: a draft. Old size: deleted. Totals: needs 4, out 1, low 3, units 23.

## HOW TO USE
`node --experimental-vm-modules node_modules/jest-cli/bin/jest.js tests/stockBuy.happy-path.test.js --runInBand`

## How to use this when a test fails
| Test | Real life if it fails | Urgency |
|---|---|---|
| 1 who is listed | The shopping list is wrong | Urgent |
| 2 quantities | You order the wrong amounts | Urgent |
| 3 totals | The big numbers are wrong | High |
| 4 old sales | Old sales inflate what you buy | High |
| 5 filter | The pills show the wrong list | Medium |
| 6 not listed | Drafts or deleted sizes appear | High |
| 7 unknown filter | A made-up word breaks the page | Low |
| 8 empty shop | New shops see an error | Medium |

Fix order: 1, 2, 4 in stockBuy.service.js.

## WHEN SOMETHING GOES WRONG
Test 4 fails if the 30 day window changed in salesPeriods.js.

## IF YOU ONLY READ THIS PART
Tests 1 and 2 prove the list and the quantities on a real database.
