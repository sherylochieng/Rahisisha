/**
 * FILE: apps/web/src/components/owner/StockReportRow.js   (Week 31 Day 2, Stock report tab A: one table row)
 *
 * RELATED FILES:
 *  - apps/web/docs/src/components/owner/StockReportRow.md : the guide for this file.
 *  - apps/web/src/lib/stockReportView.js : stockReportRows (builds the row) and STOCK_REPORT_GRID (the column widths).
 *  - apps/web/src/components/owner/SalesProductRow.js : the sibling it is modelled on.
 *  - apps/web/src/app/(authed)/reports/stock/page.js : draws one per product.
 *  - apps/web/tests/stockReportLayout.test.mjs : checks the row stays one plain link.
 *
 * WHY THIS FILE EXISTS: one row of the Money in stock table: name, items, cost value, selling value. Tapping it opens the Stock list for that product.
 * WHY IMPORTANT: the grid must equal the header bar's grid or the numbers sit under the wrong titles.
 * DANGER: the whole row is ONE link; never put another link or button inside it (a link inside a link is invalid HTML).
 * WHAT IT SOLVES: Floral dress / 18 / KES 21,600 / KES 46,800 in neat columns; on a phone, one grey line with the same numbers.
 * SYSTEM DESIGN: layer = component (presentational, server-safe, no state). Flow: page -> stockReportRows -> [row] -> Link. Never fetches or decides rules.
 * SYSTEM DESIGN PRINCIPLE: thin shell over a pure lib; DRY (shared grid); responsive without JavaScript.
 * RULES: 1) "No cost yet" is grey, a real cost is navy. 2) partialText sits under the cost on wide screens.
 * HOW TO USE: <StockReportRow row={row} />  with row from stockReportRows.
 * REUSE IN FUTURE PROJECTS: any value table: swap the four columns and the link.
 * WHEN SOMETHING GOES WRONG: columns misaligned with the grey bar -> the grid classes differ (both must use STOCK_REPORT_GRID).
 */

import Link from 'next/link';
import { STOCK_REPORT_GRID } from '../../lib/stockReportView';

export default function StockReportRow({ row }) {
  // costClass: grey when there is no cost, navy when there is.
  const costClass = row.hasCost ? 'font-semibold text-brand-navy' : 'text-gray-400';
  return (
    <Link href={row.href} className={`block rounded-lg px-2 py-3 transition hover:bg-gray-50 ${STOCK_REPORT_GRID}`}>
      {/* Column 1: the name, and on a phone one grey line with the numbers (sm:hidden). */}
      <span className="min-w-0">
        <span className="block truncate text-sm font-semibold text-brand-navy">{row.name}</span>
        <span className="mt-0.5 block text-xs text-gray-500 sm:hidden">
          {row.unitsText} in stock · <span className={costClass}>{row.costText}</span> at cost · {row.retailText} when sold
        </span>
      </span>
      {/* Columns 2 to 4: from sm up, right-aligned so numbers line up under their titles. */}
      <span className="hidden text-right text-sm text-gray-700 sm:block">{row.unitsText}</span>
      <span className={`hidden text-right text-sm sm:block ${costClass}`}>
        {row.costText}
        {row.partialText && <span className="block text-[11px] font-normal text-gray-400">{row.partialText}</span>}
      </span>
      <span className="hidden text-right text-sm text-gray-700 sm:block">{row.retailText}</span>
    </Link>
  );
}
