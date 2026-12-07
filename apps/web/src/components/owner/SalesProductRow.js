/**
 * FILE: apps/web/src/components/owner/SalesProductRow.js   (Week 31 Day 1, Sales page: one row of the products table)
 *
 * RELATED FILES:
 *  - apps/web/docs/src/components/owner/SalesProductRow.md : the guide for this file.
 *  - apps/web/src/lib/salesProductsView.js : salesProductRows builds the row object; SALES_TABLE_GRID lines up the columns.
 *  - apps/web/src/app/(authed)/sales/page.js : draws one of these for every product.
 *  - apps/web/src/components/owner/TodayRow.js : the same "one tappable row" idea.
 *  - apps/web/tests/salesLayout.test.mjs : checks this file keeps its rules.
 *
 * WHY THIS FILE EXISTS: one product's line in "What sold": name, units, money in, profit and margin.
 * WHY IMPORTANT: it is where the owner reads her money. "No cost yet" must look different from a real profit.
 * DANGER: it draws only what salesProductRows gives it (no counting). Make the whole row ONE link: a link inside a link breaks phone taps.
 * WHAT IT SOLVES: tap "Floral dress" and you land on the Products list searched for that name.
 * SYSTEM DESIGN: presentational component (server-safe, no state, no fetch). Flow: page -> salesProductRows -> [SalesProductRow] -> HTML.
 *      In: row. Out: one link. Never: fetches, keeps state, or formats money itself.
 * SYSTEM DESIGN PRINCIPLE: thin shell over a pure lib; one grid class shared with the grey title bar so columns line up (DRY).
 * RULES: a phone shows the name with one grey line (sold, sales, profit); from sm up the five columns show. A loss is red; "No cost yet" is grey.
 * HOW TO USE: rows.map((row) => <li key={row.key}><SalesProductRow row={row} /></li>)
 * REUSE IN FUTURE PROJECTS: any report row: swap the cells. Salon app "Services sold": Service | Bookings | Revenue | Profit | Margin.
 * WHEN SOMETHING GOES WRONG: columns misaligned with the grey bar -> the row and the bar use different grid classes.
 */

import Link from 'next/link';
import { SALES_TABLE_GRID } from '../../lib/salesProductsView';

// profitClass(row): green-ish navy for a profit, red for a loss, grey for "No cost yet".
function profitClass(row) {
  if (!row.hasProfit) return 'text-gray-400';
  return row.isLoss ? 'font-semibold text-red-600' : 'font-semibold text-brand-navy';
}

// SalesProductRow({ row }): the whole row is one link to the Products list searched for this product.
export default function SalesProductRow({ row }) {
  return (
    <Link href={row.href} className={`block rounded-lg px-2 py-3 transition hover:bg-gray-50 ${SALES_TABLE_GRID}`}>
      {/* Column 1: the name, and on a phone one grey line with the numbers (sm:hidden). */}
      <span className="min-w-0">
        <span className="block truncate text-sm font-semibold text-brand-navy">{row.name}</span>
        <span className="mt-0.5 block text-xs text-gray-500 sm:hidden">
          {row.soldText} sold · {row.salesText} · <span className={profitClass(row)}>{row.profitText}</span>
          {row.hasProfit ? ` (${row.marginText})` : ''}
        </span>
      </span>
      {/* Columns 2 to 5: from sm up. Right-aligned so numbers line up under their titles. */}
      <span className="hidden text-right text-sm text-gray-700 sm:block">{row.soldText}</span>
      <span className="hidden text-right text-sm text-gray-700 sm:block">{row.salesText}</span>
      <span className={`hidden text-right text-sm sm:block ${profitClass(row)}`}>
        {row.profitText}
        {/* Some units had no cost: say how many are left out. */}
        {row.partialText && <span className="block text-[11px] font-normal text-gray-400">{row.partialText}</span>}
      </span>
      <span className="hidden text-right text-sm text-gray-700 sm:block">{row.marginText}</span>
    </Link>
  );
}
