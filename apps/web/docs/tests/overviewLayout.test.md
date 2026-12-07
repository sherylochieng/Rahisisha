# **apps/web/tests/overviewLayout.test.mjs**: keeps the Overview on the shared look

*(Week 31 Day 1, Overview in the shared look)*

**RELATED FILES**
- [apps/web/tests/overviewLayout.test.mjs](../../tests/overviewLayout.test.mjs): the code this guide explains.
- [apps/web/src/app/(authed)/dashboard/page.js](../../src/app/%28authed%29/dashboard/page.js) (guide [dashboard.page.md](../src/app/dashboard.page.md)): the page checked.
- [SectionCard.js](../../src/components/shared/SectionCard.js), [StatTile.js](../../src/components/shared/StatTile.js), [RestockCard.js](../../src/components/owner/RestockCard.js), [BestEarners.js](../../src/components/owner/BestEarners.js): the pieces checked.

## WHAT THIS IS
11 text checks (there is no browser test runner). Whole-line `//` comments are removed first so a sentence in a header cannot fool a check. Run: `cd apps/web && node --test tests/overviewLayout.test.mjs`.

## WHY IT EXISTS, WHY IMPORTANT, DANGER
A later edit that pastes the old `StatCard` back, drops a card, or lets a shared piece fetch data would be noticed late. These pin names and words, not looks: check phone and computer by eye.

## HOW TO USE THIS WHEN A TEST FAILS
| # | Test says | Who is hurt if it fails | Urgency | Fix first |
|---|---|---|---|---|
| 1 | tiles are StatTile, no StatCard | numbers go navy again, page stops matching Stock | low | page imports |
| 2 | every card is still there | an owner loses a card they use | high | the page JSX |
| 3 | boxes use SectionCard, no old shadow text | cards drift apart | low | page JSX |
| 4 | status is a TagPill from productStatusTag | colours differ from the rest of the app | low | page JSX |
| 5 | shared PageHeader keeps both buttons | Add product / View my shop disappear | high | page header block |
| 6 | profit request still caught | Overview crashes while the API deploys | high | the `.catch` line |
| 7 | shared pieces fetch nothing, keep no state | flashing or frozen cards on a phone | medium | remove fetch/state from the piece |
| 8 | StatTile keeps old props | Stock page tiles change | high | `StatTile` signature |
| 9 | RestockCard uses StatTile, links /products | restock tile loses its link or words | medium | `RestockCard.js` |
| 10 | BestEarners uses the shared pieces | Best earners looks different again | low | `BestEarners.js` |
| 11 | SectionCard ties heading to box | screen readers lose the card names | medium | `SectionCard.js` |

## WHEN SOMETHING GOES WRONG
If you renamed something on purpose, update the word in the test and in this guide. Never loosen a check just to make it pass: read what it protects first.

## IF YOU ONLY READ THIS PART
11 checks that Overview keeps every card, uses the shared look, and that the profit card can never take the page down.

## UPDATE (Week 31 Day 2, Setup checklist)
In test 2 the word list now expects `<TrackedShopLinkCard` where it expected `<ShopLinkCard` (Overview uses the wrapper that remembers a share). Nothing else changed.
