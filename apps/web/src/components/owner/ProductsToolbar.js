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
//
//
// UPDATE (6 Dec, Products page on the shared UI kit): the toolbar now uses the shared SearchBox, CategoryPicker, SortSelect and
//   FilterPills (the same four the Stock page uses). The Newest / Oldest box moved here from the page; the aisle pills under the
//   toolbar are replaced by the category picker (same choices, searchable). Search still waits 350ms after typing, and every choice
//   still goes into the address so links and the Back button keep working.

'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import { productsHref } from '../../lib/productsHref';
import { MAX_SEARCH_LENGTH, SORT_CHOICES, anchorHref, sortFromWord, sortValue } from '../../lib/productsView';
import { STOCK_PILL_KEYS } from '../../lib/productsOverview'; // (6 Dec) only the stock states stay as pills; the tiles carry the rest
import SearchBox from '../shared/SearchBox';
import CategoryPicker from '../shared/CategoryPicker';
import SortSelect from '../shared/SortSelect';
import FilterPills from '../shared/FilterPills';

// ProductsToolbar: the search box, the category picker, the order box and the filter pills (with counts).
//   pills   from pillsFor(): [{ key, label, count, href, active }]
//   params  the current address choices from parseProductsParams()
//   categories  [{ slug, name }] for the category picker; the picker is not drawn when the shop has none
export default function ProductsToolbar({ pills, params, categories = [] }) {
  const router = useRouter();
  const [text, setText] = useState(params.q || '');
  const calm = useDebouncedValue(text, 350);

  // go(change): put one change into the address, back to the first page, without jumping the scroll.
  function go(change) {
    router.replace(productsHref({ ...params, cursor: null, ...change }), { scroll: false });
  }

  // Search as the owner types (after a calm moment).
  useEffect(() => {
    const wanted = calm.trim();
    if (wanted === (params.q || '')) return;
    router.replace(productsHref({ ...params, cursor: null, q: wanted === '' ? null : wanted }), { scroll: false });
  }, [calm, params, router]);

  // Search right now (the orange button or Enter).
  function searchNow() {
    const wanted = text.trim();
    if (wanted === (params.q || '')) return;
    go({ q: wanted === '' ? null : wanted });
  }

  // The pills become the shared FilterPills items: label with its count, and a link that lands on the filters.
  // (6 Dec) Only All, Low stock, Sold out and Not counted are pills now; Visible, Hidden and Marketplace are the tiles above.
  const items = pills.filter((pill) => STOCK_PILL_KEYS.includes(pill.key)).map((pill) => ({
    key: pill.key,
    label: `${pill.label} ${pill.count ?? ''}`.trim(),
    href: anchorHref(pill.href),
  }));
  const current = (pills.find((pill) => pill.active && STOCK_PILL_KEYS.includes(pill.key)) || {}).key;

  return (
    <div className="flex flex-col gap-3">
      {/* Search on its own full line on a phone; Category and Order then share the next line (same as the Stock page). */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex w-full min-w-0 sm:w-auto sm:flex-1">
          <SearchBox
            value={text}
            onChange={(next) => setText(next.slice(0, MAX_SEARCH_LENGTH))}
            onSearch={searchNow}
            onClear={() => {
              setText('');
              go({ q: null });
            }}
            placeholder="Search by name or code"
            label="Search products"
          />
        </div>
        {categories.length > 0 && (
          <CategoryPicker
            categories={categories}
            value={params.category || ''}
            onPick={(slug) => go({ category: slug === '' ? null : slug })}
          />
        )}
        <SortSelect
          id="products-sort"
          label="Order of the list"
          value={sortValue(params)}
          choices={SORT_CHOICES}
          onChange={(word) => go({ sort: sortFromWord(word) })}
        />
      </div>

      {/* The filter pills are real links, so they work without extra code and can be bookmarked. */}
      <FilterPills label="Filter products" items={items} current={current} />
    </div>
  );
}
