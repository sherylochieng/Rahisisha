/**
 * FILE: apps/web/src/components/owner/StockMovedRow.js   (Week 31 Day 2, Stock report tab B: one table row)
 *
 * RELATED FILES:
 *  - apps/web/docs/src/components/owner/StockMovedRow.md : the guide for this file.
 *  - apps/web/src/lib/stockMovedView.js : stockMovedRows (builds the row) and STOCK_MOVED_GRID (the column widths).
 *  - apps/web/src/components/owner/StockReportRow.js : the tab A sibling it is modelled on.
 *  - apps/web/src/app/(authed)/reports/stock/moved/page.js : draws one per product.
 *  - apps/web/tests/stockMovedLayout.test.mjs : checks the row stays one plain link.
 *
 * WHY THIS FILE EXISTS: one row of the "Products that moved" table: name, added, sold, lost, count. Tapping it opens the Stock list for that product.
 * WHY IMPORTANT: the grid must equal the header bar's grid or the numbers sit under the wrong titles.
 * DANGER: the whole row is ONE link; never put another link or button inside it (a link inside a link is invalid HTML).
 * WHAT IT SOLVES: Floral dress / 24 / 31 / 1 / 0 in neat columns; on a phone, one grey line with the same numbers.
 * SYSTEM DESIGN: layer = component (presentational, server-safe, no state). Flow: page -> stockMovedRows -> [row] -> Link. Never fetches or decides rules.
 * SYSTEM DESIGN PRINCIPLE: thin shell over a pure lib; DRY (shared grid); responsive without JavaScript.
 * RULES: 1) zeros are grey so real movement stands out. 2) Lost above 0 is red. 3) a Count below 0 is red, so a shelf with fewer items is noticed.
 * HOW TO USE: <StockMovedRow row={row} />  with row from stockMovedRows.
 * REUSE IN FUTURE PROJECTS: any in-and-out table: swap the four columns and the link.
 * WHEN SOMETHING GOES WRONG: columns misaligned with the grey bar -> the grid classes differ (both must use STOCK_MOVED_GRID).
 */

import Link from 'next/link';
import { STOCK_MOVED_GRID } from '../../lib/stockMovedView';

export default function StockMovedRow({ row }) {
  // cell: the colour of a number: grey for zero, otherwise the given colour.
  const cell = (isZero, on) => (isZero ? 'text-gray-400' : on);
  const added = cell(row.zero.added, 'font-semibold text-brand-navy');
  const sold = cell(row.zero.sold, 'font-semibold text-brand-navy');
  const lost = cell(row.zero.lost, row.lostWarn ? 'font-semibold text-red-600' : 'text-gray-700');
  const count = cell(row.zero.count, row.countDown ? 'font-semibold text-red-600' : 'font-semibold text-brand-navy');
  return (
    <Link href={row.href} className={`block rounded-lg px-2 py-3 transition hover:bg-gray-50 ${STOCK_MOVED_GRID}`}>
      {/* Column 1: the name, and on a phone one grey line with the numbers (sm:hidden). */}
      <span className="min-w-0">
        <span className="block truncate text-sm font-semibold text-brand-navy">{row.name}</span>
        <span className="mt-0.5 block text-xs text-gray-500 sm:hidden">
          Added <span className={added}>{row.addedText}</span> · Sold <span className={sold}>{row.soldText}</span> · Lost{' '}
          <span className={lost}>{row.lostText}</span> · Count <span className={count}>{row.countText}</span>
        </span>
      </span>
      {/* Columns 2 to 5: from sm up, right-aligned so numbers line up under their titles. */}
      <span className={`hidden text-right text-sm sm:block ${added}`}>{row.addedText}</span>
      <span className={`hidden text-right text-sm sm:block ${sold}`}>{row.soldText}</span>
      <span className={`hidden text-right text-sm sm:block ${lost}`}>{row.lostText}</span>
      <span className={`hidden text-right text-sm sm:block ${count}`}>{row.countText}</span>
    </Link>
  );
}
