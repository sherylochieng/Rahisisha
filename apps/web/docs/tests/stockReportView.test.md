**FILE: apps/web/tests/stockReportView.test.mjs** (Week 31 Day 2)

RELATED FILES: [stockReportView.test.mjs](../../tests/stockReportView.test.mjs), [stockReportView.md](../src/lib/stockReportView.md).

## WHAT THIS IS
Ten plain tests, no browser, for the Money in stock rules.

## HOW TO USE
`node --test tests/stockReportView.test.mjs`

## How to use this when a test fails
| Test | Real life if it fails | Urgency |
|---|---|---|
| 1 safe words | A hand-edited address breaks the page | Medium |
| 2 addresses | Links are long or sort and page are lost | Medium |
| 3 tiles | The big numbers read wrongly | High |
| 4 missing cost | A product with no cost looks free (KES 0) | Urgent |
| 5 partly costed | The owner is not told items were left out | High |
| 6 row link | A row opens the wrong page | Low |
| 7 cost note | The owner is not told about missing costs | High |
| 8 equal to API | A sort falls back or page numbers lie | High |
| 9 empty words | Empty shops see confusing text | Low |
| 10 tabs and hub | The menu opens nothing | Medium |

Fix order: 4, 3, 5, 7, then the rest, in stockReportView.js.

## WHEN SOMETHING GOES WRONG
Test 8 failing after a change: change both sides in the same commit.

## IF YOU ONLY READ THIS PART
Test 4 keeps the money honest.
