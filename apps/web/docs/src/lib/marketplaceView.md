**FILE: apps/web/src/lib/marketplaceView.js**

## RELATED FILES

- [apps/web/docs/src/lib/marketplaceView.md](marketplaceView.md) (its guide)
- [apps/web/tests/marketplaceView.test.mjs](../../../tests/marketplaceView.test.mjs) (its tests)
- [apps/web/src/lib/productHref.js](../../../src/lib/productHref.js) (builds the product address this file reuses)
- [apps/web/src/lib/format.js](../../../src/lib/format.js) (formatKes: the shop's own money words, with .00; this file shows whole shillings without it)
- [apps/web/src/lib/stockText.js](../../../src/lib/stockText.js) (stockText: the stock word shown to shoppers)
- [apps/api/src/services/marketplaceFilters.js](../../../../api/src/services/marketplaceFilters.js) (the API side of the same words: q, category, town, sort)

## WHY THIS FILE EXISTS

The marketplace pages (home, Explore products, Explore shops) all do the same three jobs: read the search words from the address, write them back into an address, and turn one API product into what a card shows. This file does those jobs ONCE, as plain functions, so every page and every test uses the same rules.

## WHY IMPORTANT

If two pages read "sort=price_asc" differently, one would send the API a word it refuses (an error page for the shopper). One file means one rule. Each page would carry its own copy; one copy would drift, a card would link to the wrong product address, or a price would show in cents instead of KES.

## WHAT IT SOLVES

Real life: a shopper opens /explore?q=dress&sort=price_asc. This file turns the address into { q:'dress', sort:'price_asc' }, the page asks the API, and each answer row becomes a card with the right price words and the right link.

## SYSTEM DESIGN

Layer: lib (pure, no React, no network). Shopper address -> page.js -> readMarketplaceParams -> marketplaceApi -> API API row -> cardView -> ProductCard (thin component) Never does: fetch, read the browser, or hold state. Nothing here can break when 10,000 shops exist: it only handles one page of rows at a time.

## SYSTEM DESIGN PRINCIPLE

Functional core, imperative shell. Single source of truth (DRY). Defence in depth: unknown words are dropped here AND refused by the API.

## RULES

- Only these words are kept: q, category, town, sort. Everything else is ignored. - A word given twice (an array) is ignored, never guessed. - Sort must be newest, price_asc or price_desc; anything else becomes newest. - A card never shows an exact stock number, only the word.

## DECISIONS

1. Unknown words are ignored, not errors: shoppers paste odd links. 2. Products open at /shop/<slug>/p/<id> on the SAME address as the marketplace,    so the browser storage (baskets) is shared across all shops.

## WHERE USED

Home, Explore products, Explore shops pages and their components (next files).

## TRADEOFFS

+ Simple and testable. - A new filter means one new line here and in the API.

## HOW TO USE

import { readMarketplaceParams, marketplaceHref, cardView } from '../lib/marketplaceView'; const params = readMarketplaceParams(searchParams);   // { q, category, town, sort } const href = marketplaceHref('/explore', { ...params, sort: 'price_asc' }); const card = cardView(apiProduct);                    // { href, name, price, ... }

## REUSE IN FUTURE PROJECTS

1. Farm produce marketplace: rename town to county; keep everything else. 2. School fee tracker directory of schools: use readParams/hrefOf the same way. Copy: this file + its test. Run the test first. Rahisisha-specific: KES, M-Pesa shop paths. General: the read/write-address shape.

## WHEN SOMETHING GOES WRONG

Symptom: filter chips do nothing. Cause: a word was not in ALLOWED. Look at readMarketplaceParams. Symptom: card opens a 404. Cause: shop.slug missing; see cardView. ALLOWED list = the only words we trust. readMarketplaceParams = read the address. marketplaceHref = write an address. cardView = prepare one card's words.

## LINE BY LINE (each piece of code, then its explanation)

```js
import { productHref } from './productHref.js';
import { stockText } from './stockText.js';
```
Plain code: it follows from the explanation above it.

```js
export const SORT_WORDS = ['newest', 'price_asc', 'price_desc'];
```
The sort words the API accepts (same list as the API's SORT_WORDS).

```js
export const SORT_LABELS = {
  newest: 'Newest',
  price_asc: 'Price: low to high',
  price_desc: 'Price: high to low',
};
```
Friendly names for the sort buttons. Real life: "Price: low to high".

```js
const ALLOWED = ['q', 'category', 'town', 'sort'];
```
The only address words we read. Anything else in the address is ignored.

```js
const one = (v) => (typeof v === 'string' ? v.trim() : '');
```
A word counts only if it is ONE plain text. (A twice-given word arrives as an array.)

```js
export function readMarketplaceParams(searchParams = {}) {
  const out = { q: '', category: '', town: '', sort: 'newest' };
  for (const key of ALLOWED) {
    const value = one(searchParams[key]);
    if (!value) continue;
    if (key === 'sort') out.sort = SORT_WORDS.includes(value) ? value : 'newest';
    else out[key] = value.slice(0, 60);
  }
  return out;
}
```
readMarketplaceParams(searchParams) What: turn the address words into clean filters. Why: pages must never trust the address. Example: { q:' dress ', sort:'bogus' } -> { q:'dress', sort:'newest' }

```js
export function marketplaceHref(path, params = {}) {
  const parts = new URLSearchParams();
  for (const key of ALLOWED) {
    const value = one(params[key]);
    if (!value) continue;
    if (key === 'sort' && value === 'newest') continue; // the default needs no word
    parts.set(key, value);
  }
  const text = parts.toString();
  return text ? `${path}?${text}` : path;
}
```
marketplaceHref(path, params) What: write filters into an address, leaving out empty ones and the default sort. Example: ('/explore', { q:'dress', sort:'newest' }) -> '/explore?q=dress'

```js
export function pageHref(path, params = {}, cursor = '') {
  const base = marketplaceHref(path, params);
  if (!cursor) return base;
  return `${base}${base.includes('?') ? '&' : '?'}cursor=${encodeURIComponent(cursor)}`;
}
```
pageHref(path, params, cursor) What: the address of the NEXT page of results (Show more). The bookmark rides in ?cursor=. Example: ('/explore', { q:'dress' }, 'abc') -> '/explore?q=dress&cursor=abc'

```js
export function toApiQuery(params = {}, extra = {}) {
  const query = {};
  for (const key of ALLOWED) {
    const value = one(params[key]);
    if (value) query[key] = value;
  }
  return { ...query, ...extra };
}
```
toApiQuery(params, extra) What: the filters in the shape the API wants (no empty words). Example: { q:'dress' }

```js
export function kesWords(cents) {
  const n = Number(cents);
  if (!Number.isInteger(n) || n < 0) return '';
  const whole = n % 100 === 0;
  return 'KES ' + (n / 100).toLocaleString('en-KE', {
    minimumFractionDigits: whole ? 0 : 2,
    maximumFractionDigits: whole ? 0 : 2,
  });
}
```
kesWords(cents) What: money for a card, the way the design shows it. 280000 -> "KES 2,800"; 28050 -> "KES 280.50". Why: a market card is small, ".00" is noise. Whole shillings drop the cents.

```js
export function cardView(product) {
  const shop = product.shop || {};
  const stock = stockText(product.stock_label);
  return {
    id: product.id,
    name: product.name,
    price: kesWords(product.price_cents),
    imageUrl: product.image_url || null,
    // Same address as the marketplace, so one browser storage holds every basket.
    href: shop.slug ? productHref(shop.slug, product.id) : null,
    shopName: shop.name || '',
    shopSlug: shop.slug || '',
    town: shop.town || '',
    verified: Boolean(shop.verified),
    // Only the word, never the number. null when there is nothing to warn about.
    stockWord: product.stock_label === 'low' && stock ? stock.text : null,
  };
}
```
cardView(product) What: everything one product card shows, ready to print. Why: the component stays a thin shell. Example: price_cents 280000 -> "KES 2,800".

```js
const CATEGORY_ICONS = {
  'womens-fashion': 'shirt',
  'mens-fashion': 'hanger',
  'kids-baby': 'baby-carriage',
  shoes: 'shoe',
  'bags-accessories': 'bag',
  'beauty-hair': 'sparkles',
  'food-groceries': 'apple',
  electronics: 'device-mobile',
  'home-kitchen': 'home',
};
```
CATEGORY_ICONS: which Tabler icon goes with which category word (slug). Real life: the round orange icons under the search bar on the home page.

```js
export function categoryIcon(slug) {
  return CATEGORY_ICONS[slug] || 'layout-grid';
}
```
categoryIcon(slug) -> icon name. An unknown category (a new one head office adds) gets the grid icon.

```js
export function shopCardView(shop) {
  const n = shop.product_count ?? 0;
  return {
    slug: shop.slug,
    name: shop.name,
    town: shop.town || '',
    verified: Boolean(shop.verified),
    about: shop.short_description || '',
    // (shops filters) up to 3 category names, shown as small tags. Empty when the API sent none.
    categories: Array.isArray(shop.categories) ? shop.categories.map((c) => c.name).filter(Boolean).slice(0, 3) : [],
    countWords: `${n} ${n === 1 ? 'product' : 'products'}`,
    href: `/shop/${encodeURIComponent(shop.slug)}`,
  };
}
```
shopCardView(shop) What: one shop card's words. Example: product_count 5 -> "5 products".

```js
export const SHOP_SORT_WORDS = ['newest', 'most_products'];
export const SHOP_SORT_LABELS = { newest: 'Newest', most_products: 'Most products' };
```
The two shop sorts (the same words the API accepts) and their friendly names.

```js
export function readShopParams(searchParams = {}) {
  const out = { q: '', category: '', town: '', verified: false, sort: 'newest' };
  for (const key of ['q', 'category', 'town']) {
    const value = one(searchParams[key]);
    if (value) out[key] = key === 'town' ? value.toLowerCase().slice(0, 60) : value.slice(0, 60);
  }
  out.verified = one(searchParams.verified) === '1';
  const sort = one(searchParams.sort);
  out.sort = SHOP_SORT_WORDS.includes(sort) ? sort : 'newest';
  return out;
}
```
readShopParams(searchParams) What: clean the shops page address into { q, category, town, verified, sort }. Why: pages never trust the address. Example: { verified:'1', sort:'bogus' } -> verified true, sort 'newest'.

```js
export function shopsHref(params = {}, cursor = '') {
  const parts = new URLSearchParams();
  for (const key of ['q', 'category', 'town']) {
    const value = one(params[key]);
    if (value) parts.set(key, value);
  }
  if (params.verified) parts.set('verified', '1');
  if (params.sort && params.sort !== 'newest' && SHOP_SORT_WORDS.includes(params.sort)) parts.set('sort', params.sort);
  if (cursor) parts.set('cursor', cursor);
  const text = parts.toString();
  return text ? `/shops?${text}` : '/shops';
}
```
shopsHref(params, cursor) What: write the shops filters (and the Show more bookmark) into an address. Example: ({ q:'shoe', verified:true }, 'abc') -> '/shops?q=shoe&verified=1&cursor=abc'

```js
export function toShopApiQuery(params = {}, extra = {}) {
  const query = {};
  for (const key of ['q', 'category', 'town']) {
    const value = one(params[key]);
    if (value) query[key] = value;
  }
  if (params.verified) query.verified = '1';
  if (params.sort && params.sort !== 'newest') query.sort = params.sort;
  return { ...query, ...extra };
}
```
toShopApiQuery(params, extra) What: the filters in the shape the shops search API wants (empty and off words left out).

## WHEN SOMETHING GOES WRONG, RECAP

Symptom: filter chips do nothing. Cause: a word was not in ALLOWED. Look at readMarketplaceParams. Symptom: card opens a 404. Cause: shop.slug missing; see cardView. ALLOWED list = the only words we trust. readMarketplaceParams = read the address. marketplaceHref = write an address. cardView = prepare one card's words.

## IF YOU ONLY READ THIS PART

The marketplace pages (home, Explore products, Explore shops) all do the same three jobs: read the search words from the address, write them back into an address, and turn one API product into what a card shows. This file does those jobs ONCE, as plain functions, so every page and every test uses the same rules.

import { readMarketplaceParams, marketplaceHref, cardView } from '../lib/marketplaceView'; const params = readMarketplaceParams(searchParams);   // { q, category, town, sort } const href = marketplaceHref('/explore', { ...params, sort: 'price_asc' }); const card = cardView(apiProduct);                    // { href, name, price, ... }

## UPDATED (Week 30 Day 3, filters that scale): toTownsApiQuery(params)

New function at the end of `marketplaceView.js`. It builds the words for the town chips: only the search word, the category and the verified switch. The town itself, the sort and the bookmark are left out on purpose. If the town were sent, picking Nairobi would make the API list only Nairobi, and every other town chip would vanish.

```js
toTownsApiQuery({ q: 'dress', town: 'nairobi', verified: true, sort: 'most_products' })
// -> { q: 'dress', verified: '1' }
```

How it works: it reuses `toShopApiQuery` (so the cleaning rules stay in one place) with the town blanked and the sort set to the default, then keeps only the three words. Tested by "the towns API query keeps the search word, category and verified switch only". Used by `shops/page.js`. Nothing above it changed.

## UPDATE (Week 31 Day 5, products search by town and the same filters as Explore shops)

- `readMarketplaceParams` now also returns `verified` (true only for `?verified=1`). `marketplaceHref` and `pageHref` write it back as `verified=1`, and `toApiQuery` sends `verified=1` to the API. The old words (q, category, town, sort) behave exactly as before.
- **When something goes wrong:** Verified only is lost when you tap another pill -> the page built its own address instead of `marketplaceHref`. Nothing else in this guide changed.

Nothing was removed from this guide by this update.
