**FILE: apps/web/src/app/(market)/explore/page.js**

## RELATED FILES

- [apps/web/docs/src/app/(market)/explore/page.md](page.md) (its guide)
- [apps/web/src/lib/marketplaceApi.js](../../../../../src/lib/marketplaceApi.js) 
- [apps/web/src/lib/marketplaceView.js](../../../../../src/lib/marketplaceView.js) (readMarketplaceParams, marketplaceHref, pageHref, toApiQuery, cardView)
- apps/web/src/components/market/SearchBar.js, ProductCard.js
- [apps/api/src/services/marketplaceFilters.js](../../../../../../api/src/services/marketplaceFilters.js) (the words the API accepts)

## WHY THIS FILE EXISTS

Explore products: search, category, town and sort, with Show more. The whole state lives in the address, so a result page can be shared, bookmarked and used with the Back button.

## WHY IMPORTANT

This is where shoppers find what they want. A broken filter here means shoppers leave.

## DANGER

Words from the address are never trusted: readMarketplaceParams cleans them, the API checks again. An old bookmark (cursor) that the API refuses falls back to the first page instead of an error.

## WHAT IT SOLVES

Real life: /explore?category=shoes&sort=price_asc shows the cheapest shoes first; Show more adds the next 24.

## SYSTEM DESIGN

Layer: page (server). Address -> readMarketplaceParams -> API -> cardView -> grid. Must never: keep state in the browser or call the API from the browser. Scaling: pure rendering of one page of data, so 1 shop or 10,000 shops costs the same here.

## SYSTEM DESIGN PRINCIPLE

URL as the single source of state. Keyset pagination (a bookmark, not page numbers), so a page never skips or repeats products when new ones arrive.

## RULES

24 products per page. Only q, category, town, sort, cursor are read. The Under-price and In- stock filters from the mockup are NOT here: the API has no price filter, and sold-out products are never listed anyway.

## HOW TO USE

Link to it: <Link href="/explore?category=shoes">. Nothing to call.

## REUSE IN FUTURE PROJECTS

Any filterable list: keep "the address is the state" and the bookmark pagination.

## WHEN SOMETHING GOES WRONG

Symptom: "We could not load products". Cause: the API returned null (down or rate limited). Try again in a minute; see the API log.

## LINE BY LINE (each piece of code, then its explanation)

```js
import Link from 'next/link';
```
Plain code: it follows from the explanation above it.

```js
import ProductCard from '../../../components/market/ProductCard';
import SearchBar from '../../../components/market/SearchBar';
import EmptyState from '../../../components/shared/EmptyState';
import { fetchMarketplaceCategories, fetchMarketplaceProducts, fetchMarketplaceShops } from '../../../lib/marketplaceApi';
import { SORT_LABELS, SORT_WORDS, cardView, marketplaceHref, pageHref, readMarketplaceParams, toApiQuery } from '../../../lib/marketplaceView';
```
Plain code: it follows from the explanation above it.

```js
export const metadata = { title: 'Explore products' };
```
Plain code: it follows from the explanation above it.

