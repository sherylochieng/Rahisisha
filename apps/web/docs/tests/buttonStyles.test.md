# buttonStyles.test.mjs: equal-size buttons

**FILE:** `apps/web/tests/buttonStyles.test.mjs`   **Added in:** Week 30 Day 3, Products page, step 2b   **Tests:** 6
**RELATED FILES:** [buttonStyles.test.md](buttonStyles.test.md) (its guide) · [buttonStyles.js](../../src/components/owner/buttonStyles.js) (the file under test) · [package.json](../../package.json) (npm test runs node --test)

## 1. WHY THIS FILE EXISTS
Pins down that every full-size action button on the Products page has exactly the same size, and that Share on WhatsApp stays the brand orange.

## 2. WHY IMPORTANT
You asked for equal-size buttons; this is the check that keeps them equal when someone restyles one.

## 3. DANGER (what breaks without it)
Without it, one edited class would make a button a different size and the row would look untidy again, with every other test green.

## 4. WHAT IT SOLVES
6 checks: same size words on every full-size kind, exactly one width and height, greyed-out is the same size, primary is orange (not green), buttonClass picks the right look, only the small button differs.

## 5. SYSTEM DESIGN PRINCIPLE
Test the single source of truth for a design rule once, instantly.

## 6. RULES
Plain `node --test`; imports end in .js; REAL LIFE comment above every test; WHAT THIS IS above fixtures.

## 7. PRACTICAL EXAMPLE
BTN.neutral and BTN.dark both contain `w-[150px]` and `h-9`.

## 8. DECISIONS
Check the class words, not pixels: we cannot measure a screen here, but the class words are what decide the size.

## 9. WHERE USED
`npm test` in apps/web, and CI.

## 10. TRADEOFFS
+ Instant. - Does not look at the real screen (you do, once, in the browser).

## 11. HOW TO USE
cd apps/web ; node --test tests/buttonStyles.test.mjs

## 12. HOW TO USE THIS WHEN A TEST FAILS
1. Read the test name as a sentence. 2. Find its row. 3. Fix `buttonStyles.js`, never the test.

| Test | Real life: who is hurt if it fails |
|---|---|
| 1. every full-size button has the same size words | you asked for every action button to be the same size; a button with a different size looks untidy. |
| 2. every full-size button has exactly one width and one height | a button with TWO width classes (say w-[150px] and w-[170px]) is secretly a different size. |
| 3. the greyed-out button is the same size as the others | a greyed-out Copy link on a hidden product must not change the row's size. |
| 4. the primary button is the brand orange | the Share on WhatsApp button stays the project orange, never green. |
| 5. buttonClass gives the asked look when allowed and the greyed look when not | when sharing is not allowed the owner sees the greyed look, not a clickable button. |
| 6. only the small button has a different size | the small attention button is the only one allowed to differ in size. |

## 13. LINE BY LINE
- `FULL_SIZE`: the kinds that must match in size. - `SIZE_WORDS`: the Tailwind words that fix the size. - Each `test`: one sentence; loops check every kind against every word.

## 14. IF YOU ONLY READ THIS PART
Run `node --test tests/buttonStyles.test.mjs`. Red = a button changed size or lost its colour; fix `buttonStyles.js`.
