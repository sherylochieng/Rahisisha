**FILE: apps/web/tests/costsView.test.mjs** (Week 31 Day 2)

RELATED FILES: [costsView.test.mjs](../../tests/costsView.test.mjs), [costsView.md](../src/lib/costsView.md).

## WHAT THIS IS
Nine plain tests with no browser for the Add costs rules.

## HOW TO USE
`node --test tests/costsView.test.mjs`

## How to use this when a test fails
| Test | Real life if it fails | Urgency |
|---|---|---|
| 1 page words | A typed page word shows a wrong page | Low |
| 2 row words | The owner sees wrong units or price | Medium |
| 3 blank skipped | A blank box becomes a cost of 0: profit lies | Urgent |
| 4 whole cents | KES 1200 saved as the wrong amount | Urgent |
| 5 bad amount | A typo is sent to the API | High |
| 6 sentences | The owner is told the wrong number of past sales | High |
| 7 summary | The owner is not told a product has no sizes | Medium |
| 8 limits equal API | Page numbers lie or a valid cost is refused | High |
| 9 links | Sales or Today open a different page | Medium |

Fix order: 3, 4, 5, then the rest, in costsView.js.

## WHEN SOMETHING GOES WRONG
Test 8 fails after a limit change: change both sides in the same commit.

## IF YOU ONLY READ THIS PART
Tests 3 to 5 protect your profit numbers.
