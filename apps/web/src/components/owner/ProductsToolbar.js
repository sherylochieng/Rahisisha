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
//   apps/web/src/components/market/SearchBar.js  (the Explore shops search: the look of the search box below is copied from it)
//   apps/web/src/components/owner/ProductsOverviewCards.js  (the cards above; same numbers and addresses as the pills here)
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
// UPDATE (Week 30 Day 5, products page revamp, batch A): nothing was removed, three things were added or adjusted.
//   1. The search box now has the Explore shops look: navy outline, a peach "All categories" part on the left,
//      the words in the middle, an orange magnifier button on the right. It sits ABOVE the pills now. The category
//      dropdown does the same job as the category pills under it (both set ?category=), so the two always agree.
//   2. Pressing Enter or the magnifier searches at once (no waiting for the 350 ms pause). Typing still waits.
//   3. The pills now stay on ONE line and scroll sideways (was flex-wrap), so the pinned bar does not grow tall on a phone.
//   New prop: categories = [{ slug, name }] (the same list the category pills use). Without it the dropdown is not drawn.
//   Adjusted line: the old input classes (grey rounded box, sm:max-w-md) were replaced by the Explore look, on purpose.
//   Real life: you type "kitenge" and pause: the list follows. You press Enter: it follows at once.
//
// =============================================================================
// EXPLAINED PIECE BY PIECE
//   text / calm   = WHAT YOU TYPED, and THE VERSION AFTER YOU PAUSE.
//   useEffect      = WHEN THE PAUSED TEXT DIFFERS, GO TO THE NEW ADDRESS.
//   pills nav      = THE FILTER LINKS WITH NUMBERS.
//   search form    = (Week 30 Day 5) THE EXPLORE-STYLE SEARCH: CATEGORY DROPDOWN + WORDS + MAGNIFIER.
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
//   categories  (Week 30 Day 5) [{ slug, name }] for the dropdown in the search box; optional
export default function ProductsToolbar({ pills, params, categories = [] }) {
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

  // (Week 30 Day 5) Enter or the magnifier: search NOW with what is typed, without waiting for the pause.
  // Real life: you finish typing "kitenge" and press Enter; the list follows at once. Same equality check as above,
  // so pressing Enter on a word that is already searched does nothing.
  function searchNow(event) {
    event.preventDefault();
    const wanted = text.trim();
    if (wanted === (params.q || '')) return;
    router.replace(productsHref({ ...params, cursor: null, q: wanted === '' ? null : wanted }), { scroll: false });
  }

  // (Week 30 Day 5) The dropdown in the search box: the same filter as the category pills. '' means All.
  // A new category starts again from page one (cursor dropped), and keeps the pill and the search word.
  function pickCategory(event) {
    const value = event.target.value;
    router.replace(productsHref({ ...params, cursor: null, category: value === '' ? null : value }), { scroll: false });
  }

  return (
    <div className="flex flex-col gap-3">
      {/* (Week 30 Day 5) THE SEARCH, Explore shops look. role="search" tells screen readers this is the search area.
          overflow-hidden + rounded-[10px] + border-[1.5px] border-brand-navy draws ONE navy outline round all three parts. */}
      <form onSubmit={searchNow} role="search" className="flex overflow-hidden rounded-[10px] border-[1.5px] border-brand-navy bg-white">
        {/* All categories: the peach left part. Not drawn when the shop has no categories. key + defaultValue make the
            dropdown follow the address when a pill or the browser Back button changes the category. */}
        {categories.length > 0 && (
          <>
            <label className="sr-only" htmlFor="products-category">Category</label>
            <select
              id="products-category"
              defaultValue={params.category || ''}
              key={params.category || 'all'}
              onChange={pickCategory}
              className="max-w-[42%] shrink-0 border-r border-slate-300 bg-orange-100 px-3 py-2.5 text-sm text-brand-navy outline-none"
            >
              <option value="">All categories</option>
              {categories.map((c) => (
                <option key={c.slug} value={c.slug}>{c.name}</option>
              ))}
            </select>
          </>
        )}

        <label htmlFor="products-search" className="sr-only">Search products</label>
        <input
          id="products-search"
          type="search"
          value={text}
          maxLength={MAX_SEARCH_LENGTH}
          onChange={(e) => setText(e.target.value)}
          placeholder="Search by name or code"
          className="min-w-0 flex-1 px-3 py-2.5 text-sm text-brand-navy outline-none placeholder:text-slate-500"
        />

        {/* The orange magnifier button (same as the Explore shops page). */}
        <button type="submit" aria-label="Search" className="flex shrink-0 items-center bg-brand-orange px-4 text-white hover:bg-brand-orange-dark">
          <i className="ti ti-search text-lg" aria-hidden="true" />
        </button>
      </form>

      {/* Pills are real links, so they work without extra code and can be bookmarked. */}
      {/* (Week 30 Day 5) ONE line that scrolls sideways (was flex-wrap), so the pinned bar stays short on a phone.
          shrink-0 on each pill stops them being squashed. */}
      <nav aria-label="Filter products" className="flex gap-2 overflow-x-auto whitespace-nowrap">
        {pills.map((pill) => (
          <Link
            key={pill.key}
            // anchorHref adds #products-filters, so after the click the page lands where the pills and the
            // search are still visible (not at the very top, not down at the list).
            href={anchorHref(pill.href)}
            aria-current={pill.active ? 'page' : undefined}
            className={`shrink-0 rounded-full border px-4 py-2 text-sm font-medium ${
              pill.active
                ? 'border-brand-orange bg-brand-orange text-white'
                : 'border-gray-300 bg-white text-brand-navy hover:bg-gray-50'
            }`}
          >
            {pill.label} <span className="font-bold">{pill.count ?? ''}</span>
          </Link>
        ))}
      </nav>
    </div>
  );
}
