# ProductFilters.js

**FILE: apps/web/src/components/market/ProductFilters.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [src/components/market/ProductFilters.js](../../../../src/components/market/ProductFilters.js) : the code itself.
- [apps/web/docs/src/components/market/ProductFilters.md](ProductFilters.md) : .. the guide for this file
- [apps/web/src/app/(market)/explore/page.js](../../../../src/app/%28market%29/explore/page.js) : .. uses it under the search box
- [apps/web/src/app/(market)/page.js](../../../../src/app/%28market%29/page.js) : .. the home page uses it too
- [apps/web/src/components/market/ChipPicker.js](../../../../src/components/market/ChipPicker.js) : .. the category and town pickers with More and search
- [apps/web/src/lib/marketplaceView.js](../../../../src/lib/marketplaceView.js) : .. marketplaceHref, SORT_WORDS, SORT_LABELS
- [apps/web/src/app/(market)/shops/page.js](../../../../src/app/%28market%29/shops/page.js) : .. the shops page whose look this copies
- [apps/web/tests/marketplaceView.test.mjs](../../../../tests/marketplaceView.test.mjs) : .. checks the filter words
- [apps/web/tests/productFilters.test.mjs](../../../../tests/productFilters.test.mjs) : .. checks the wiring

## WHY THIS FILE EXISTS

One component that draws the filter rows (sort, Verified only, categories, towns) for products, the same as the Explore shops page.

## WHY IMPORTANT

You asked for the Explore products page and the home page to have exactly the filters of Explore shops. One shared component means one place to change, and the three pages cannot drift apart.

## DANGER

If a page builds its own pills, the look and the words drift. Every pill must keep the other filters when you tap one, or a shopper loses her search.

## WHAT IT SOLVES

Real life: a shopper types dress, taps Verified only, then Nairobi, and still sees her search words and every other filter kept.

## SYSTEM DESIGN PRINCIPLE

DRY, composition, thin presentational component.

## SYSTEM DESIGN

Layer: component.
  Flow: Explore / Home page -> [ProductFilters] -> ChipPicker + marketplaceHref -> /explore?... address.
  It must never fetch private data or change anything.

## RULES

- Same pills and classes as the shops page (chipClass).\n- Every pill keeps the other filters (here()).\n- A town in the address with no shop still shows selected.\n- Plain links only: no state, no fetching.

## WHY IT IS USED

Used by explore/page.js, (market)/page.js.

## PRACTICAL EXAMPLE

<ProductFilters params={params} categories={categories} townRows={townRows} />

## DECISIONS

A shared component (DRY) instead of copying the pill code into two pages.

## WHERE USED

explore/page.js, (market)/page.js.

## TRADEOFFS

Gain: one change fixes both pages. Cost: the home page chips take the shopper to /explore, they do not filter the home list in place.

## HOW TO USE

Fetch categories and town rows on the page, read the address with readMarketplaceParams, and pass all three in.

## REUSE IN FUTURE PROJECTS

1. Salon app: the same rows for services (category, area, verified).
  2. Farm produce marketplace: rename town to county.
  Copy checklist: file + ChipPicker + chipPicker.js + marketplaceView.js. No extra packages. Rahisisha-specific: the wording and brand colours. General: the structure.

## WHEN SOMETHING GOES WRONG

Symptom: a pill loses the search words. Cause: here() not used. Symptom: Verified only does nothing. Cause: the API is older than this change (it must read verified=1).

## EXPLAINED PIECE BY PIECE

Chip is one link pill; ProductFilters builds the sort row, the categories picker and the towns picker from the same params.

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import Link from 'next/link';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
import ChipPicker from './ChipPicker';
import { chipClass } from '../../lib/chipPicker';
import { SORT_LABELS, SORT_WORDS, marketplaceHref } from '../../lib/marketplaceView';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
function Chip({ href, on, children }) {
  return (
    <Link href={href} className={chipClass(on)}>
      {children}
    </Link>
  );
}
```

One small pill that is a link. Same look as the pills on the Explore shops page (chipClass).

```js
export default function ProductFilters({ params, categories = [], townRows = [] }) {
  // here(change) = the Explore address with one filter changed and the others kept.
  const here = (change) => marketplaceHref('/explore', { ...params, ...change });
  const categoryItems = (categories || []).map((c) => ({ key: c.slug, label: c.name, href: here({ category: c.slug }), count: c.count }));
  const townItems = (townRows || []).map((t) => ({ key: t.town.toLowerCase(), label: t.town, href: here({ town: t.town.toLowerCase() }), count: t.shop_count }));
  // A town in the address that has no shop right now still shows as a selected pill, so the shopper can see (and clear) it.
  if (params.town && !townItems.some((t) => t.key === params.town)) {
    townItems.push({ key: params.town, label: params.town.charAt(0).toUpperCase() + params.town.slice(1), href: here({ town: params.town }), count: 0 });
  }

  return (
    <>
      {/* Sort and Verified only. */}
      <div className="mt-2.5 flex gap-2 overflow-x-auto pb-0.5">
        {SORT_WORDS.map((s) => <Chip key={s} href={here({ sort: s })} on={params.sort === s}>{SORT_LABELS[s]}</Chip>)}
        <Chip href={here({ verified: !params.verified })} on={params.verified}>
          <i className="ti ti-rosette-discount-check text-green-700" aria-hidden="true" />Verified only
        </Chip>
      </div>
      {/* Categories: the 8 biggest show; "More categories" opens the full list with a search box. */}
      <ChipPicker
        noun="categories"
        max={8}
        selectedKey={params.category}
        allChip={{ label: 'All', href: here({ category: '' }) }}
        showCount={false}
        items={categoryItems}
      />
      {/* Towns: the 6 busiest show. "More towns" opens the full list with a search box. */}
      <ChipPicker
        noun="towns"
        max={6}
        selectedKey={params.town}
        allChip={{ label: 'Anywhere', href: here({ town: '' }), icon: 'ti-map-pin' }}
        items={townItems}
      />
    </>
  );
}
```

ProductFilters({ params, categories, townRows }) Draws the filter rows: sort, Verified only, categories and towns, exactly like the Explore shops page.   params = { q, category, town, verified, sort } read from the address (readMarketplaceParams).   categories = [{ slug, name, count }] from the API. townRows = [{ town, shop_count }] from the API. Every pill is a plain link to /explore with the filters written into the address, so it works on the home page too (the home page just sends the shopper to Explore with the filter on).

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Symptom: a pill loses the search words. Cause: here() not used. Symptom: Verified only does nothing. Cause: the API is older than this change (it must read verified=1).

## If you only read this part

- **Why This File Exists:**   One component that draws the filter rows (sort, Verified only, categories, towns) for products, the same as the Explore shops page.
- **What It Solves:**   Real life: a shopper types dress, taps Verified only, then Nairobi, and still sees her search words and every other filter kept.
- **How To Use:**   Fetch categories and town rows on the page, read the address with readMarketplaceParams, and pass all three in.
