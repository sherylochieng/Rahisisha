/**
 * FILE: apps/web/src/components/shared/Pagination.js   (Week 30 Day 5, Batch C1b)
 *
 * RELATED FILES:
 *  - apps/web/docs/src/components/shared/Pagination.md : guide.
 *  - apps/web/src/lib/pagination.js : pageWindow() and showingText() decide what to show.
 *  - apps/web/src/app/(authed)/stock/page.js : uses it under the list.
 *
 * WHY THIS FILE EXISTS: the list shows 20 at a time; this is the "Showing 21 to 40 of 45  Prev 1 2 3 Next" bar.
 * WHY IMPORTANT: without it only the first 20 products could ever be reached.
 * DANGER: wrong links would send you to the wrong page or lose your filter.
 * WHAT IT SOLVES: 45 products over 3 pages, one tap to page 2.
 * SYSTEM DESIGN: server-friendly presentational component; every page number is a real Link (works without JavaScript, the back button works).
 * SYSTEM DESIGN PRINCIPLE: URL as the single source of truth for state.
 * RULES: hide the numbers when there is one page; Prev disabled on page 1, Next on the last; the current page is orange.
 * DECISIONS: parent passes hrefFor(page) so this file knows nothing about filters (DRY, reusable on Products).
 * TRADEOFFS: a full page navigation per click (fast, server rendered).
 * HOW TO USE: <Pagination page={2} pages={3} pageSize={20} total={45} hrefFor={(p) => stockHref({ ...params, page: p })} />
 * REUSE IN FUTURE PROJECTS: any list page: pass your own hrefFor.
 * WHEN SOMETHING GOES WRONG: numbers lose the filter -> hrefFor forgot to carry the params.
 */

import Link from 'next/link';
import { pageWindow, showingText } from '../../lib/pagination';

// STEP: shared look for Prev and Next. Disabled ones are plain grey text, not links.
const STEP = 'rounded-lg border px-3 py-1.5 text-sm font-semibold';

// (Week 31 Day 1) noun: the word for an empty list ("No jobs" on Today); defaults to products.
export default function Pagination({ page, pages, pageSize, total, hrefFor, noun = 'products' }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-gray-600">
      <p>{showingText(page, pageSize, total, noun)}</p>

      {pages > 1 && (
        <nav aria-label="Pages" className="flex items-center gap-1">
          {page > 1 ? (
            <Link href={hrefFor(page - 1)} scroll={false} className={`${STEP} border-gray-300 bg-white text-brand-navy hover:bg-gray-50`}>Prev</Link>
          ) : (
            <span className={`${STEP} border-gray-100 text-gray-300`}>Prev</span>
          )}

          {pageWindow(page, pages).map((entry, i) =>
            entry === 'gap' ? (
              <span key={`gap-${i}`} className="px-1 text-gray-400">&hellip;</span>
            ) : (
              <Link
                key={entry}
                href={hrefFor(entry)}
                scroll={false}
                aria-current={entry === page ? 'page' : undefined}
                className={`${STEP} ${entry === page ? 'border-brand-orange bg-brand-orange text-white' : 'border-gray-300 bg-white text-brand-navy hover:bg-gray-50'}`}
              >
                {entry}
              </Link>
            ),
          )}

          {page < pages ? (
            <Link href={hrefFor(page + 1)} scroll={false} className={`${STEP} border-gray-300 bg-white text-brand-navy hover:bg-gray-50`}>Next</Link>
          ) : (
            <span className={`${STEP} border-gray-100 text-gray-300`}>Next</span>
          )}
        </nav>
      )}
    </div>
  );
}
