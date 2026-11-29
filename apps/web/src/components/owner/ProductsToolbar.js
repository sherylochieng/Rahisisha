// =============================================================================
// FILE: apps/web/src/components/owner/ProductsToolbar.js   (Week 30 Day 3, Products page, step 2b)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/src/components/owner/ProductsToolbar.md  (its guide)
//   apps/web/src/hooks/useDebouncedValue.js  (waits for a pause)
//   apps/web/src/lib/productsHref.js  (builds the address)
//   apps/web/src/lib/productsView.js  (pillsFor, MAX_SEARCH_LENGTH)
//   apps/web/src/app/(authed)/products/page.js  (draws it)
//
// WHY THIS FILE EXISTS
//   Draws the filter pills with their numbers (All, Visible to buyers, Hidden, On the marketplace, Low stock, Sold out, Not counted) and the search box.
//
// WHY IMPORTANT
//   A shop with 200 products is unusable without filters. The pills and search are how an owner finds the three products that need attention.
//
// DANGER
//   1. Searching must not ask the server after every letter (debounce).
//   2. A new search must go back to page one (the old bookmark may not exist in the new result).
//   3. The effect must not loop: it does nothing when the typed word equals the address.
//
// WHAT IT SOLVES
//   Real life: you type "blue" and after a short pause the list shows only blue products; the address becomes /products?q=blue.
//
// SYSTEM DESIGN
//   Layer: client component. Flow: typing -> useDebouncedValue -> router.replace(productsHref) -> server page refetches. In: pills, params. Out: links and an input.
//   Must never: filter in the browser (the API filters). Scale: the server returns 20 rows per page whatever the shop size.
//
// SYSTEM DESIGN PRINCIPLE
//   State in the URL (shareable, back button works); debounce; single source of truth for addresses (productsHref).
//
// RULES
//   1. Pills are real links. 2. Search waits 350 ms. 3. Search is limited to MAX_SEARCH_LENGTH.
//
// WHY IT IS USED
//   Under the attention box on /products.
//
// PRACTICAL EXAMPLE
//   <ProductsToolbar pills={pillsFor(counts, params)} params={params} />
//
// DECISIONS
//   - router.replace (not push): each pause in typing would otherwise add a history step.
//   - Links for pills: no JavaScript needed to filter.
//   - scroll: false on the search, and a #products-filters anchor on pills and attention buttons: typing never moves the page, and filter clicks land where the filters are visible.
//
// WHERE USED
//   app/(authed)/products/page.js.
//
// TRADEOFFS
//   + Bookmarkable. - Each search is a server request (fast, 20 rows).
//
// HOW TO USE
//     <ProductsToolbar pills={pills} params={params} />
//
// REUSE IN FUTURE PROJECTS
//   (a) An orders page: pills New / Paid / Delivered with counts. (b) A school: pills by class. Copy the file; change hrefs and the debounce hook import.
//
// WHEN SOMETHING GOES WRONG
//   - Typing flickers or loops: the effect's equality check was removed.
//   - Pills show no numbers: counts is missing from the summary call.
//   - Search ignored: the word is longer than MAX_SEARCH_LENGTH or lib/productsView parse rejected it.
//
// =============================================================================
// EXPLAINED PIECE BY PIECE
//   text / calm   = WHAT YOU TYPED, and THE VERSION AFTER YOU PAUSE.
//   useEffect      = WHEN THE PAUSED TEXT DIFFERS, GO TO THE NEW ADDRESS.
//   pills nav      = THE FILTER LINKS WITH NUMBERS.
// =============================================================================


'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import { productsHref } from '../../lib/productsHref';
import { MAX_SEARCH_LENGTH, anchorHref } from '../../lib/productsView';

// ProductsToolbar: the filter pills (with counts) and the search box.
//   pills   from pillsFor(): [{ key, label, count, href, active }]
//   params  the current address choices from parseProductsParams()
export default function ProductsToolbar({ pills, params }) {
  const router = useRouter();

  // What the owner has typed so far (starts as the search already in the address).
  const [text, setText] = useState(params.q || '');
  // The calm copy: it changes only after the owner pauses typing, so we do not ask the
  // server after every letter. Real life: waiting until the customer finishes the sentence.
  const calm = useDebouncedValue(text, 350);

  useEffect(() => {
    const wanted = calm.trim();
    // Same as what the address already says: nothing to do (this also stops a loop).
    if (wanted === (params.q || '')) return;
    // A new search starts again from the first page, so cursor is dropped.
    // { scroll: false } keeps the page exactly where it is, so the owner keeps seeing the search box and
    // the results while typing. (Without it, every search jumped back to the top of the page.)
    router.replace(productsHref({ ...params, cursor: null, q: wanted === '' ? null : wanted }), { scroll: false });
  }, [calm, params, router]);

  return (
    <div className="flex flex-col gap-3">
      {/* Pills are real links, so they work without extra code and can be bookmarked. */}
      <nav aria-label="Filter products" className="flex flex-wrap gap-2">
        {pills.map((pill) => (
          <Link
            key={pill.key}
            // anchorHref adds #products-filters, so after the click the page lands where the pills and the
            // search are still visible (not at the very top, not down at the list).
            href={anchorHref(pill.href)}
            aria-current={pill.active ? 'page' : undefined}
            className={`rounded-full border px-4 py-2 text-sm font-medium ${
              pill.active
                ? 'border-brand-orange bg-brand-orange text-white'
                : 'border-gray-300 bg-white text-brand-navy hover:bg-gray-50'
            }`}
          >
            {pill.label} <span className="font-bold">{pill.count ?? ''}</span>
          </Link>
        ))}
      </nav>

      <div>
        <label htmlFor="products-search" className="sr-only">Search products</label>
        <input
          id="products-search"
          type="search"
          value={text}
          maxLength={MAX_SEARCH_LENGTH}
          onChange={(e) => setText(e.target.value)}
          placeholder="Search by name or code"
          className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-brand-navy placeholder:text-gray-400 focus:border-brand-orange focus:outline-none focus:ring-1 focus:ring-brand-orange sm:max-w-md"
        />
      </div>
    </div>
  );
}
