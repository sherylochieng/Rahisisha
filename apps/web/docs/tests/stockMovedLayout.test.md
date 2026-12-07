**FILE: apps/web/tests/stockMovedLayout.test.mjs** (Week 31 Day 2)

RELATED FILES: [stockMovedLayout.test.mjs](../../tests/stockMovedLayout.test.mjs), [reports.stock.moved.page.md](../src/app/reports.stock.moved.page.md), [StockReportTabs.md](../src/components/owner/StockReportTabs.md).

## WHAT THIS IS
Nine tests that read the source (comments dropped) to prove layout and safety rules.

## HOW TO USE
`node --test tests/stockMovedLayout.test.mjs`

## How to use this when a test fails
| Test | Real life if it fails | Urgency |
|---|---|---|
| 1 serverGet, no catch | A broken API shows calm zeros | Urgent |
| 2 server page, client toolbar | The page loses server rendering | Medium |
| 3 page 1, period kept, replace | Search resets your period, Back fills | Medium |
| 4 same grid | Numbers under wrong titles | High |
| 5 one link per row | Broken taps | High |
| 6 empty and pages conditional | Empty boxes or useless page numbers | Low |
| 7 loading placeholder | Blank screen while waiting | Low |
| 8 shared tab bar | A tab lights wrongly | Medium |
| 9 pills and reasons | The page loses its main parts | Medium |

## WHEN SOMETHING GOES WRONG
Tests 1 and 5 first.

## IF YOU ONLY READ THIS PART
Test 1 keeps errors loud; test 5 keeps rows tappable.
