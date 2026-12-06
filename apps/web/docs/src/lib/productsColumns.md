# **apps/web/src/lib/productsColumns.js**: the shared grid for the Products list

*(Week 30 Day 7, Products page on the shared UI kit)*

**RELATED FILES**
- [apps/web/src/lib/productsColumns.js](../../../src/lib/productsColumns.js): the code this guide explains.
- [apps/web/src/components/shared/ColumnHeaderBar.js](../../../src/components/shared/ColumnHeaderBar.js): draws the grey title bar from PRODUCTS_COLUMNS and PRODUCTS_GRID
- [apps/web/src/components/owner/ProductRow.js](../../../src/components/owner/ProductRow.js): uses PRODUCTS_GRID so every row lines up under the titles
- [apps/web/src/app/%28authed%29/products/page.js](../../../src/app/%28authed%29/products/page.js): passes both to the title bar
- [apps/web/src/lib/stockColumns.js](../../../src/lib/stockColumns.js): the Stock page twin of this file
- [apps/web/tests/productsColumns.test.mjs](../../../tests/productsColumns.test.mjs): tests that titles and tracks agree

## WHY THIS FILE EXISTS
The grey title bar (PRODUCT, PRICE, STOCK, SHOWN TO BUYERS, ACTIONS) and every product row must use the SAME column widths, or a title drifts away from its numbers. This file holds those widths once.

## WHY IMPORTANT
It is what makes each title sit exactly over its column on every screen from the sm breakpoint up.

## DANGER
If the grid has 5 tracks but the title list has 4 (or the reverse), every title sits over the wrong cell. Nothing crashes; the page just looks wrong. A test checks the counts match.

## WHAT IT SOLVES
"I cannot tell what each column is." Real life: the owner sees PRICE over KES 2,500 and STOCK over the In stock tag.

## SYSTEM DESIGN
Layer = lib (constants, no logic). Flow: page.js -> ColumnHeaderBar(PRODUCTS_COLUMNS, PRODUCTS_GRID) and ProductRow(PRODUCTS_GRID). It never touches the DOM. 1 shop or 10,000 shops: no difference, it is just text. It sits next to stockColumns.js; the shared bar component is the same for both pages.

## SYSTEM DESIGN PRINCIPLE
Single source of truth and DRY: the bar and the rows share one definition instead of two copies.

## RULES
Five columns: product (1.8 parts, can shrink), price (84px), stock (112px), shown (150px, two switches), actions (280px = three 88px buttons and two gaps). The grid starts at sm so phones stack each row instead. The whole class string is written out in full so Tailwind can find it.

## WHY IT IS USED
ProductRow and the page both need the same widths. Without this file the widths would be copied twice and drift apart.

## PRACTICAL EXAMPLE
To make the PRICE column wider, change 84px to 96px here. The bar and every row follow.

## DECISIONS
Why not Tailwind classes on each row: copies drift. Why px for the small columns: so numbers line up whatever the screen. Why sm and not md: small laptops and tablets still get the bar.

## WHERE USED
ProductRow.js, products/page.js, tests/productsColumns.test.mjs.

## TRADEOFFS
Gain: one place to change. Cost: the class string must be edited as a whole; Tailwind cannot build it from pieces.

## HOW TO USE
import { PRODUCTS_GRID, PRODUCTS_COLUMNS } from "../../lib/productsColumns"; then <ColumnHeaderBar columns={PRODUCTS_COLUMNS} gridClass={PRODUCTS_GRID} /> and className={`${PRODUCTS_GRID} flex flex-wrap ...`} on each row.

## REUSE IN FUTURE PROJECTS
1) A salon booking app: copy the file, rename to bookingsColumns.js, list CLIENT, SERVICE, TIME, STATUS, ACTIONS and set the tracks. 2) A school fee tracker: STUDENT, CLASS, BALANCE, PAID, ACTIONS. Copy checklist: this file, ColumnHeaderBar.js, a test like productsColumns.test.mjs; first test to run: node --test tests/productsColumns.test.mjs. Rahisisha specific: the column names. General: everything else.

## WHEN SOMETHING GOES WRONG
Symptom: titles sit over the wrong cells. Cause: the number of tracks and titles differ. Where: this file; run the test. Fix: make both lists the same length.

## EXPLAINED PIECE BY PIECE
PRODUCTS_GRID is the Tailwind grid for the five columns. PRODUCTS_COLUMNS is the list of titles, with the last one pushed to the right.

## LINE BY LINE

```js
export const PRODUCTS_GRID = 'sm:grid sm:grid-cols-[...]'
```
The five tracks. From the sm breakpoint up the row becomes a grid. minmax(0,1.8fr) lets the product name shrink instead of pushing the row wider; the four px values are fixed so prices and tags stay in a straight line.

```js
export const PRODUCTS_COLUMNS = [ ... ]
```
The titles, in the same order as the tracks. `key` is for React, `label` is what the owner reads, `align: 'right'` pushes ACTIONS to the right end.

## IF YOU ONLY READ THIS PART
One file holds the five column widths and titles; the bar and rows both read it.
