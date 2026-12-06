/**
 * FILE: apps/web/src/lib/productsColumns.js   (Week 30 Day 7, Products page on the shared UI kit)
 *
 * RELATED FILES
 *  - apps/web/docs/src/lib/productsColumns.md : this file explained in full (read it first).
 *  - apps/web/src/components/shared/ColumnHeaderBar.js : draws the grey title bar from PRODUCTS_COLUMNS and PRODUCTS_GRID
 *  - apps/web/src/components/owner/ProductRow.js : uses PRODUCTS_GRID so every row lines up under the titles
 *  - apps/web/src/app/(authed)/products/page.js : passes both to the title bar
 *  - apps/web/src/lib/stockColumns.js : the Stock page twin of this file
 *  - apps/web/tests/productsColumns.test.mjs : tests that titles and tracks agree
 *
 * WHY THIS FILE EXISTS: The grey title bar (PRODUCT, PRICE, STOCK, SHOWN TO BUYERS, ACTIONS) and every product row must use the SAME column widths, or a title drifts away from its numbers. This file holds those widths once.
 *
 * WHY IMPORTANT: It is what makes each title sit exactly over its column on every screen from the sm breakpoint up.
 *
 * DANGER: If the grid has 5 tracks but the title list has 4 (or the reverse), every title sits over the wrong cell. Nothing crashes; the page just looks wrong. A test checks the counts match.
 *
 * WHAT IT SOLVES: "I cannot tell what each column is." Real life: the owner sees PRICE over KES 2,500 and STOCK over the In stock tag.
 *
 * SYSTEM DESIGN: Layer = lib (constants, no logic). Flow: page.js -> ColumnHeaderBar(PRODUCTS_COLUMNS, PRODUCTS_GRID) and ProductRow(PRODUCTS_GRID). It never touches the DOM. 1 shop or 10,000 shops: no difference, it is just text. It sits next to stockColumns.js; the shared bar component is the same for both pages.
 *
 * SYSTEM DESIGN PRINCIPLE: Single source of truth and DRY: the bar and the rows share one definition instead of two copies.
 *
 * RULES: Five columns: product (1.8 parts, can shrink), price (84px), stock (112px), shown (150px, two switches), actions (280px = three 88px buttons and two gaps). The grid starts at sm so phones stack each row instead. The whole class string is written out in full so Tailwind can find it.
 *
 * WHY IT IS USED: ProductRow and the page both need the same widths. Without this file the widths would be copied twice and drift apart.
 *
 * PRACTICAL EXAMPLE: To make the PRICE column wider, change 84px to 96px here. The bar and every row follow.
 *
 * DECISIONS: Why not Tailwind classes on each row: copies drift. Why px for the small columns: so numbers line up whatever the screen. Why sm and not md: small laptops and tablets still get the bar.
 *
 * WHERE USED: ProductRow.js, products/page.js, tests/productsColumns.test.mjs.
 *
 * TRADEOFFS: Gain: one place to change. Cost: the class string must be edited as a whole; Tailwind cannot build it from pieces.
 *
 * HOW TO USE: import { PRODUCTS_GRID, PRODUCTS_COLUMNS } from "../../lib/productsColumns"; then <ColumnHeaderBar columns={PRODUCTS_COLUMNS} gridClass={PRODUCTS_GRID} /> and className={`${PRODUCTS_GRID} flex flex-wrap ...`} on each row.
 *
 * REUSE IN FUTURE PROJECTS: 1) A salon booking app: copy the file, rename to bookingsColumns.js, list CLIENT, SERVICE, TIME, STATUS, ACTIONS and set the tracks. 2) A school fee tracker: STUDENT, CLASS, BALANCE, PAID, ACTIONS. Copy checklist: this file, ColumnHeaderBar.js, a test like productsColumns.test.mjs; first test to run: node --test tests/productsColumns.test.mjs. Rahisisha specific: the column names. General: everything else.
 *
 * WHEN SOMETHING GOES WRONG: Symptom: titles sit over the wrong cells. Cause: the number of tracks and titles differ. Where: this file; run the test. Fix: make both lists the same length.
 *
 * EXPLAINED PIECE BY PIECE: PRODUCTS_GRID is the Tailwind grid for the five columns. PRODUCTS_COLUMNS is the list of titles, with the last one pushed to the right.
 */

// PRODUCTS_GRID: the five columns as ONE complete class string so Tailwind can see it.
// minmax(0,1.8fr) = the product name may take 1.8 parts but can shrink; the px columns stay fixed so numbers line up.
// Example: on a 1000px list the product gets about 330px, and the other four columns are fixed.
export const PRODUCTS_GRID =
  'sm:grid sm:grid-cols-[minmax(0,1.8fr)_84px_112px_150px_280px] sm:items-center sm:gap-2';

// PRODUCTS_COLUMNS: the title over each column. `align: right` is only for ACTIONS (the buttons sit on the right).
export const PRODUCTS_COLUMNS = [
  { key: 'product', label: 'Product' },
  { key: 'price', label: 'Price' },
  { key: 'stock', label: 'Stock' },
  { key: 'shown', label: 'Shown to buyers' },
  { key: 'actions', label: 'Actions', align: 'right' },
];
