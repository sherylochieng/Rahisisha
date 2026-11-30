**FILE: apps/web/src/app/(market)/shops/page.js**

## RELATED FILES

- [apps/web/docs/src/app/(market)/shops/page.md](page.md) (its guide)
- [apps/web/src/lib/marketplaceApi.js](../../../../../src/lib/marketplaceApi.js) 
- [apps/web/src/lib/marketplaceView.js](../../../../../src/lib/marketplaceView.js) (shopCardView, marketplaceHref)
- [apps/web/src/components/market/ShopCard.js](../../../../../src/components/market/ShopCard.js) 

## WHY THIS FILE EXISTS

Explore shops: every shop that has something listed, with town and verified filters.

## WHY IMPORTANT

Shoppers who trust a seller come back to the seller, not the product. This page is how they find one.

## DANGER

The API has no town filter for shops, so the page filters the (at most 24) shops itself. With thousands of shops this must become an API filter; until then the page shows the 24 newest.

## WHAT IT SOLVES

Real life: "Show me verified shops in Nairobi."

## SYSTEM DESIGN

Layer: page (server). Address -> API shops (24) -> filter by town / verified -> ShopCards. Must never: call the API from the browser. Scaling: pure rendering of one page of data, so 1 shop or 10,000 shops costs the same here.

## SYSTEM DESIGN PRINCIPLE

URL as state; read-only public data; simple now, API filter later (documented tradeoff).

## RULES

Only ?town= and ?verified=1 are read. Ratings and Top seller are not shown until the reviews feature gives real data.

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
import ShopCard from '../../../components/market/ShopCard';
import EmptyState from '../../../components/shared/EmptyState';
import { fetchMarketplaceShops } from '../../../lib/marketplaceApi';
import { shopCardView } from '../../../lib/marketplaceView';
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
function shopsHref({ town = '', verified = false }) {
  const parts = new URLSearchParams();
  if (town) parts.set('town', town);
  if (verified) parts.set('verified', '1');
  const text = parts.toString();
  return text ? `/shops?${text}` : '/shops';
}
```
Build /shops?town=..&verified=1 from the two words.

```js
export default async function ShopsPage({ searchParams }) {
  const sp = await searchParams;
  const town = typeof sp?.town === 'string' ? sp.town.trim().toLowerCase().slice(0, 60) : '';
  const verified = sp?.verified === '1';
```
Plain code: it follows from the explanation above it.

```js
  const rows = await fetchMarketplaceShops(24);
  const all = rows || [];
  const towns = [...new Set(all.map((s) => s.town).filter(Boolean))].slice(0, 8);
```
Plain code: it follows from the explanation above it.

```js
  const shops = all
    .filter((s) => (!town || (s.town || '').toLowerCase() === town) && (!verified || s.verified))
    .map(shopCardView);
```
Plain code: it follows from the explanation above it.

```js
  return (
    <main className="mx-auto max-w-5xl px-4 py-3.5">
      <div className="flex items-baseline justify-between">
        <h1 className="text-[15px] font-medium">Explore shops</h1>
        <span className="text-xs text-slate-500">{shops.length} {shops.length === 1 ? 'shop' : 'shops'}</span>
      </div>
```
Plain code: it follows from the explanation above it.

```js
      <div className="mt-2.5 flex gap-2 overflow-x-auto pb-0.5">
        <Chip href={shopsHref({ verified })} on={!town}>All</Chip>
        {towns.map((t) => <Chip key={t} href={shopsHref({ town: t.toLowerCase(), verified })} on={town === t.toLowerCase()}>{t}</Chip>)}
      </div>
      <div className="mt-2 flex gap-2">
        <Chip href={shopsHref({ town, verified: !verified })} on={verified}>
          <i className="ti ti-rosette-discount-check text-green-700" aria-hidden="true" />Verified only
        </Chip>
      </div>
```
Plain code: it follows from the explanation above it.

```js
      <section className="mt-3.5">
        {rows === null ? (
          <EmptyState title="We could not load shops" message="Check your connection and try again in a moment." />
        ) : shops.length === 0 ? (
          <EmptyState title="No shops match" message="Clear the filters to see every shop." />
        ) : (
          <div className="grid gap-2.5 sm:grid-cols-2 md:grid-cols-3">
            {shops.map((s) => <ShopCard key={s.slug} shop={s} />)}
          </div>
        )}
      </section>
    </main>
  );
}
```
Plain code: it follows from the explanation above it.

## WHEN SOMETHING GOES WRONG, RECAP

Symptom: a shop is missing. Cause: it has no listed product with a photo, or its marketplace switch is off in Shop profile.

## IF YOU ONLY READ THIS PART

Explore shops: every shop that has something listed, with town and verified filters.

Link to /shops or /shops?town=nairobi&verified=1.
