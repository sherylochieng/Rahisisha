**FILE: apps/web/src/lib/marketplaceApi.js**

## RELATED FILES

- [apps/web/docs/src/lib/marketplaceApi.md](marketplaceApi.md) (its guide)
- [apps/web/tests/marketplaceApi.test.mjs](../../../tests/marketplaceApi.test.mjs) (its tests)
- [apps/web/src/lib/marketplaceView.js](../../../src/lib/marketplaceView.js) (turns the rows this file fetches into card words)
- apps/web/src/app/(market)/page.js, products/page.js, shops/page.js  (the pages that call it)
- [apps/api/src/routes/marketplace.routes.js](../../../../api/src/routes/marketplace.routes.js) (the three public endpoints it reads)

## WHY THIS FILE EXISTS

The marketplace pages need the public list of products, categories and shops. This file is the ONE place that knows the API address, the cache time and what to do when the API is down.

## WHY IMPORTANT

Every marketplace page depends on it. If it threw on a network error, one slow API moment would turn the whole home page into an error screen.

## DANGER

Without it each page would build its own address and its own error handling. A page could also call the API from the browser, which would show the API address and skip our one-minute cache.

## WHAT IT SOLVES

Real life: the home page asks for 8 products, the categories and 3 shops at once. If the shops call fails, the shopper still sees the products (the failed list comes back as null, not as a crash).

## SYSTEM DESIGN

Layer: lib (server side only, used by server pages). Shopper -> page.js -> marketplaceApi -> API /v1/marketplace/* -> Postgres (read-only window). In: filters. Out: plain data or null. Must never: read cookies, send a login, or show the shopper an error stack. The API already caches for 60 seconds and rate-limits per ip; we cache the same 60 seconds here so 10,000 visitors cost one API call a minute per page variant.

## SYSTEM DESIGN PRINCIPLE

Graceful degradation (a failed part leaves a smaller page, not a broken page). Single source of truth for the API address. Least privilege: no login is sent, the data is public by design.

## RULES

Never throw to the page. Return null on any failure. Only GET. Only these three endpoints. No secrets: the API address is public already.

## HOW TO USE

const r = await fetchMarketplaceProducts({ q: "dress", sort: "price_asc", limit: 24 }); if (!r) show a friendly message; else r.products and r.nextCursor.

## REUSE IN FUTURE PROJECTS

Farm produce marketplace: change BASE and the three function names. Salon booking directory: same shape for listing salons. Copy this file and its test; set NEXT_PUBLIC_API_URL; run the test first.

## WHEN SOMETHING GOES WRONG

Symptom: a section is missing on the home page. Cause: its call returned null (API down, rate limit 429, or a wrong NEXT_PUBLIC_API_URL). Look: open <API>/v1/marketplace/products in a browser. Fix: restore the API, or the address in the web env.

## LINE BY LINE (each piece of code, then its explanation)

```js
const API_URL = process.env.NEXT_PUBLIC_API_URL;
```
Plain code: it follows from the explanation above it.

```js
const BASE = '/marketplace';
```
The family of public endpoints this file talks to. NEXT_PUBLIC_API_URL already ends in /v1 (e.g. http://localhost:3000/v1), so /v1 is NOT repeated here. (A first version added /v1 twice and every list came back empty: see WHEN SOMETHING GOES WRONG.)

```js
const REVALIDATE_SECONDS = 60;
```
How long Next.js may reuse an answer. Same as the API's own Cache-Control (60 s).

```js
export function marketplaceUrl(path, query = {}, apiUrl = API_URL) {
  const parts = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null || value === '') continue;
    parts.set(key, String(value));
  }
  const text = parts.toString();
  return `${apiUrl}${BASE}${path}${text ? `?${text}` : ''}`;
}
```
marketplaceUrl(path, query) What: write the full address, leaving out empty words. Pure, so it is testable. Example: with API http://localhost:3000/v1, ('/products', { q: 'dress', limit: 8 }) -> 'http://localhost:3000/v1/marketplace/products?q=dress&limit=8'

```js
async function get(path, query) {
  try {
    const res = await fetch(marketplaceUrl(path, query), { next: { revalidate: REVALIDATE_SECONDS } });
    if (!res.ok) return null;
    const json = await res.json();
    return json && json.data !== undefined ? json.data : null;
  } catch {
    return null;
  }
}
```
get(path, query) What: one safe GET. Returns the "data" part, or null on ANY failure. Why: a marketplace hiccup must shrink the page, never break it.

```js
export function fetchMarketplaceProducts(query = {}) {
  return get('/products', query);
}
```
fetchMarketplaceProducts(query) -> { products, nextCursor } or null

```js
export function fetchMarketplaceCategories() {
  return get('/categories');
}
```
fetchMarketplaceCategories() -> [{ slug, name, count }] or null

```js
export function fetchMarketplaceShops(limit = 12) {
  return get('/shops', { limit });
}
```
fetchMarketplaceShops(limit) -> [{ name, slug, town, verified, product_count, ... }] or null

```js
export function fetchMarketplaceShopSearch(query = {}) {
  return get('/shops/search', query);
}
```
fetchMarketplaceShopSearch(query) -> { shops, nextCursor } or null What: shops with search, category, town, verified, sort and paging (GET /marketplace/shops/search). Real life: the Explore shops page asking for "verified shoe shops in Nairobi".

```js
export function fetchMarketplaceShopTowns() {
  return get('/shops/towns');
}
```
fetchMarketplaceShopTowns() -> [{ town, shop_count }] or null What: every town that has a listed shop, for the town chips (built from ALL shops, not just one page).

## WHEN SOMETHING GOES WRONG, RECAP

Symptom: a section is missing on the home page. Cause: its call returned null (API down, rate limit 429, or a wrong NEXT_PUBLIC_API_URL). Look: open <API>/v1/marketplace/products in a browser. Fix: restore the API, or the address in the web env.

## IF YOU ONLY READ THIS PART

The marketplace pages need the public list of products, categories and shops. This file is the ONE place that knows the API address, the cache time and what to do when the API is down.

const r = await fetchMarketplaceProducts({ q: "dress", sort: "price_asc", limit: 24 }); if (!r) show a friendly message; else r.products and r.nextCursor.

## UPDATED (Week 30 Day 3, filters that scale): fetchMarketplaceShopTowns(query)

It now accepts an optional query, `{ q, category, verified }`, and passes it to `/marketplace/shops/towns`. The API then counts only matching shops per town, so a chip says how many shops you would actually see. With no query it behaves exactly as before. Real life: the shops page calls `fetchMarketplaceShopTowns(toTownsApiQuery(params))`. If the API cannot be reached it still returns `null` and the page simply draws no town chips.
