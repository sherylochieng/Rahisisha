'use client';

/**
 * FILE: apps/web/src/components/owner/ProductsSortSelect.js
 *
 * RELATED FILES:
 *   - apps/web/docs/src/components/owner/ProductsSortSelect.md  (this file's guide)
 *   - apps/web/src/app/(authed)/products/page.js                (places it at the far right of the category row)
 *   - apps/web/src/lib/productsView.js                          (SORT_CHOICES, sortValue, sortFromWord: the rules)
 *   - apps/web/src/lib/productsHref.js                          (builds the address with ?sort=oldest)
 *   - apps/web/src/components/owner/ProductsToolbar.js          (search and pills; the sort box used to sit here)
 *   - apps/api/src/services/productFilters.js                   (the API side: SORT_WORDS, SORT_SQL)
 *
 * WHY THIS FILE EXISTS: the owner needs to put the newest or the oldest products on top. The box lives with the
 *   category buttons, at the far right, in a soft orange so it is easy to find without shouting.
 * WHY IMPORTANT / DANGER: if it forgets the owner's other choices (pill, search word, category) the list would jump
 *   back to "All" every time the order changes. It keeps them by spreading `params` into productsHref.
 * WHAT IT SOLVES: Amina adds a dress and opens Products. It is on top (newest first). She picks Oldest first to see
 *   what she added first; her Low stock pill stays selected.
 * SYSTEM DESIGN: component layer (thin shell). page.js -> ProductsSortSelect -> router.replace(productsHref) ->
 *   page.js reads ?sort= -> API /v1/products?sort=. Takes in `params` (already read and cleaned by productsView).
 *   Gives out an address change only. Never calls the API itself. Same for 1 shop or 10,000 shops.
 * SYSTEM DESIGN PRINCIPLE: separation of concerns (rules in lib, drawing here), single source of truth (the address
 *   bar holds the choice), DRY (reuses SORT_CHOICES and productsHref).
 * RULES: newest is the default and is not written in the address; a new order starts from page one (cursor dropped);
 *   router.replace with scroll:false so the page does not jump.
 * HOW TO USE: <ProductsSortSelect params={params} />   where params comes from parseProductsParams().
 * REUSE IN FUTURE PROJECTS: a salon app can show Newest / Oldest bookings; a farm marketplace, newest produce first.
 *   Copy this file, SORT_CHOICES and sortFromWord, and change the address builder.
 * WHEN SOMETHING GOES WRONG: the choice does not stick = productsHref lost `sort`; the arrow looks wrong = the inline
 *   SVG in ARROW; the box shows Newest while the address says oldest = sortValue is not reading params.sort.
 */

import { useRouter } from 'next/navigation';

import { productsHref } from '../../lib/productsHref';
import { SORT_CHOICES, sortFromWord, sortValue } from '../../lib/productsView';

// The navy arrow, drawn as a tiny picture so it matches the navy text. A normal select arrow cannot be coloured.
// Real life: the little triangle on a drop-down sign, painted the same navy as the words.
const ARROW =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8' viewBox='0 0 12 8'%3E%3Cpath d='M1 1l5 5 5-5' fill='none' stroke='%230F172A' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E\")";

export default function ProductsSortSelect({ params }) {
  const router = useRouter();

  // The owner picked a new order. Keep every other choice, drop the cursor (back to page one), do not jump the page.
  function pick(event) {
    router.replace(productsHref({ ...params, cursor: null, sort: sortFromWord(event.target.value) }), { scroll: false });
  }

  return (
    <>
      <label className="sr-only" htmlFor="products-sort">Order of the list</label>
      <select
        id="products-sort"
        value={sortValue(params)}
        onChange={pick}
        // appearance-none hides the browser arrow; our own navy arrow is the background picture on the right.
        // bg-orange-100 + border-orange-300 = the soft orange; text-brand-navy = the navy words.
        className="shrink-0 appearance-none rounded-full border border-orange-300 bg-orange-100 bg-no-repeat py-2 pl-4 pr-9 text-sm font-semibold text-brand-navy"
        style={{ backgroundImage: ARROW, backgroundPosition: 'right 14px center' }}
      >
        {SORT_CHOICES.map((c) => (
          <option key={c.value} value={c.value}>{c.label}</option>
        ))}
      </select>
    </>
  );
}
