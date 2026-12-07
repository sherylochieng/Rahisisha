**FILE: apps/web/tests/stockReportLayout.test.mjs** (Week 31 Day 2)

RELATED FILES: [stockReportLayout.test.mjs](../../tests/stockReportLayout.test.mjs), [reports.stock.page.md](../src/app/reports.stock.page.md), [reports.page.md](../src/app/reports.page.md), [StockReportRow.md](../src/components/owner/StockReportRow.md), [StockReportToolbar.md](../src/components/owner/StockReportToolbar.md), [Sidebar.md](../src/components/owner/Sidebar.md).

## WHAT THIS IS
Ten tests that read the source (comment lines dropped) and check the rules a pure test cannot.

## HOW TO USE
`node --test tests/stockReportLayout.test.mjs`

## How to use this when a test fails
| Test | Real life if it fails | Urgency |
|---|---|---|
| 1 loud errors | A failed API shows calm zeros | Urgent |
| 2 server and client | The page slows down or the toolbar breaks | Medium |
| 3 page 1 and replace | Page 4 of a new search shows nothing; Back fills with steps | High |
| 4 same grid | Numbers sit under the wrong titles | Medium |
| 5 one link per row | A link inside a link breaks taps | High |
| 6 empty and pages | Empty shops see a broken page | Medium |
| 7 loading | A blank screen while waiting | Low |
| 8 menu item | The owner cannot find Reports | High |
| 9 Stock page and Dashboard links | The report is hard to reach | Medium |
| 10 hub list | A report is missing from the hub | Low |

## WHEN SOMETHING GOES WRONG
A failure after a harmless rename: update the test's pattern, not the code, and say why.

## IF YOU ONLY READ THIS PART
Tests 1, 3 and 5 protect the owner from a wrong-looking page.
