# profitView.test.mjs: tests of the Best earners rules

**File:** `apps/web/tests/profitView.test.mjs`   **Guide:** `apps/web/docs/tests/profitView.test.md`   **Added:** Week 31 Day 1 (Batch C3)

**RELATED FILES**
- [profitView.test.mjs](../../tests/profitView.test.mjs): the tests
- [profitView.js](../../src/lib/profitView.js) and [guide](../src/lib/profitView.md): the rules under test
- [profit.happy-path.test.md (API)](../../../api/docs/tests/profit.happy-path.test.md): produces the data shape used here
- [bestEarnersLayout.test.md](bestEarnersLayout.test.md): the wiring guards

## HOW TO RUN
`cd apps/web` then `node --test tests/profitView.test.mjs`. Expect 9 passing. The whole suite is `npm test` (688 with this batch).

## HOW TO USE THIS WHEN A TEST FAILS
| Test | Who is hurt if it fails | Urgency | Fix first |
|---|---|---|---|
| request address is month and five | the card asks the API for the wrong thing | high | `profitPath` |
| ready: words, rows and links | wrong numbers or links on the card | high | `profitCardView` rows |
| empty: invitation sentence | new shops see "KES 0 at 0%" | medium | the `empty` branch |
| needsCost: add-costs message and note | owners do not know what to do | high | the `needsCost` branch |
| note words singular and plural | confusing note | low | the note text |
| unavailable never throws | one bad answer crashes the Overview | highest | the first `if` of `profitCardView` |
| a loss shows a minus | a loss looks like a gain | high | `signedKes` |
| money and percent words | wrong text everywhere | medium | `signedKes`, `percentText` |
| odd names are encoded in the link | broken search link | low | `bestSellerHref` |

## MUTATION CHECKS DONE
Null margin turned into 0% (2 failed), loss without minus (2), request not caught on the page (1), note hidden (2), card that fetches by itself (1). All caught, then restored.

## IF YOU ONLY READ THIS PART
"unavailable never throws" is the most important: it keeps the whole Overview open if profit fails.
