**FILE: apps/web/src/components/market/SearchBar.js**

## RELATED FILES

- [apps/web/docs/src/components/market/SearchBar.md](SearchBar.md) (its guide)
- [apps/web/src/components/market/MarketHeader.js](../../../../src/components/market/MarketHeader.js) (uses it in the sticky bar)
- [apps/web/src/app/(market)/page.js](../../../../src/app/%28market%29/page.js) (uses it under the hero)
- [apps/web/src/app/(market)/explore/page.js](../../../../src/app/%28market%29/explore/page.js) (uses it with the current words filled in)

## WHY THIS FILE EXISTS

One search box (All categories + words + orange button) used in three places. Written once so the three never differ.

## WHY IMPORTANT

Search is the first thing a shopper does. If one copy sent the wrong word names, search would silently do nothing on that page.

## DANGER

Without it, three copies drift. Also this is a plain HTML form (GET): if it were turned into JavaScript-only, search would break for shoppers on slow phones before the page finishes loading.

## WHAT IT SOLVES

Real life: a shopper picks "Shoes", types "sandals", presses the orange button and lands on /explore?category=shoes&q=sandals.

## SYSTEM DESIGN

Layer: component (thin shell, works without JavaScript). Shopper types -> browser GET /explore?category=..&q=.. -> explore/page.js reads the words. Must never: call the API itself. Scaling: pure rendering of one page of data, so 1 shop or 10,000 shops costs the same here.

## SYSTEM DESIGN PRINCIPLE

Progressive enhancement: a normal form that works first, no script needed. DRY: one box, many places.

## RULES

method GET (shareable address). Field names are exactly the API words: q and category. Empty fields are fine; the page ignores them.

## HOW TO USE

<SearchBar categories={categories} defaultQ="dress" defaultCategory="shoes" size="sm" />

## REUSE IN FUTURE PROJECTS

Farm marketplace: same box with a Region select instead of categories. School directory: swap the select for a County list. Copy the file, rename the two field names to what your list page reads.

## WHEN SOMETHING GOES WRONG

Symptom: pressing search reloads the same page without results. Cause: the field names no longer match readMarketplaceParams (q, category). Fix: rename them back.

## LINE BY LINE (each piece of code, then its explanation)

```js
export default function SearchBar({ categories = [], defaultQ = '', defaultCategory = '', size = 'md', action = '/explore', placeholder = 'Search for a product or shop' }) {
  // Padding changes with size; everything else stays the same.
  const pad = size === 'sm' ? 'px-2.5 py-1.5 text-xs' : 'px-3 py-2.5 text-sm';
```
SearchBar({ categories, defaultQ, defaultCategory, size }) What: the search form. categories: [{slug,name}] from the API. size 'sm' makes it compact (header). (shops filters) two new optional props: action (where the form goes, default /explore) and placeholder.

```js
  return (
    // GET form: the words go into the address, so the result page can be shared and bookmarked.
    <form action={action} method="get" role="search" className="flex overflow-hidden rounded-[10px] border-[1.5px] border-brand-navy bg-white">
      {/* All categories: the left, light-orange part. The label is for screen readers. */}
      <label className="sr-only" htmlFor={`cat-${size}`}>Category</label>
      <select
        id={`cat-${size}`}
        name="category"
        defaultValue={defaultCategory}
        className={`max-w-[42%] shrink-0 border-r border-slate-300 bg-orange-100 ${pad} text-brand-navy outline-none`}
      >
        <option value="">All categories</option>
        {categories.map((c) => (
          <option key={c.slug} value={c.slug}>{c.name}</option>
        ))}
      </select>
```
Plain code: it follows from the explanation above it.

```js
      {/* The words. maxLength 60 is the most the API accepts. */}
      <label className="sr-only" htmlFor={`q-${size}`}>Search for a product</label>
      <input
        id={`q-${size}`}
        name="q"
        type="search"
        defaultValue={defaultQ}
        maxLength={60}
        placeholder={placeholder}
        className={`min-w-0 flex-1 ${pad} text-brand-navy outline-none placeholder:text-slate-500`}
      />
```
Plain code: it follows from the explanation above it.

```js
      {/* The orange button with the magnifier. */}
      <button type="submit" aria-label="Search" className={`flex shrink-0 items-center bg-brand-orange px-4 text-white hover:bg-brand-orange-dark`}>
        <i className="ti ti-search text-lg" aria-hidden="true" />
      </button>
    </form>
  );
}
```
Plain code: it follows from the explanation above it.

## WHEN SOMETHING GOES WRONG, RECAP

Symptom: pressing search reloads the same page without results. Cause: the field names no longer match readMarketplaceParams (q, category). Fix: rename them back.

## IF YOU ONLY READ THIS PART

One search box (All categories + words + orange button) used in three places. Written once so the three never differ.

<SearchBar categories={categories} defaultQ="dress" defaultCategory="shoes" size="sm" />
