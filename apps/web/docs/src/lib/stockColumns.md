# **apps/web/src/lib/stockColumns.js**: the shared grid for the Stock list

*(Week 30 Day 5, shared UI kit v1 + Batch C1c web)*

**RELATED FILES**
- [apps/web/src/lib/stockColumns.js](../../../src/lib/stockColumns.js): the code this guide explains.

## WHY THIS FILE EXISTS
the title bar on top of the list and every row below it must use the SAME column widths, or the titles drift away from their numbers. This file holds the widths and the titles once.

## WHY IMPORTANT
it is what makes ITEM, CATEGORY, STOCK, STATUS, ADDED and ACTIONS line up over the right cells on every screen.

## DANGER
if the grid here has 6 columns but the titles list has 5 (or the other way round), every title sits over the wrong cell. A test checks the two counts.

## WHAT IT SOLVES
"I cannot see what each column means." The bar now shows the six titles and they always sit exactly over their columns.

## SYSTEM DESIGN
layer = lib (constants). Flow: page.js -> ColumnHeaderBar(columns=STOCK_COLUMNS, gridClass=STOCK_GRID) and StockRow(className=STOCK_GRID) -> Tailwind. In: nothing. Out: a class string and an array. Never imports React. One shop or 10,000: no cost. A change here moves the bar and all rows together.

## SYSTEM DESIGN PRINCIPLE
single source of truth; DRY; the grid is shared by the bar and the rows instead of copied.

## RULES
six columns: item (1.5 parts), category (1 part), stock (44px), status (84px), added (48px), actions (184px = two 88px buttons and a gap). The grid starts at the sm breakpoint (640px); below that, rows stack and the bar is hidden.

## DECISIONS
the grid starts at sm (not md) so the bar shows on small laptops and tablets; phones stack the row, where column titles would only confuse.

## WHERE USED
StockRow.js, ColumnHeaderBar (through the stock page).

## TRADEOFFS
fixed pixel widths for the small columns keep numbers aligned; the cost is that a very long status word would be cut, so keep status words short.

## HOW TO USE
import { STOCK_GRID, STOCK_COLUMNS } from "../lib/stockColumns"; <ColumnHeaderBar columns={STOCK_COLUMNS} gridClass={STOCK_GRID} />   and   <div className={`${STOCK_GRID} ...`}> in each row.

## REUSE IN FUTURE PROJECTS
1) A school fee list (Pupil, Class, Balance, Status, Last paid, Actions): copy the file, change the titles and widths. 2) A salon bookings list: same. Rahisisha-specific: the six stock titles. General: the idea of one grid for bar and rows. Copy checklist: this file, its test, ColumnHeaderBar.

## WHEN SOMETHING GOES WRONG
titles over the wrong cells -> the number of columns in STOCK_GRID and STOCK_COLUMNS differ (the test fails). A cell too narrow -> raise its px width here, once.

## EXPLAINED PIECE BY PIECE
STOCK_GRID is the Tailwind grid; STOCK_COLUMNS lists the six titles with their alignment.

## LINE BY LINE
```js
export const STOCK_GRID = 'sm:grid sm:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_44px_84px_48px_184px] sm:items-center sm:gap-2';
```
One complete class string (Tailwind must see it whole). `sm:grid` turns the grid on from 640px wide. `grid-cols-[...]` lists six columns separated by underscores: the item takes 1.5 parts and the category 1 part (both `minmax(0, ...)` so long names can shrink and wrap), then fixed columns of 44px (stock number), 84px (status word), 48px (added date) and 184px (two 88px buttons and the gap between them). `items-center` lines each cell up vertically; `gap-2` is the 8px space between columns. Real life: the number 24 always sits right under the title STOCK.

```js
export const STOCK_COLUMNS = [ { key: 'item', label: 'Item' }, ..., { key: 'actions', label: 'Actions', align: 'right' } ];
```
The six titles in order. `key` is for React; `label` is what the bar prints (CSS capitalises it); only the last has `align: 'right'` because the buttons are on the right.

## IF YOU ONLY READ THIS PART
One grid string and one list of six titles. The bar and every row use the same grid, so titles always sit over their cells. A test fails if the counts differ.