```js
function Chip({ href, on, children }) {
  return (
    <Link href={href} className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-3 py-1 text-xs ${on ? 'border-brand-orange bg-orange-100 text-orange-800' : 'border-slate-300 bg-white text-brand-navy hover:border-brand-orange'}`}>
      {children}
    </Link>
  );
}
```
A filter chip: a link that looks like a pill. `on` marks the chosen one.

```js
export default async function ProductsPage({ searchParams }) {
  const sp = await searchParams;
  const params = readMarketplaceParams(sp);
  const cursor = typeof sp?.cursor === 'string' ? sp.cursor : '';
```
Plain code: it follows from the explanation above it.

```js
  const [first, categories, shopRows] = await Promise.all([
    fetchMarketplaceProducts(toApiQuery(params, { limit: 24, cursor })),
    fetchMarketplaceCategories(),
    fetchMarketplaceShops(24),
  ]);
```
Plain code: it follows from the explanation above it.

```js
  const data = first === null && cursor ? await fetchMarketplaceProducts(toApiQuery(params, { limit: 24 })) : first;
```
An old or wrong bookmark: start again from page one rather than showing an error.

```js
  const cards = (data?.products || []).map(cardView);
  const towns = [...new Set((shopRows || []).map((s) => s.town).filter(Boolean))].slice(0, 8);
  const here = (change) => marketplaceHref('/explore', { ...params, ...change });
  const searching = params.q || params.category || params.town;
```
Plain code: it follows from the explanation above it.

```js
  return (
    <main className="mx-auto max-w-5xl px-4 py-3.5">
      <SearchBar categories={categories || []} defaultQ={params.q} defaultCategory={params.category} />
```
Plain code: it follows from the explanation above it.

```js
      <div className="mt-3 flex items-baseline justify-between">
        <h1 className="text-[15px] font-medium">{params.q ? `Results for “${params.q}”` : 'Explore products'}</h1>
        {searching && <Link href="/explore" className="text-xs text-orange-600 hover:underline">Clear filters</Link>}
      </div>
```
Plain code: it follows from the explanation above it.

```js
      {/* Sort chips. */}
      <div className="mt-2.5 flex gap-2 overflow-x-auto pb-0.5">
        {SORT_WORDS.map((s) => <Chip key={s} href={here({ sort: s })} on={params.sort === s}>{SORT_LABELS[s]}</Chip>)}
      </div>
      {/* Category chips (only categories that have products). */}
      {categories && categories.length > 0 && (
        <div className="mt-2 flex gap-2 overflow-x-auto pb-0.5">
          <Chip href={here({ category: '' })} on={!params.category}>All</Chip>
          {categories.map((c) => <Chip key={c.slug} href={here({ category: c.slug })} on={params.category === c.slug}>{c.name}</Chip>)}
        </div>
      )}
      {/* Town chips, taken from where the shops really are. */}
      {towns.length > 0 && (
        <div className="mt-2 flex gap-2 overflow-x-auto pb-0.5">
          <Chip href={here({ town: '' })} on={!params.town}><i className="ti ti-map-pin" aria-hidden="true" />Anywhere</Chip>
          {towns.map((t) => <Chip key={t} href={here({ town: t.toLowerCase() })} on={params.town === t.toLowerCase()}>{t}</Chip>)}
        </div>
      )}
```
Plain code: it follows from the explanation above it.

```js
      <section className="mt-3.5">
        {data === null ? (
          <EmptyState title="We could not load products" message="Check your connection and try again in a moment." />
        ) : cards.length === 0 ? (
          <EmptyState title="We could not find anything for your search" message="Clear the filters or try another word." />
        ) : (
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4">
            {cards.map((c) => <ProductCard key={c.id} card={c} />)}
          </div>
        )}
      </section>
```
Plain code: it follows from the explanation above it.

```js
      {/* Show more: the next page. First page link when you are deep in the list. */}
      <div className="mt-4 flex items-center justify-center gap-3">
        {cursor && <Link href={marketplaceHref('/explore', params)} className="text-sm text-slate-600 underline">Back to the first page</Link>}
        {data?.nextCursor && (
          <Link href={pageHref('/explore', params, data.nextCursor)} className="inline-block rounded-lg border border-brand-navy bg-white px-[18px] py-2 text-sm text-brand-navy">Show more</Link>
        )}
      </div>
    </main>
  );
}
```
Plain code: it follows from the explanation above it.

## WHEN SOMETHING GOES WRONG, RECAP

Symptom: "We could not load products". Cause: the API returned null (down or rate limited). Try again in a minute; see the API log.

## IF YOU ONLY READ THIS PART

Explore products: search, category, town and sort, with Show more. The whole state lives in the address, so a result page can be shared, bookmarked and used with the Back button.

Link to it: <Link href="/explore?category=shoes">. Nothing to call.

## UPDATED (Week 30 Day 3, live search)

The `SearchBar` on this page now has `live baseParams={params}`: products update about half a second after you stop typing (2 letters or more), keeping category, sort and the other filters. Enter still works. See [SearchBar.md](../../../components/market/SearchBar.md), [useLiveSearch.md](../../../hooks/useLiveSearch.md) and [liveSearch.md](../../../lib/liveSearch.md).

## UPDATE (Week 31 Day 5, products search by town and the same filters as Explore shops)

- The sort, category and town pills are now the shared [ProductFilters](../../../components/market/ProductFilters.md) rows: sort, **Verified only**, categories (8 shown, **More categories** with a search box) and towns (6 shown, **More towns**), exactly like Explore shops.
- Towns come from the same shops/towns call as the shops page and follow what was searched. The search box says **Search products, shops or towns** and the API now matches the shop town. **Clear filters** also clears Verified only.
- **When something goes wrong:** no town pills -> no listed shop has a town yet, or the API is older than this change.

Nothing was removed from this guide by this update.
