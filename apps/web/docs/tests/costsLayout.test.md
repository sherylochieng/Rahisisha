**FILE: apps/web/tests/costsLayout.test.mjs** (Week 31 Day 2)

RELATED FILES: [costsLayout.test.mjs](../../tests/costsLayout.test.mjs), [costs.page.md](../src/app/costs.page.md), [AddCostsForm.md](../src/components/owner/AddCostsForm.md), [useAddCosts.md](../src/hooks/useAddCosts.md).

## WHAT THIS IS
Ten tests that read the source (comment lines dropped) and check the rules a pure test cannot.

## HOW TO USE
`node --test tests/costsLayout.test.mjs`

## How to use this when a test fails
| Test | Real life if it fails | Urgency |
|---|---|---|
| 1 loud errors | A failed API shows a calm empty list | Urgent |
| 2 server vs client | The page becomes slow or the form breaks | Medium |
| 3 empty and pages | Empty shops see a broken page | Medium |
| 4 switch ON | Past sales silently stay without a cost | High |
| 5 Save guard | Double saves or saving nothing | High |
| 6 keep typing | A failed save wipes 20 typed costs | High |
| 7 one Save, no row links | Two ways to save twice | Medium |
| 8 labelled switch | A screen reader cannot name it | Low |
| 9 api call | The website and API disagree on the body | Urgent |
| 10 loading | A blank screen while waiting | Low |

## WHEN SOMETHING GOES WRONG
A test fails after a harmless rename: update the regex in the test, not the code, and say why.

## IF YOU ONLY READ THIS PART
Tests 1, 4, 6 and 9 protect the owner's data and trust.
