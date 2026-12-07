**FILE: apps/web/tests/stockBuyLayout.test.mjs** (Week 31 Day 2)

RELATED FILES: [stockBuyLayout.test.mjs](../../tests/stockBuyLayout.test.mjs), [reports.stock.buy.page.md](../src/app/reports.stock.buy.page.md), [StockBuyRow.md](../src/components/owner/StockBuyRow.md).

## WHAT THIS IS
Nine tests that read the source (comments dropped) to prove layout and safety rules.

## HOW TO USE
`node --test tests/stockBuyLayout.test.mjs`

## How to use this when a test fails
| Test | Real life if it fails | Urgency |
|---|---|---|
| 1 serverGet, no catch | A broken API shows a calm empty list | Urgent |
| 2 server components | The page loses server rendering | Medium |
| 3 filter pills | The pills disappear or light wrongly | Medium |
| 4 same grid | Numbers under wrong titles | High |
| 5 one link per row | Broken taps | High |
| 6 empty and share conditional | A share button for an empty list | Low |
| 7 loading placeholder | Blank screen while waiting | Low |
| 8 safe WhatsApp link, no money words | An unsafe link or private numbers leaving | Urgent |
| 9 shared tab bar | The tab lights wrongly | Medium |

## WHEN SOMETHING GOES WRONG
Tests 1 and 8 first.

## IF YOU ONLY READ THIS PART
Test 1 keeps errors loud; test 8 keeps the share link safe.

## UPDATE (Week 31 Day 2, link arrow and filter tiles)
New test 10: StatTile draws the link arrow only for links and can hide it (affects: read-out tiles look tappable, or links look dead; Medium). New test 11: the page passes `active` and `href` to the tiles (affects: the tiles stop filtering; High). Total: 11 tests.
