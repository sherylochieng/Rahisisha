**FILE: apps/api/tests/stockBuy.shape.test.js** (Week 31 Day 2)

RELATED FILES: [stockBuy.shape.test.js](../../tests/stockBuy.shape.test.js), [stockBuy.service.md](../src/services/stockBuy.service.md).

## WHAT THIS IS
Seven pure tests of how rows become the shopping list.

## HOW TO USE
`node --experimental-vm-modules node_modules/jest-cli/bin/jest.js tests/stockBuy.shape.test.js --runInBand`

## How to use this when a test fails
| Test | Real life if it fails | Urgency |
|---|---|---|
| 1 suggested quantity | You order the wrong amount | Urgent |
| 2 order | The wrong product is on top | Medium |
| 3 status | Sold out and low are mixed up | Medium |
| 4 filter keeps totals | Totals jump when you tap a pill | Medium |
| 5 size labels | A size reads wrongly on the list | Medium |
| 6 long lists | A huge list slows the page | Low |
| 7 empty and odd input | A new shop or a bad row crashes the page | Medium |

## WHEN SOMETHING GOES WRONG
Test 1 first: it protects the quantity the supplier receives.

## IF YOU ONLY READ THIS PART
Test 1 guards the quantity you order.
