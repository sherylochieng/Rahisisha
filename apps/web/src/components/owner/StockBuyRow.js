/**
 * FILE: apps/web/src/components/owner/StockBuyRow.js   (Week 31 Day 2, Stock report tab C: one table row)
 *
 * RELATED FILES:
 *  - apps/web/docs/src/components/owner/StockBuyRow.md : the guide for this file.
 *  - apps/web/src/lib/stockBuyView.js : stockBuyRows (builds the row) and STOCK_BUY_GRID (the column widths).
 *  - apps/web/src/components/owner/StockMovedRow.js : the tab B sibling it is modelled on.
 *  - apps/web/src/app/(authed)/reports/stock/buy/page.js : draws one per option.
 *  - apps/web/tests/stockBuyLayout.test.mjs : checks the row stays one plain link.
 *
 * WHY THIS FILE EXISTS: one row of the shopping list: product, option, left, sold in 30 days, and how many to buy. Tapping it opens the Stock list.
 * WHY IMPORTANT: the grid must equal the header bar's grid or the numbers sit under the wrong titles.
 * DANGER: the whole row is ONE link; never put another link or button inside it (a link inside a link is invalid HTML).
 * WHAT IT SOLVES: Floral dress / M / 0 / 12 / 12 in neat columns; on a phone, one grey line with the same facts.
 * SYSTEM DESIGN: layer = component (presentational, server-safe, no state). Flow: page -> stockBuyRows -> [row] -> Link. Never fetches.
 * SYSTEM DESIGN PRINCIPLE: thin shell over a pure lib; DRY (shared grid); responsive without JavaScript.
 * RULES: 1) Left is red when sold out. 2) Buy is bold navy, because it is the number you act on.
 * HOW TO USE: <StockBuyRow row={row} />  with row from stockBuyRows.
 * REUSE IN FUTURE PROJECTS: any reorder table: swap the columns and the link.
 * WHEN SOMETHING GOES WRONG: columns misaligned with the grey bar -> the grid classes differ (both must use STOCK_BUY_GRID).
 */

import Link from 'next/link';
import { STOCK_BUY_GRID } from '../../lib/stockBuyView';

export default function StockBuyRow({ row }) {
  // leftClass: red when none are left, normal otherwise.
  const leftClass = row.soldOut ? 'font-semibold text-red-600' : 'text-gray-700';
  return (
    <Link href={row.href} className={`block rounded-lg px-2 py-3 transition hover:bg-gray-50 ${STOCK_BUY_GRID}`}>
      {/* Column 1: the name, and on a phone one grey line with the facts (sm:hidden). */}
      <span className="min-w-0">
        <span className="block truncate text-sm font-semibold text-brand-navy">{row.name}</span>
        <span className="mt-0.5 block text-xs text-gray-500 sm:hidden">
          {row.sizeText} · <span className={leftClass}>{row.leftText} left</span> · {row.soldText} sold · Buy{' '}
          <span className="font-semibold text-brand-navy">{row.buyText}</span>
        </span>
      </span>
      {/* Columns 2 to 5: from sm up, so numbers line up under their titles. */}
      <span className="hidden truncate text-sm text-gray-700 sm:block">{row.sizeText}</span>
      <span className={`hidden text-right text-sm sm:block ${leftClass}`}>{row.leftText}</span>
      <span className="hidden text-right text-sm text-gray-700 sm:block">{row.soldText}</span>
      <span className="hidden text-right text-sm font-semibold text-brand-navy sm:block">{row.buyText}</span>
    </Link>
  );
}
