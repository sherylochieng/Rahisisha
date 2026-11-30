**FILE: apps/web/src/app/(market)/shops/page.js**

## RELATED FILES

- [apps/web/docs/src/app/(market)/shops/page.md](page.md) (its guide)
- [apps/web/src/lib/marketplaceApi.js](../../../../../src/lib/marketplaceApi.js) (fetchMarketplaceShopSearch, fetchMarketplaceShopTowns)
- [apps/api/src/services/marketplaceShopFilters.js](../../../../../../api/src/services/marketplaceShopFilters.js) (the words the API accepts for shops)
- [apps/web/src/lib/marketplaceView.js](../../../../../src/lib/marketplaceView.js) (readShopParams, shopsHref, toShopApiQuery, shopCardView)
- [apps/web/src/components/market/ShopCard.js](../../../../../src/components/market/ShopCard.js) 

## WHY THIS FILE EXISTS

Explore shops: every shop that has something listed, with search, category, town, verified and sort filters and Show more.

## WHY IMPORTANT

Shoppers who trust a seller come back to the seller, not the product. This page is how they find one.

## DANGER

The API has no town filter for shops, so the page filters the (at most 24) shops itself. With thousands of shops this must become an API filter; until then the page shows the 24 newest.

## WHAT IT SOLVES

Real life: "Show me verified shoe shops in Nairobi, the ones with the most products."

## SYSTEM DESIGN

Layer: page (server). Address -> API shops (24) -> filter by town / verified -> ShopCards. Must never: call the API from the browser. Scaling: pure rendering of one page of data, so 1 shop or 10,000 shops costs the same here.

## SYSTEM DESIGN PRINCIPLE

URL as state; read-only public data; the address is the state; the API filters and pages (keyset bookmark).

## RULES

Only ?q, ?category, ?town, ?verified=1, ?sort and ?cursor are read. Ratings and Top seller are not shown until the reviews feature gives real data.

## HOW TO USE

Link to /shops or /shops?town=nairobi&verified=1.

## REUSE IN FUTURE PROJECTS

Any directory of providers (salons, farms): same page, other words.

## WHEN SOMETHING GOES WRONG

Symptom: a shop is missing. Cause: it has no listed product with a photo, or its marketplace switch is off in Shop profile.

## LINE BY LINE (each piece of code, then its explanation)

```js
import Link from 'next/link';
```
Plain code: it follows from the explanation above it.

```js
import SearchBar from '../../../components/market/SearchBar';
import ShopCard from '../../../components/market/ShopCard';
import EmptyState from '../../../components/shared/EmptyState';
import { fetchMarketplaceCategories, fetchMarketplaceShopSearch, fetchMarketplaceShopTowns } from '../../../lib/marketplaceApi';
import { SHOP_SORT_LABELS, SHOP_SORT_WORDS, readShopParams, shopCardView, shopsHref, toShopApiQuery } from '../../../lib/marketplaceView';
```
Plain code: it follows from the explanation above it.

