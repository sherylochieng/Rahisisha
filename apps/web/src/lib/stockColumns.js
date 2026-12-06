/**
 * FILE: apps/web/src/lib/stockColumns.js   (Week 30 Day 5, shared UI kit v1 + Batch C1c web)
 *
 * RELATED FILES:
 *  - apps/web/docs/src/lib/stockColumns.md : the guide for this file.
 *  - apps/web/tests/stockColumns.test.mjs : checks the titles and the grid agree.
 *  - apps/web/src/components/owner/StockRow.js : every row uses STOCK_GRID so its cells sit in the columns.
 *  - apps/web/src/components/shared/ColumnHeaderBar.js : draws STOCK_COLUMNS as the grey title bar, with the same STOCK_GRID.
 *  - apps/web/src/app/(authed)/stock/page.js : puts the bar above the list.
 *
 * WHY THIS FILE EXISTS: the title bar on top of the list and every row below it must use the SAME column widths, or the
 *      titles drift away from their numbers. This file holds the widths and the titles once.
 *
 * WHY IMPORTANT: it is what makes ITEM, CATEGORY, STOCK, STATUS, ADDED and ACTIONS line up over the right cells on every
 *      screen.
 *
 * DANGER: if the grid here has 6 columns but the titles list has 5 (or the other way round), every title sits over the
 *      wrong cell. A test checks the two counts.
 *
 * WHAT IT SOLVES: "I cannot see what each column means." The bar now shows the six titles and they always sit exactly
 *      over their columns.
 *
 * SYSTEM DESIGN: layer = lib (constants). Flow: page.js -> ColumnHeaderBar(columns=STOCK_COLUMNS, gridClass=STOCK_GRID)
 *      and StockRow(className=STOCK_GRID) -> Tailwind. In: nothing. Out: a class string and an array. Never imports
 *      React. One shop or 10,000: no cost. A change here moves the bar and all rows together.
 *
 * SYSTEM DESIGN PRINCIPLE: single source of truth; DRY; the grid is shared by the bar and the rows instead of copied.
 *
 * RULES: six columns: item (1.5 parts), category (1 part), stock (44px), status (84px), added (48px), actions (184px =
 *      two 88px buttons and a gap). The grid starts at the sm breakpoint (640px); below that, rows stack and the bar is
 *      hidden.
 *
 * DECISIONS: the grid starts at sm (not md) so the bar shows on small laptops and tablets; phones stack the row, where
 *      column titles would only confuse.
 *
 * WHERE USED: StockRow.js, ColumnHeaderBar (through the stock page).
 *
 * TRADEOFFS: fixed pixel widths for the small columns keep numbers aligned; the cost is that a very long status word
 *      would be cut, so keep status words short.
 *
 * HOW TO USE: import { STOCK_GRID, STOCK_COLUMNS } from "../lib/stockColumns"; <ColumnHeaderBar columns={STOCK_COLUMNS}
 *      gridClass={STOCK_GRID} />   and   <div className={`${STOCK_GRID} ...`}> in each row.
 *
 * REUSE IN FUTURE PROJECTS: 1) A school fee list (Pupil, Class, Balance, Status, Last paid, Actions): copy the file,
 *      change the titles and widths. 2) A salon bookings list: same. Rahisisha-specific: the six stock titles. General:
 *      the idea of one grid for bar and rows. Copy checklist: this file, its test, ColumnHeaderBar.
 *
 * WHEN SOMETHING GOES WRONG: titles over the wrong cells -> the number of columns in STOCK_GRID and STOCK_COLUMNS differ
 *      (the test fails). A cell too narrow -> raise its px width here, once.
 *
 * EXPLAINED PIECE BY PIECE: STOCK_GRID is the Tailwind grid; STOCK_COLUMNS lists the six titles with their alignment.
 */

// STOCK_GRID: the six columns, written as ONE complete class string so Tailwind can see it.
// minmax(0,1.5fr) = the item name may take 1.5 parts but can shrink; the px columns are fixed so the numbers line up.
// Example: on a 1000px-wide list the item gets about 330px, category about 220px, and the rest are fixed.
export const STOCK_GRID =
  'sm:grid sm:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_44px_84px_48px_184px] sm:items-center sm:gap-2';

// STOCK_COLUMNS: the title over each column. `align` is only for the last one (buttons sit on the right).
export const STOCK_COLUMNS = [
  { key: 'item', label: 'Item' },
  { key: 'category', label: 'Category' },
  { key: 'stock', label: 'Stock' },
  { key: 'status', label: 'Status' },
  { key: 'added', label: 'Added' },
  { key: 'actions', label: 'Actions', align: 'right' },
];
