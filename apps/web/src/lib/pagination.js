/**
 * FILE: apps/web/src/lib/pagination.js   (Week 30 Day 5, Batch C1b: pages for long lists)
 *
 * RELATED FILES
 *   - apps/web/docs/src/lib/pagination.md                       (this file's guide)
 *   - apps/web/tests/pagination.test.mjs                         (its tests)
 *   - apps/web/src/components/shared/Pagination.js                (draws the page links from these rules)
 *   - apps/web/src/app/(authed)/stock/page.js                    (first user; the Products page will use it next)
 *   - API: GET /v1/stock answers page, pageSize, total and pages (apps/api/src/services/stockList.service.js)
 *
 * WHY THIS FILE EXISTS: a list of 300 products is cut into pages of 20. Which page numbers to show ("1 ... 4 5 6 ... 15") and the
 *   words "Showing 21 to 40 of 300" are small decisions that belong in one tested place, not in a component.
 * WHY IMPORTANT / DANGER: a wrong "Showing" sentence makes the owner think products are missing; a wrong window hides the way to a page.
 * WHAT IT SOLVES: Amina has 45 products. The bottom of the list says "Showing 21 to 40 of 45" with 1, 2, 3 and Prev and Next.
 * SYSTEM DESIGN: lib layer (pure, no React, no fetching). Stock page -> Pagination component -> these two functions.
 *   In: page numbers and totals from the API. Out: a list of page numbers and a sentence. Never: build addresses (the page does,
 *   with stockHref) or fetch anything. 1 shop or 10,000 shops: identical; it is arithmetic on three numbers.
 * SYSTEM DESIGN PRINCIPLE: functional core / imperative shell, single responsibility, DRY (Products will use the same file).
 * RULES: first and last page always shown; the current page and its neighbours always shown; gaps are one marker, never two in a row;
 *   an empty list says "No products", not "Showing 1 to 0 of 0".
 * HOW TO USE
 *   const items = pageWindow(3, 15);          // [1, 2, 3, 4, 'gap', 15]
 *   const words = showingText(3, 20, 300);    // 'Showing 41 to 60 of 300'
 * REUSE IN FUTURE PROJECTS: (a) a school fee tracker's "Payments" list, (b) a farm marketplace's "Orders" list. Copy the file and its
 *   test; change the word "products" in showingText. First test to run: node --test tests/pagination.test.mjs.
 * WHEN SOMETHING GOES WRONG: two gaps in a row or a missing last page = pageWindow changed; "Showing 1 to 0" = the empty-list rule
 *   was lost. Run the test file; the failing test names the rule.
 */

// pageWindow(page, pages, span): the page numbers to draw, with 'gap' where numbers are skipped.
//   span = how many neighbours to show on each side of the current page (default 1).
// Real life: on page 8 of 15 the strip reads 1 ... 7 8 9 ... 15.
export function pageWindow(page, pages, span = 1) {
  const last = Math.max(1, Number.isInteger(pages) ? pages : 1);
  const current = Math.min(Math.max(1, Number.isInteger(page) ? page : 1), last);

  // Which numbers must appear: the first, the last, and the current one with its neighbours.
  const wanted = new Set([1, last]);
  for (let n = current - span; n <= current + span; n += 1) {
    if (n >= 1 && n <= last) wanted.add(n);
  }

  // Walk them in order; wherever a number is skipped, put ONE gap (or the skipped number itself when only one is missing,
  // because "1 gap 3" looks silly when 2 could simply be shown).
  const sorted = [...wanted].sort((a, b) => a - b);
  const out = [];
  sorted.forEach((n, i) => {
    if (i > 0) {
      const missing = n - sorted[i - 1] - 1;
      if (missing === 1) out.push(n - 1);
      else if (missing > 1) out.push('gap');
    }
    out.push(n);
  });
  return out;
}

// showingText(page, pageSize, total): "Showing 21 to 40 of 45". Empty list: "No products".
// Real life: the small grey line at the bottom of the list.
// (Week 31 Day 1) Optional 4th word: the Today page says "No jobs"; everyone else still gets "No products".
export function showingText(page, pageSize, total, noun = 'products') {
  if (!Number.isFinite(total) || total <= 0) return `No ${noun}`;
  const size = Number.isFinite(pageSize) && pageSize > 0 ? pageSize : total;
  const from = (Math.max(1, page) - 1) * size + 1;
  const to = Math.min(total, Math.max(1, page) * size);
  return `Showing ${from} to ${to} of ${total}`;
}
