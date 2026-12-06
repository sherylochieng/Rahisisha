# **apps/web/tests/productsColumns.test.mjs**: test for the Products grid

*(Week 30 Day 7, Products page on the shared UI kit)*

**RELATED FILES**
- [apps/web/tests/productsColumns.test.mjs](../../tests/productsColumns.test.mjs): the code this guide explains.
- [apps/web/src/lib/productsColumns.js](../../src/lib/productsColumns.js): the file under test
- [apps/web/src/components/shared/ColumnHeaderBar.js](../../src/components/shared/ColumnHeaderBar.js): draws what is tested

## WHY THIS FILE EXISTS
The grid and the title list must always agree. A mismatch looks wrong and nothing else would catch it.

## WHY IMPORTANT
Guards the title bar of the Products page.

## DANGER
If it failed and was ignored, titles would sit over the wrong columns.

## WHAT IT SOLVES
Real life: someone adds a column to the grid but forgets its title.

## SYSTEM DESIGN
Web test layer, plain node --test, no browser. Source constants in, assertions out.

## SYSTEM DESIGN PRINCIPLE
Test the single source of truth so every user of it is protected.

## RULES
Five titles; five tracks in the grid; ACTIONS aligns right; the grid starts at sm.

## WHY IT IS USED
Runs with every tests/*.test.mjs and in the pre-push hook.

## PRACTICAL EXAMPLE
node --test tests/productsColumns.test.mjs

## DECISIONS
Counting tracks with a simple parse of the class string, not rendering.

## WHERE USED
cd apps/web && node --test tests/productsColumns.test.mjs

## TRADEOFFS
Gain: fast. Cost: checks counts, not pixels.

## HOW TO USE
Run the command above. 3 tests should pass.

## REUSE IN FUTURE PROJECTS
1) A salon app: same test for the bookings grid. 2) A school fee tracker: same for the fees grid. Copy, change the import and the expected titles.

## WHEN SOMETHING GOES WRONG
If a test fails read the REAL LIFE line above it, then compare PRODUCTS_COLUMNS with the tracks in PRODUCTS_GRID.

## EXPLAINED PIECE BY PIECE
A helper counts tracks; three tests check titles, tracks and alignment.

## LINE BY LINE

```js
function tracks(grid) { ... }
```
Reads the part inside grid-cols-[...], swaps each minmax(...) for one letter so its comma and underscores do not confuse the count, splits on underscores and counts.

```js
test('Products list has the five titles in order')
```
Compares the labels with the expected five.

```js
test('Products grid has one track per title')
```
tracks(PRODUCTS_GRID) must equal the number of titles.

```js
test('Actions align right and the grid starts at sm')
```
The last title is right aligned and the class string starts with sm:grid.

## IF YOU ONLY READ THIS PART
Titles and grid tracks must match.

## How to use this when a test fails
Read the test name as a sentence. Titles test red: someone renamed or removed a title; fix the list. Tracks test red: the grid and the list have different lengths, so every title is out of line, fix first. Alignment test red: the buttons or the breakpoint changed; cosmetic.
