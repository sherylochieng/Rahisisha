**FILE: apps/web/tests/stockBuyView.test.mjs** (Week 31 Day 2)

RELATED FILES: [stockBuyView.test.mjs](../../tests/stockBuyView.test.mjs), [stockBuyView.md](../src/lib/stockBuyView.md), [stockReportView.md](../src/lib/stockReportView.md).

## WHAT THIS IS
Ten plain tests (no browser) of the What to buy rules.

## HOW TO USE
`node --test tests/stockBuyView.test.mjs`

## How to use this when a test fails
| Test | Real life if it fails | Urgency |
|---|---|---|
| 1 safe filter | A hand-edited link breaks the page | Medium |
| 2 addresses | Links get long, tabs stop matching | Low |
| 3 pills | A pill shows the wrong count | Medium |
| 4 tiles | The big numbers are wrong | High |
| 5 rows | Wrong red flag, link, or "Single option" wording | Medium |
| 6 message has no money | Your costs or prices reach a supplier | Urgent |
| 7 equals the API | A pill silently shows everything | High |
| 8 long message | WhatsApp refuses a too-long link | Medium |
| 9 empty | A share button for nothing | Low |
| 10 tab list | The What to buy tab is missing | High |

Fix order: 6, 7, 4 in stockBuyView.js.

## WHEN SOMETHING GOES WRONG
Test 6 failing: someone added a money field to the share text. Remove it first.

## IF YOU ONLY READ THIS PART
Test 6 keeps your private numbers out of the supplier message.

## UPDATE (Week 31 Day 2, tiles as filters)
Test 4 now also checks the tile links and the lit state. New test 4b: the chosen tile is lit and links back to All (affects: a tile that does not go back to All traps you in a filter; Medium). Total: 11 tests.