```js
export const metadata = { title: 'Explore shops' };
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
A filter chip link.

```js
export default async function ShopsPage({ searchParams }) {
  const sp = await searchParams;
  const params = readShopParams(sp);
  const cursor = typeof sp?.cursor === 'string' ? sp.cursor : '';
```
Plain code: it follows from the explanation above it.

```js
  const [first, categories, townRows] = await Promise.all([
    fetchMarketplaceShopSearch(toShopApiQuery(params, { limit: 12, cursor })),
    fetchMarketplaceCategories(),
    fetchMarketplaceShopTowns(),
  ]);
```
Three reads at the same time: this page of shops, the categories and the towns for the chips.

```js
  const data = first === null && cursor ? await fetchMarketplaceShopSearch(toShopApiQuery(params, { limit: 12 })) : first;
```
A stale or wrong bookmark: start again from page one rather than showing an error.

```js
  const shops = (data?.shops || []).map(shopCardView);
  const towns = (townRows || []).slice(0, 10);
  const here = (change) => shopsHref({ ...params, ...change });
  const filtering = params.q || params.category || params.town || params.verified;
```
Plain code: it follows from the explanation above it.

```js
  return (
    <main className="mx-auto max-w-5xl px-4 py-3.5">
      {/* Search shops by name, town or any product they sell (the API matches all of these). The category box narrows it to shops that sell in that category. */}
      <SearchBar categories={categories || []} defaultQ={params.q} defaultCategory={params.category} action="/shops" placeholder="Search shops, products or towns" />
```
Plain code: it follows from the explanation above it.

```js
      <div className="mt-3 flex items-baseline justify-between">
        <h1 className="text-[15px] font-medium">{params.q ? `Shops for “${params.q}”` : 'Explore shops'}</h1>
        {filtering && <Link href="/shops" className="text-xs text-orange-600 hover:underline">Clear filters</Link>}
      </div>
```
Plain code: it follows from the explanation above it.

```js
      {/* Sort and Verified only. */}
      <div className="mt-2.5 flex gap-2 overflow-x-auto pb-0.5">
        {SHOP_SORT_WORDS.map((s) => <Chip key={s} href={here({ sort: s })} on={params.sort === s}>{SHOP_SORT_LABELS[s]}</Chip>)}
        <Chip href={here({ verified: !params.verified })} on={params.verified}>
          <i className="ti ti-rosette-discount-check text-green-700" aria-hidden="true" />Verified only
        </Chip>
      </div>
      {/* Business categories: what the shop sells (only categories that have listed products). */}
      {categories && categories.length > 0 && (
        <div className="mt-2 flex gap-2 overflow-x-auto pb-0.5">
          <Chip href={here({ category: '' })} on={!params.category}>All</Chip>
          {categories.map((c) => <Chip key={c.slug} href={here({ category: c.slug })} on={params.category === c.slug}>{c.name}</Chip>)}
        </div>
      )}
      {/* Towns, taken from every listed shop. */}
      {towns.length > 0 && (
        <div className="mt-2 flex gap-2 overflow-x-auto pb-0.5">
          <Chip href={here({ town: '' })} on={!params.town}><i className="ti ti-map-pin" aria-hidden="true" />Anywhere</Chip>
          {towns.map((t) => <Chip key={t.town} href={here({ town: t.town.toLowerCase() })} on={params.town === t.town.toLowerCase()}>{t.town} ({t.shop_count})</Chip>)}
        </div>
      )}
```
Plain code: it follows from the explanation above it.

```js
      <section className="mt-3.5">
        {data === null ? (
          <EmptyState title="We could not load shops" message="Check your connection and try again in a moment." />
        ) : shops.length === 0 ? (
          <EmptyState title="No shops match" message="Clear the filters or try another word." />
        ) : (
          <div className="grid gap-2.5 sm:grid-cols-2 md:grid-cols-3">
            {shops.map((s) => <ShopCard key={s.slug} shop={s} />)}
          </div>
        )}
      </section>
```
Plain code: it follows from the explanation above it.

```js
      {/* Show more: the next page, with every filter kept. */}
      <div className="mt-4 flex items-center justify-center gap-3">
        {cursor && <Link href={shopsHref(params)} className="text-sm text-slate-600 underline">Back to the first page</Link>}
        {data?.nextCursor && (
          <Link href={shopsHref(params, data.nextCursor)} className="inline-block rounded-lg border border-brand-navy bg-white px-[18px] py-2 text-sm text-brand-navy">Show more</Link>
        )}
      </div>
    </main>
  );
}
```
Plain code: it follows from the explanation above it.

## WHEN SOMETHING GOES WRONG, RECAP

Symptom: a shop is missing. Cause: it has no listed product with a photo, or its marketplace switch is off in Shop profile.

## IF YOU ONLY READ THIS PART

Explore shops: every shop that has something listed, with search, category, town, verified and sort filters and Show more.

Link to /shops or /shops?town=nairobi&verified=1.


## UPDATED (Week 30 Day 3, search words)

The box now says "Search shops, products or towns". Nothing else on this page changed: the page still passes `q` to the API, and the API now matches shop name, description, town, any product the shop sells, and category names. Real life: typing "dress" lists every shop selling dresses; typing "Nairobi" lists shops in Nairobi.

## UPDATED (Week 30 Day 3, filters that scale): categories and towns in a ChipPicker

What changed in `shops/page.js`:

- The long category row and town row (the first ten towns) are now two `<ChipPicker>` components. The 8 busiest categories and 6 busiest towns show in the row, with the picked one always included, and a "More categories" or "More towns" button opens a panel with a search box and the full list.
- The town chips are asked from the API with `toTownsApiQuery(params)`, so the numbers follow the search word, category and verified switch. Type "dress" and a town with no dress shop drops out.
- If you arrive by a link for a town that now has no matching shop, the page adds that town with 0 so the picked chip is still visible and can be cleared.
- The page's own `Chip` (sort and Verified) now takes its look from `chipClass` in `lib/chipPicker.js`, so every chip matches. The class text itself is unchanged.
- One header line was changed, not just added: the old DANGER text said the API had no town filter and the page filtered 24 shops itself. That has been untrue since the shops search got its own town filter, so it was rewritten and the reason is written in the file.

Related files added: [ChipPicker.js](../../../../../src/components/market/ChipPicker.js) (guide [ChipPicker.md](../../../components/market/ChipPicker.md)) and [chipPicker.js](../../../../../src/lib/chipPicker.js) (guide [chipPicker.md](../../../lib/chipPicker.md)).

When something goes wrong: if a town chip number looks wrong, check that the page calls `fetchMarketplaceShopTowns(toTownsApiQuery(params))`; if the picked town is missing from the row, check the key is lowercase on both sides.

## UPDATED (Week 30 Day 3, live search)

The `SearchBar` on this page now has `live baseParams={params}`: the list updates about half a second after you stop typing (2 letters or more), keeping town, verified, sort and category. Enter still works. See [SearchBar.md](../../../components/market/SearchBar.md), [useLiveSearch.md](../../../hooks/useLiveSearch.md) and [liveSearch.md](../../../lib/liveSearch.md).
