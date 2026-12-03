/**
 * FILE: apps/web/src/components/owner/SlowSellers.js
 *
 * RELATED FILES:
 *   - apps/web/docs/src/components/owner/SlowSellers.md        (this file's guide)
 *   - apps/web/src/lib/salesView.js                             (slowSellersView makes the rows this draws)
 *   - apps/web/src/app/(authed)/sales/page.js                   (the Sales page that shows it, id="selling-slowly")
 *   - apps/web/src/components/owner/BestSellers.js              (its twin: same look, opposite end of the ranking)
 *   - apps/api/src/services/salesStats.service.js               (readSlowSellers: who is on the list and in what order)
 *   - apps/web/tests/salesView.test.mjs                         (tests of the row rules)
 *
 * WHY THIS FILE EXISTS: Best sellers tell Amina what to restock. Selling slowly tells her what to look at: a product that
 *   sold 0 this month may need a lower price, a better photo or to be archived.
 * WHY IMPORTANT / DANGER: each row is a link to the Products list searched for that product's name. A wrong link would show another product (the
 *   link is built from the name the API sent, in slowSellersView, and that is tested).
 * WHAT IT SOLVES: "Which of my products is gathering dust?" in one glance, then one tap to fix it.
 * SYSTEM DESIGN: component layer, a thin shell. Flow:
 *   API (slowSellers) -> sales/page.js -> slowSellersView (rows) -> SlowSellers -> HTML links.
 *   In: rows [{ id, name, href, soldText, isZero }]. Out: a list. Never: sort, count or fetch (the API decides the order).
 * SYSTEM DESIGN PRINCIPLE: functional core / imperative shell, DRY (same row look as BestSellers).
 * RULES: nothing sold is shown in red, others in grey; an empty list shows a calm sentence; a long name is cut with "...".
 * HOW TO USE: <SlowSellers rows={slowSellersView(sales.slowSellers)} />
 * REUSE IN FUTURE PROJECTS: a salon app's "services nobody booked", a farm marketplace's "produce not selling". Change the
 *   words and the href in the view function; keep this file.
 * WHEN SOMETHING GOES WRONG: always empty = the API sent no slowSellers (older API) or the shop only has the starter
 *   samples; row opens the wrong product = check slowSellersView and the API id.
 */

import Link from 'next/link';

// SlowSellers({ rows, emptyText }): one clickable row per product.
// Real life: the shelf signs "Denim jacket, 0 sold". Tap one and you see that product in your Products list.
export default function SlowSellers({ rows = [], emptyText = 'No products to rank yet.' }) {
  // Nothing to show: a calm sentence instead of an empty box.
  if (rows.length === 0) {
    return <p className="py-4 text-center text-sm text-gray-500">{emptyText}</p>;
  }

  return (
    <ul className="divide-y divide-gray-100">
      {rows.map((row) => (
        <li key={row.id}>
          {/* The whole row is the link, so a thumb finds it easily; hover gives a faint grey background. */}
          <Link
            href={row.href}
            className="flex items-center gap-3 rounded-lg px-1.5 py-2 text-sm transition hover:bg-gray-50"
          >
            <span className="min-w-0 flex-1 truncate text-brand-navy">{row.name}</span>
            {/* 0 sold is red, the others grey, so the worst ones stand out first. */}
            <span className={`shrink-0 text-xs font-semibold ${row.isZero ? 'text-red-700' : 'text-gray-500'}`}>
              {row.soldText}
            </span>
            <span aria-hidden="true" className="shrink-0 text-gray-400">&rsaquo;</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
