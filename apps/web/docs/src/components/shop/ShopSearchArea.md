**FILE: apps/web/src/components/shop/ShopSearchArea.js**

## RELATED FILES

- [apps/web/src/components/shop/ShopSearchArea.js](../../../../src/components/shop/ShopSearchArea.js) the file itself
- [apps/web/docs/src/components/shop/ShopSearchArea.md](ShopSearchArea.md) its guide
- [apps/web/src/components/market/SearchBar.js](../../../../src/components/market/SearchBar.js) the marketplace search bar, reused with this shop's address
- [apps/web/src/components/market/ChipPicker.js](../../../../src/components/market/ChipPicker.js) the category chips, reused
- [apps/web/src/lib/shopTabs.js](../../../../src/lib/shopTabs.js) SORT_CHIPS, sortChipHref, categoryChipHref
- [apps/web/src/lib/chipPicker.js](../../../../src/lib/chipPicker.js) chipClass: the chip look
- [apps/web/src/app/shop/[slug]/page.js](../../../../src/app/shop/%5Bslug%5D/page.js) draws it at the top of the Shop tab

## WHY THIS FILE EXISTS

the marketplace-style search area for ONE shop: the bar with its category dropdown and orange button, the sort chips and the category chips.

## WHY IMPORTANT

a shopper in a shop of 200 products finds "blue dress" in one tap.

## DANGER

if the addresses it writes dropped the search or sort, tapping a chip would forget what the shopper typed.

## WHAT IT SOLVES

Real life: asking the shopkeeper "do you have a red top, and what is your cheapest?"

## SYSTEM DESIGN

component layer. Shop page -> THIS -> SearchBar (live search to /shop/<slug>) and links. It never fetches: the page re-reads the address and asks the API.

## SYSTEM DESIGN PRINCIPLE

DRY (marketplace parts reused, not copied), separation of concerns.

## RULES

searching and sorting start again from the first page (no bookmark).

## HOW TO USE (worked example)

```js
<ShopSearchArea slug={slug} categories={categories} q={q} sort={sort} category={category} />
```

## REUSE IN FUTURE PROJECTS

a salon app: search one salon's services by price. Copy the file (and its test), rename the words, run the test first.

## LINE BY LINE

```js
import Link from 'next/link';
```
Plain code: the lines above do the work described by the nearest comment; see the header sections of this guide for the reasons.

```js
import SearchBar from '../market/SearchBar';
import ChipPicker from '../market/ChipPicker';
import { chipClass } from '../../lib/chipPicker';
import { SORT_CHIPS, categoryChipHref, sortChipHref } from '../../lib/shopTabs';
```
Plain code: the lines above do the work described by the nearest comment; see the header sections of this guide for the reasons.

```js
export default function ShopSearchArea({ slug, categories = [], q = null, sort = 'newest', category = null }) {
  const items = categories.map((c) => ({
    key: c.slug,
    label: c.name,
    href: categoryChipHref(slug, c.slug, { q, sort }),
  }));
```
The categories as chips: each remembers the search and the sort.

```js
  return (
    <section aria-label="Search this shop" className="mb-4">
      {/* The marketplace search bar, pointed at THIS shop. live = results update as you type. */}
      <SearchBar
        categories={categories}
        defaultQ={q || ''}
        defaultCategory={category || ''}
        action={`/shop/${slug}`}
        placeholder="Search this shop"
        live
        baseParams={{ category, sort: sort === 'newest' ? null : sort }}
      />
```
Plain code: the lines above do the work described by the nearest comment; see the header sections of this guide for the reasons.

```js
      {/* The sort chips. */}
      <nav aria-label="Sort products" className="mt-3 flex gap-2 overflow-x-auto pb-0.5">
        {SORT_CHIPS.map((c) => (
          <Link
            key={c.key}
            href={sortChipHref(slug, c.key, { category, q })}
            aria-current={sort === c.key ? 'true' : undefined}
            className={chipClass(sort === c.key)}
          >
            {c.label}
          </Link>
        ))}
      </nav>
```
Plain code: the lines above do the work described by the nearest comment; see the header sections of this guide for the reasons.

```js
      {/* The category chips (only the categories this shop uses). */}
      <ChipPicker
        items={items}
        selectedKey={category || ''}
        max={6}
        noun="categories"
        showCount={false}
        allChip={{ label: 'All', href: categoryChipHref(slug, null, { q, sort }) }}
      />
    </section>
  );
}
```
Plain code: the lines above do the work described by the nearest comment; see the header sections of this guide for the reasons.

## WHEN SOMETHING GOES WRONG

chips do nothing -> the address words (q, sort, category) differ from what the page reads.

## IF YOU ONLY READ THIS PART

a shopper in a shop of 200 products finds "blue dress" in one tap.

Use it like this: `<ShopSearchArea slug={slug} categories={categories} q={q} sort={sort} category={category} />`

## ADDED (About and Contact page)

The file now has two named pieces, `ShopSearchBox` (the search bar) and `ShopChipRows` (sort and category chips), so the pinned bar can keep the search box on screen and tuck the chips away on phones. The default `ShopSearchArea` still draws both together, exactly as before.

## ADDED (centred tabs)

`ShopChipRows` is split into `ShopSortChips` (the three sort chips, which scroll with the page) and `ShopCategoryChips` (All and the categories, which the pinned bar keeps on screen). `ShopChipRows` still draws both together.
