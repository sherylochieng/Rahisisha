# sizesTable.test.mjs: 27 tests for the sizes table brain

**FILE:** `apps/web/tests/sizesTable.test.mjs`   **Added in:** Week 30 Day 3, Batch 4c-3b
**Run:** `cd apps/web && npm test` (script `node --test`, no extra packages)

## 1. WHY THIS FILE EXISTS
The web app had no test runner. These tests lock the pure rules in `lib/sizesTable.js`, `lib/stockText.js` and `lib/productFields.js` using Node's built-in runner.

## 2. WHY IMPORTANT
The rules mirror the API's. A drift (e.g. low-stock line 3 vs 4) would show owners one thing and shoppers another. The first test fails if the web threshold changes without the API.

## 3. DANGER
Imports end in `.js` (Node needs full file names). Use plain `node --test`, not `node --test tests/` (Node 22 treats the folder as a file).

## 4-6. WHAT, PRINCIPLE, RULES
Pure functions in, plain values out, no browser, no network. Each test names one rule.

## 7. EXAMPLE
"the same choice twice is refused (capitals do not matter) on the LATER row": rows S and s give an error on row 2 only.

## 8-10. DECISIONS, WHERE, TRADEOFFS
Tests cover rules, not drawing. Component behaviour was checked separately by simulating the form in a fake browser (type, toggle, save, failure paths) during the build; those throwaway checks are not committed to avoid adding heavy test packages.

## 11. HOW TO USE
Add a case: copy a `test('...', () => {...})` block, call the function, `assert.equal`/`deepEqual`.

## 12. PIECE BY PIECE (groups)
Thresholds and words (3) | `sizesToBody` (6) | `sizesFromApi` + round trip (4) | `validateSizes` (9) | `serverErrorsToSizes` (2) | totals and notes (3) | `validateAbout` and steps (2). Expect: 27 passed.
