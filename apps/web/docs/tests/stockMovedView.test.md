**FILE: apps/web/tests/stockMovedView.test.mjs** (Week 31 Day 2)

RELATED FILES: [stockMovedView.test.mjs](../../tests/stockMovedView.test.mjs), [stockMovedView.md](../src/lib/stockMovedView.md), [stockReportView.md](../src/lib/stockReportView.md).

## WHAT THIS IS
Ten plain tests (no browser) of the What moved rules.

## HOW TO USE
`node --test tests/stockMovedView.test.mjs`

## How to use this when a test fails
| Test | Real life if it fails | Urgency |
|---|---|---|
| 1 safe address words | A hand-edited link breaks the page | Medium |
| 2 defaults out of the address | Links get long, tabs stop matching | Low |
| 3 period pills | Picking a period loses your search | Medium |
| 4 signed | A lower count looks like a gain | High |
| 5 tiles | The big numbers are wrong | Urgent |
| 6 reasons card | Losses are named wrongly | Medium |
| 7 equals the API | A pill silently shows 30 days | High |
| 8 rows | Wrong colours, wrong link | Medium |
| 9 empty words | A quiet shop sees a confusing box | Low |
| 10 tab list | The What moved tab is missing | High |

Fix order: 5, 4, 7, then the rest, in stockMovedView.js.

## WHEN SOMETHING GOES WRONG
Test 7 failing right after an API change: update the web list to match the API, never the other way round without thought.

## IF YOU ONLY READ THIS PART
Tests 4, 5 and 7 protect the numbers and their words.
