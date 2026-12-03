/**
 * FILE: apps/web/src/components/owner/BestSellers.js
 *
 * RELATED FILES:
 *   - apps/web/docs/src/components/owner/BestSellers.md           (this file's guide)
 *   - apps/web/src/app/(authed)/dashboard/page.js                 (Overview: "Best sellers this week", count only)
 *   - apps/web/src/app/(authed)/sales/page.js                     (Sales: "Best sellers", count and money)
 *   - apps/web/src/lib/salesView.js                               (kes, the money words)
 *   - apps/api/src/services/salesStats.service.js                 (readSales makes the list: name, sold, salesCents)
 *
 * WHY THIS FILE EXISTS: both pages list the top products the same way: a peach number circle, the name, and how many sold.
 * WHY IMPORTANT / DANGER: the names come from the order (what the buyer bought at the time), so they are text from the
 *   database. React escapes text, so this is safe; never use dangerouslySetInnerHTML here.
 * WHAT IT SOLVES: Amina sees "1 Kitenge dress, 9 sold" without opening a report.
 * SYSTEM DESIGN: component layer, server-safe presentational component. In: items [{ name, sold, salesCents }], showMoney.
 *   Out: a list. Never fetches. Number circles match the Orders and Products pages (peach circle, orange number).
 * SYSTEM DESIGN PRINCIPLE: DRY, separation of concerns.
 * RULES: at most the items given (the API sends 5); an empty list shows a friendly sentence.
 * HOW TO USE: <BestSellers items={bestSellers} showMoney />
 * REUSE IN FUTURE PROJECTS: "top services" in a salon app, "top crops" in a farm marketplace. Copy the file.
 * WHEN SOMETHING GOES WRONG: "KES NaN" = salesCents is missing from an item; the list is empty for a shop with sales = the
 *   sales are unpaid (they do not count) or fall outside the chosen period.
 */

import Link from 'next/link';
// (Week 30 Day 5) bestSellerHref = where a tap goes: the Products list searched for that product's name
import { kes, bestSellerHref } from '../../lib/salesView';

export default function BestSellers({ items = [], showMoney = false, emptyText = 'Nothing sold in this period yet.' }) {
  if (items.length === 0) {
    return <p className="py-4 text-center text-sm text-gray-500">{emptyText}</p>;
  }

  return (
    <ol className="divide-y divide-gray-100">
      {items.map((item, index) => (
        <li key={item.name}>
          {/* (Week 30 Day 5) The whole row is now a link to that product in the Products list, with a faint grey hover.
              Before: <li className="flex items-center gap-3 py-2 text-sm"> with no link. */}
          <Link
            href={bestSellerHref(item.name)}
            className="flex items-center gap-3 rounded-lg px-1.5 py-2 text-sm transition hover:bg-gray-50"
          >
            {/* The peach number circle, as on the Orders and Products pages. */}
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-orange-100 text-xs font-bold text-orange-700">
              {index + 1}
            </span>
            <span className="min-w-0 flex-1 truncate text-brand-navy">{item.name}</span>
            <span className="shrink-0 font-semibold text-brand-navy">
              {item.sold} sold{showMoney ? ` · ${kes(item.salesCents)}` : ''}
            </span>
          </Link>
        </li>
      ))}
    </ol>
  );
}
