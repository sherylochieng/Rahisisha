/**
 * FILE: apps/web/src/lib/categoryPicker.js   (Week 30 Day 5, Batch C1b: the category dropdown with search)
 *
 * RELATED FILES
 *   - apps/web/docs/src/lib/categoryPicker.md                    (this file's guide)
 *   - apps/web/tests/categoryPicker.test.mjs                      (its tests)
 *   - apps/web/src/components/shared/CategoryPicker.js             (the dropdown that uses these rules)
 *   - apps/web/src/components/owner/StockToolbar.js               (places it next to the search box)
 *   - API: GET /v1/stock answers categories [{ slug, name, count }] (apps/api/src/services/stockList.service.js)
 *
 * WHY THIS FILE EXISTS: the owner can open the category box and TYPE to find a category ("men" finds Men's fashion). Which options
 *   match, and what the closed box says, are plain rules kept here and tested without a browser.
 * WHY IMPORTANT / DANGER: if the label lied ("All categories" while a category filter is on) she would think she sees everything.
 * WHAT IT SOLVES: Amina types "wom" and sees Women's fashion (8); the closed box then says "Women's fashion".
 * SYSTEM DESIGN: lib layer (pure). Stock page -> StockToolbar -> CategoryPicker -> categoryOptions / categoryLabel.
 *   In: the categories from the API and the typed text. Out: option lists and a label. Never: fetch, or change the address.
 * SYSTEM DESIGN PRINCIPLE: functional core / imperative shell, single source of truth, DRY (the Products page will reuse it).
 * RULES: All categories is always first when nothing is typed; typing filters by name, case-insensitive "contains" (a % or ? typed
 *   is plain text); a category with no products never appears (the API only sends those that have some).
 * HOW TO USE
 *   categoryOptions(categories, 'men')   // [{ slug: 'mens-fashion', name: "Men's fashion", count: 5 }]
 *   categoryLabel(categories, 'none')    // 'No category'
 * REUSE IN FUTURE PROJECTS: (a) a pharmacy's "Medicine type" filter, (b) a school's "Class" filter: same two functions, other names.
 * WHEN SOMETHING GOES WRONG: typing finds nothing = the API sent no categories; the label shows words-with-spaces = the address has a
 *   category the shop does not have (an old link).
 */

// ALL_CATEGORIES: the first choice, "no category filter". Its slug is '' (the address then has no category word).
export const ALL_CATEGORIES = Object.freeze({ slug: '', name: 'All categories', count: null });

// categoryOptions(categories, text): what the open dropdown lists.
//   With nothing typed: All categories, then every category. With text: only the categories whose name contains it.
// Real life: the list under the box narrowing as you type.
export function categoryOptions(categories = [], text = '') {
  const needle = String(text ?? '').trim().toLowerCase();
  if (needle === '') return [ALL_CATEGORIES, ...categories];
  return categories.filter((c) => c.name.toLowerCase().includes(needle));
}

// categoryLabel(categories, slug): the words on the closed box.
//   '' = All categories; a known slug = its name; 'none' = No category; an unknown slug = its words (an old link still reads sensibly).
// Real life: the box says "Women's fashion" after you picked it.
export function categoryLabel(categories = [], slug = '') {
  if (!slug) return ALL_CATEGORIES.name;
  const found = categories.find((c) => c.slug === slug);
  if (found) return found.name;
  if (slug === 'none') return 'No category';
  return slug.replace(/-/g, ' ');
}
