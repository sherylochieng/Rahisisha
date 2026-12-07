/**
 * FILE: apps/web/src/components/owner/CustomerRow.js   (Week 31 Day 2, Customers page: one table row)
 *
 * RELATED FILES:
 *  - apps/web/docs/src/components/owner/CustomerRow.md : the guide for this file.
 *  - apps/web/src/lib/customersView.js : customersRows (builds the row) and CUSTOMERS_GRID (the column widths).
 *  - apps/web/src/components/shared/TagPill.js : the small New / Repeat / Gone quiet tags.
 *  - apps/web/src/components/owner/StockBuyRow.js : the sibling it is modelled on.
 *  - apps/web/src/app/(authed)/customers/page.js : draws one per customer.
 *  - apps/web/tests/customersLayout.test.mjs : checks the row stays one plain link.
 *
 * WHY THIS FILE EXISTS: one row of the customer table; tapping it opens that customer's page.
 * WHY IMPORTANT: the grid must equal the header bar's grid or the numbers sit under the wrong titles.
 * DANGER: the whole row is ONE link; never put another link or button inside it (a link inside a link is invalid HTML).
 * WHAT IT SOLVES: Wanjiru Kamau / 0712 345 678 / 3 / KES 4,500.00 / 5 Dec 2026 in columns; on a phone, a name with tags and one grey line.
 * SYSTEM DESIGN: layer = component (presentational, server-safe, no state). Flow: page -> customersRows -> [row] -> Link. Never fetches.
 * SYSTEM DESIGN PRINCIPLE: thin shell over a pure lib; DRY (shared grid and TagPill); responsive without JavaScript.
 * RULES: 1) Spent is bold navy (the number you act on). 2) tags sit beside the name.
 * HOW TO USE: <CustomerRow row={row} />  with row from customersRows.
 * REUSE IN FUTURE PROJECTS: any people table: swap the columns and the link.
 * WHEN SOMETHING GOES WRONG: columns misaligned with the grey bar -> the grid classes differ (both must use CUSTOMERS_GRID).
 */

import Link from 'next/link';
import { CUSTOMERS_GRID } from '../../lib/customersView';
import TagPill from '../shared/TagPill';

export default function CustomerRow({ row }) {
  return (
    <Link href={row.href} className={`block rounded-lg px-2 py-3 transition hover:bg-gray-50 ${CUSTOMERS_GRID}`}>
      {/* Column 1: the name with its tags, and on a phone one grey line with the facts (sm:hidden). */}
      <span className="min-w-0">
        <span className="flex min-w-0 flex-wrap items-center gap-1.5">
          <span className="truncate text-sm font-semibold text-brand-navy">{row.name}</span>
          {row.tags.map((tag) => <TagPill key={tag.text} tag={tag} />)}
        </span>
        <span className="mt-0.5 block text-xs text-gray-500 sm:hidden">
          {row.phoneText} · {row.ordersText} orders · <span className="font-semibold text-brand-navy">{row.spentText}</span> · {row.lastText}
        </span>
      </span>
      {/* Columns 2 to 5: from sm up, so numbers line up under their titles. */}
      <span className="hidden truncate text-sm text-gray-700 sm:block">{row.phoneText}</span>
      <span className="hidden text-right text-sm text-gray-700 sm:block">{row.ordersText}</span>
      <span className="hidden text-right text-sm font-semibold text-brand-navy sm:block">{row.spentText}</span>
      <span className="hidden text-right text-sm text-gray-700 sm:block">{row.lastText}</span>
    </Link>
  );
}
