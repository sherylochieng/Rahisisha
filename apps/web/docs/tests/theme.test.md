# **apps/web/tests/theme.test.mjs**: tests for the shared look

*(Week 30 Day 5, Batch C1c web)*

**RELATED FILES**
- [apps/web/tests/theme.test.mjs](../../tests/theme.test.mjs): the tests.
- [apps/web/src/lib/theme.js](../../src/lib/theme.js): code under test; guide: [theme.md](../src/lib/theme.md).
- [apps/web/src/components/shared/TagPill.js](../../src/components/shared/TagPill.js): uses `TONES`; guide: [TagPill.md](../src/components/shared/TagPill.md).
- [apps/web/src/lib/stockAdjust.js](../../src/lib/stockAdjust.js): the tone words `movementTag` can return.

## HOW TO RUN
`cd apps/web` then `node --test tests/theme.test.mjs`. Expect **3 passed**.

## THE TESTS
| # | Test | REAL LIFE: who is hurt if it fails |
|---|---|---|
| 1 | the theme holds the Orders sizes | Pages stop matching Orders after an accidental edit |
| 2 | every value is a plain string with no unfinished `${` pieces | Tailwind drops the class and the style silently vanishes |
| 3 | every tone `movementTag` can return has colours, and the panel is the approved blue one | A tag shows uncoloured; the panel changes look |

## How to use this when a test fails
Read the name as a sentence; find its row. Test 2 is the sneaky one: it means a class was written in pieces. Fix by writing the whole class. Test 1: either undo the edit, or if you chose a new size on purpose, update the test in the same commit.

## REUSE IN FUTURE PROJECTS
Copy beside `theme.js` in any Tailwind project; change the expected sizes to your own scale.

## IF YOU ONLY READ THIS PART
`node --test tests/theme.test.mjs` → 3 passed. Failing test 2 means a half-built class name.

---

## UPDATE (6 Dec, shared UI kit v1): 6 tests now

Test 3 now expects the **light orange** panel (`border-t-2 border-brand-orange bg-orange-50`). New: **4** the lit recipes (card, tile, pill, tab, panel) are all orange and none mentions navy or blue, and the resting ones are grey (REAL LIFE: a page whose open card drifts back to navy stops matching Orders); **5** the column title bar is a visible grey box with 11px bold capitals (REAL LIFE: the titles must be readable); **6** `STATUS_TONES` has all four stock tones (REAL LIFE: In stock, Running low, Sold out, Not counted each need a colour). Run: `node --test tests/theme.test.mjs`, expect 6 passed.

---

## UPDATE (6 Dec, later): the panel is blue again

Test 3 now expects the blue panel (`border-t-2 border-blue-600 bg-blue-50`); test 4 covers the orange recipes (card, tile, pill, tab) and `tabDisabled`, and no longer includes the panel in the "no navy or blue" check, because the blue panel is the approved design. Still 6 tests.

## UPDATE (Week 31 Day 1, Overview in the shared look)
Test 7 was ADDED: `THEME.sectionCard` is the grey-200 box with no shadow, and `hintUp` / `hintDown` are green and red. If it fails, someone edited those three recipes in `theme.js`; check [theme.md](../src/lib/theme.md).

---

## UPDATE (Week 31 Day 5, DRY: one shared look)

One test was added at the end: it checks the four new recipes (`notice`, `outlineButton`, `ctaButton`, `ctaButtonOff`) keep their look. If it fails, the plan screens' note and buttons would change at once.
