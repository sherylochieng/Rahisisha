# bestEarnersLayout.test.mjs: wiring guards for the Best earners card

**File:** `apps/web/tests/bestEarnersLayout.test.mjs`   **Guide:** `apps/web/docs/tests/bestEarnersLayout.test.md`   **Added:** Week 31 Day 1 (Batch C3)

**RELATED FILES**
- [bestEarnersLayout.test.mjs](../../tests/bestEarnersLayout.test.mjs): the tests
- [BestEarners.js](../../src/components/owner/BestEarners.js) and [guide](../src/components/owner/BestEarners.md)
- [dashboard.page.md](../src/app/dashboard.page.md): the Overview page
- [profitView.test.md](profitView.test.md): the rule tests

## WHY THIS FILE EXISTS
There is no browser test runner. These text checks make sure the card stays wired into the Overview, never fetches by itself, cannot crash the Overview when its request fails, and never uses unsafe markup.

## DANGER
They pin names and words, not looks. Check the look on a phone and a computer by eye.

## HOW TO USE THIS WHEN A TEST FAILS
| Test | Who is hurt | Fix first |
|---|---|---|
| Overview draws the card | owners never see profit | `dashboard/page.js` import and tag |
| request cannot crash the Overview | one failed request breaks the whole Overview | the `.catch(() => null)` |
| the page uses `profitPath` | the address is written in two places and drifts | `dashboard/page.js` |
| card never fetches | the card could freeze or flash | `BestEarners.js` |
| no `dangerouslySetInnerHTML` | a product name could run code | `BestEarners.js` |
| card uses `profitCardView` | words spread over two files | `BestEarners.js` |
| shop link card and Best sellers still there | the layout change removed something | `dashboard/page.js` |
| note with status role | screen readers miss the note | `BestEarners.js` |

If you renamed something on purpose, update the word in the test and in this guide in the same commit.

## IF YOU ONLY READ THIS PART
Eight text checks that keep the card in place, safe, and unable to take the Overview down.

## UPDATE (Week 31 Day 2, Setup checklist)
One check changed: the Overview may use `<TrackedShopLinkCard` (which wraps `<ShopLinkCard`). The regex is now `/<(Tracked)?ShopLinkCard/`. Nothing else changed.
