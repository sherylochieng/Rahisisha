/**
 * FILE: apps/web/src/components/shared/ColumnHeaderBar.js   (Week 30 Day 5, shared UI kit v1 + Batch C1c web)
 *
 * RELATED FILES:
 *  - apps/web/docs/src/components/shared/ColumnHeaderBar.md : the guide for this file.
 *  - apps/web/src/lib/theme.js : the recipes (THEME) this component is built from.
 *  - apps/web/docs/src/lib/theme.md : the guide for those recipes.
 *  - apps/web/src/lib/stockColumns.js : STOCK_COLUMNS (the titles) and STOCK_GRID (the widths).
 *  - apps/web/src/app/(authed)/stock/page.js : puts it above the list.
 *  - apps/web/src/components/owner/StockRow.js : its rows use the same grid, so titles sit over their cells.
 *
 * WHY THIS FILE EXISTS: you asked for a small box on top of the list that says what each column is. This is that bar,
 *      readable at a glance.
 *
 * WHY IMPORTANT: without it the numbers on a row mean nothing to a new owner.
 *
 * DANGER: the bar and the rows must share the same grid class and the same side padding, or titles sit over the wrong
 *      cells.
 *
 * WHAT IT SOLVES: "There are no titles on the first line." The grey bar with ITEM, CATEGORY, STOCK, STATUS, ADDED,
 *      ACTIONS is always there from small laptops up.
 *
 * SYSTEM DESIGN: layer = component (shared, presentational). Flow: page -> [ColumnHeaderBar(columns, gridClass)] above
 *      the rows that use the same gridClass. In: columns [{ key, label, align }], gridClass. Out: one div. It is hidden
 *      below the sm breakpoint, where rows stack.
 *
 * SYSTEM DESIGN PRINCIPLE: DRY; one grid shared by the bar and the rows; presentational component.
 *
 * RULES: 11px bold capitals on a light grey rounded bar; the last column can be right-aligned; the bar is decorative for
 *      screen readers (aria-hidden) because each row already names its cells.
 *
 * DECISIONS: a bar and not sticky headings, so it works inside the page scroll with no extra layout.
 *
 * WHERE USED: the Stock page; Orders, Products and Payments lists can adopt it.
 *
 * TRADEOFFS: hidden on phones; titles would not fit a stacked row.
 *
 * HOW TO USE: <ColumnHeaderBar columns={STOCK_COLUMNS} gridClass={STOCK_GRID} />
 *
 * REUSE IN FUTURE PROJECTS: 1) A school fee tracker: use it for the fees list the same way, changing only the words you
 *      pass in. 2) A salon booking app: same on the Bookings page. Rahisisha-specific: the brand colours (set in
 *      tailwind.config.js and theme.js). General: all of the structure. Copy checklist: this file, theme.js,
 *      tailwind.config.js brand colours.
 *
 * WHEN SOMETHING GOES WRONG: titles not over their cells -> gridClass differs from the rows (use the same constant). Bar
 *      missing -> the screen is narrower than 640px (by design).
 *
 * EXPLAINED PIECE BY PIECE: one div with the grid, one span per title.
 */

import { THEME } from '../../lib/theme';

// ColumnHeaderBar: the small grey bar of column titles above a list.
// Real life: ITEM | CATEGORY | STOCK | STATUS | ADDED | ACTIONS above the product cards.
export default function ColumnHeaderBar({ columns, gridClass }) {
  return (
    // `hidden` below the sm breakpoint; gridClass (which starts with sm:grid) shows it from sm up.
    <div aria-hidden="true" className={`hidden ${gridClass} ${THEME.columnBar}`}>
      {columns.map((column) => (
        <span key={column.key} className={column.align === 'right' ? 'text-right' : undefined}>
          {column.label}
        </span>
      ))}
    </div>
  );
}
