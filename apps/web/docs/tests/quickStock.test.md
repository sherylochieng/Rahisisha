# quickStock.test.mjs: the rules of the Update stock panel

**FILE:** `apps/web/tests/quickStock.test.mjs`   **Added in:** Week 30 Day 3, Products page, step 2a   **Tests:** 15
**RELATED FILES:** [quickStock.test.md](quickStock.test.md) (its guide) · [quickStock.js](../../src/lib/quickStock.js) (the file under test) · [package.json](../../package.json) (npm test runs node --test)

## 1. WHY THIS FILE EXISTS
Pins down which boxes the quick stock panel shows, what it validates, and that saving changes only stock numbers and nothing else on the product.

## 2. WHY IMPORTANT
Quick stock saves through the same table as the full form. A mistake could overwrite prices or rename choices.

## 3. DANGER
Without it, a change could send the wrong body to the API: wiped prices, lost choices, or stock saved as text.

## 4. WHAT IT SOLVES
15 checks, one sentence each: a product with choices shows one box per choice, labelled; a plain product shows one box, In total; a product never counted starts blank; option names with no rows say the choices must be added on Edit ...

## 5. SYSTEM DESIGN PRINCIPLE
Functional core: decisions in pure functions; the hook only holds state. Defence in depth with the server's own checks.

## 6. RULES
Plain `node --test`; imports end in .js; each test has a REAL LIFE comment; fixtures have a WHAT THIS IS comment.

## 7. PRACTICAL EXAMPLE
applyQuickStock(sizes, { rowKey: '12' }) returns a NEW sheet where only that row's stock is 12.

## 8. DECISIONS
Tests read like sentences so a failure explains itself. Pure data, no network.

## 9. WHERE USED
`npm test` in apps/web, and CI.

## 10. TRADEOFFS
+ Instant and exact. - Does not draw the screen (the page build does that).

## 11. HOW TO USE
cd apps/web ; node --test tests/quickStock.test.mjs   (or npm test for the whole suite)

## 12. HOW TO USE THIS WHEN A TEST FAILS
1. Read the test name as a sentence. 2. Find its row below. 3. See who is affected and fix the rule in `lib/quickStock.js` first. A failing sentence names the rule (box, blank, bounds, only stock changes); fix quickStock.js, not the test.

| Test | Real life: who is hurt if it fails |
|---|---|
| 1. a product with choices shows one box per choice, labelled | the panel must show one box per choice, named the way the owner named them. |
| 2. a plain product shows one box, In total | a product with no choices has one number for the whole product. |
| 3. a product never counted starts blank | "Count stock" on a product never counted starts with an empty box, not a fake 0. |
| 4. option names with no rows say the choices must be added on Edit | choices named but not listed: the panel cannot invent rows; it sends the owner to Edit. |
| 5. only stock numbers change; names, prices and ids are kept | correcting one number after a sale must not touch prices, names or ids. |
| 6. applying numbers returns a new object and leaves the original alone | the function must not secretly change the screen state it was given. |
| 7. counting a never-counted product makes one plain stock row | counting a product for the first time saves one plain row. |
| 8. a plain product keeps its row id when saved | a plain product keeps its row id, or saving would replace the row and lose its history. |
| 9. a blank or invalid number on a choice is refused, beside that box | a choice cannot be left blank, or buyers would see it as having stock "unknown". |
| 10. a plain product may be left blank (not counted) | a plain product may be cleared back to "not counted"; that is a real choice. |
| 11. dirty means at least one number differs from what was loaded | Save is only useful when something changed; it must not be lit for nothing. |
| 12. plus and minus stay between 0 and 100000, and blank counts as 0 | the + and - buttons: blank counts as 0, never negative, never above the limit. |
| 13. typing keeps only digits, at most six | the owner pastes "1,200 pcs" or types a minus; only digits may stay. |
| 14. the word beside a box appears only for low or sold out | the small "Low" / "Sold out" word beside a box helps her see what to restock while typing. |
| 15. an unknown key is ignored | a key that is not in the product must not add a phantom row or change another. |

## 13. LINE BY LINE (the tools)
- `import test` / `import assert`: the built-in Node test runner and strict equality. No extra tools to install.
- The imports from `../src/...js`: the file under test.
- Fixtures (`WHAT THIS IS` comments in the file): plain pretend data shaped like the real API answers.
- Each `test(...)`: one sentence, with the REAL LIFE comment right above it in the file (rows above).

## 14. IF YOU ONLY READ THIS PART
Run `node --test tests/quickStock.test.mjs`. A red test names a rule; the table says who suffers. Fix `lib/quickStock.js`, not the test.
