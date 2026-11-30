**FILE: apps/api/src/services/marketplaceShopFilters.js**

## RELATED FILES

- apps/api/docs/src/services/marketplaceShopFilters.md  (its guide)
- [apps/api/tests/marketplaceShopFilters.test.js](../../../tests/marketplaceShopFilters.test.js) (its tests)
- [apps/api/src/services/marketplaceFilters.js](../../../src/services/marketplaceFilters.js) (the product version of the same idea; shares its search-word rules)
- [apps/api/src/services/productFilters.js](../../../src/services/productFilters.js) (likePattern and MAX_SEARCH_LENGTH, reused)
- [apps/api/src/controllers/marketplace.controller.js](../../../src/controllers/marketplace.controller.js) (calls parseShopsQuery)
- [apps/api/src/services/marketplace.service.js](../../../src/services/marketplace.service.js) (uses the checked values and the bookmark)

## WHY THIS FILE EXISTS

The public shops search takes search words, a category, a town, a verified switch, a sort, a page size and a page bookmark. Anyone on the internet can type anything there. This file turns the raw query string into small, checked values, or says exactly which field is wrong.

## WHY IMPORTANT

It is the only gate between the open internet and the SQL of the shops search. A missing check could turn a typed word into a slow or broken query.

## DANGER

If a bookmark were trusted without checking, a made-up one could reach the SQL. If limit were unchecked, one request could ask for every shop at once and slow the database for everyone.

## WHAT IT SOLVES

Real life: /shops/search?q=shoe&town=nairobi&verified=1&sort=most_products becomes { q:"shoe", likeQ:"%shoe%", town:"nairobi", verified:true, sort:"most_products", limit:12 }. A typo like sort=bogus gets a clear 400 naming the field.

## SYSTEM DESIGN

Layer: service helper (pure functions, no database). Shopper -> web page -> GET /v1/marketplace/shops/search -> controller -> parseShopsQuery -> service -> Postgres read- only window. In: the query object. Out: { ok:true, params } or { ok:false, details }. Must never: touch the database or read the request. Scaling: constant work per request; the limit clamp (1 to 24) keeps one request from growing with the number of shops.

## SYSTEM DESIGN PRINCIPLE

Functional core, validate at the boundary, fail loudly with named fields, DRY (search word rules reused from productFilters.js). Keyset paging: the bookmark says "after this shop", so a page never skips or repeats a shop when new ones appear.

## RULES

Sorts: newest (shop with the newest listed product first) or most_products. Default limit 12, max 24. A bookmark made for one sort is refused for another. Town is compared in lower case. verified accepts 1 or true. Unknown words are ignored.

## DECISIONS

1. Shops get their own filter file instead of stretching marketplaceFilters.js: the sorts and the bookmark (a shop slug, not a product id) differ. 2. The old /shops list stays exactly as it is, so the home page and anything deployed keep working.

## WHERE USED

marketplace.controller.js (getMarketplaceShopSearch) and marketplace.service.js (searchMarketplaceShops).

## TRADEOFFS

+ One tested gate, old endpoint untouched. - A second filter file to keep in step with the service SQL. Change it when you add a sort: add it to SHOP_SORT_WORDS, SHOP_KIND and the service SORTS.

## HOW TO USE

const r = parseShopsQuery(req.query); if (!r.ok) return 400 with r.details; const page = await searchMarketplaceShops(r.params);

## REUSE IN FUTURE PROJECTS

Farm marketplace: copy for a farms search; rename town to county. School directory: same, with a "fees" sort. Copy this file and its test; the first test to run is "a bookmark made for one sort is refused for another".

## WHEN SOMETHING GOES WRONG

Symptom: Show more on the shops page returns 400. Cause: the page sent a bookmark with a different sort than the one in the address. Look at the cursor field in details. Symptom: search always empty with a % sign. Cause: likePattern in productFilters.js changed.

## LINE BY LINE (each piece of code, then its explanation)

```js
import { likePattern, MAX_SEARCH_LENGTH } from './productFilters.js';
```
Plain code: it follows from the explanation above it.

```js
export const SHOP_SORT_WORDS = ['newest', 'most_products'];
```
The two ways to order shops.

```js
export const SHOP_DEFAULT_LIMIT = 12;
export const SHOP_MAX_LIMIT = 24;
```
Shops per page: default and the most one request may ask for.

```js
const MAX_TOWN_LENGTH = 60;
```
The longest town accepted (same as the shop profile's own limit).

```js
const SLUG_RE = /^[a-z0-9]([a-z0-9-]*[a-z0-9])?$/;
// A shop word (slug) in a bookmark: same shape, up to 63 characters.
const SHOP_SLUG_RE = /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$/;
// The time text Postgres gives (with microseconds), checked before it comes back into SQL.
const TS_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{6}Z$/;
```
What a category word looks like: lowercase letters, digits and hyphens, not starting or ending with a hyphen.

```js
const SHOP_KIND = { newest: 'n', most_products: 'm' };
```
Which letter in the bookmark means which sort. A bookmark made for one sort is refused for another.

```js
export function encodeShopCursor(sort, value, slug) {
  return Buffer.from(`${SHOP_KIND[sort]}|${value}|${slug}`, 'utf8').toString('base64url');
}
```
encodeShopCursor(sort, value, slug): makes the "next page" bookmark. value = the newest-product time (text) or the product count of the LAST shop on this page. Real life: "I stopped at the shop with 3 products, called alpha-shop".

```js
export function decodeShopCursor(raw, sort) {
  try {
    const [kind, value, slug, extra] = Buffer.from(raw, 'base64url').toString('utf8').split('|');
    if (extra !== undefined || kind !== SHOP_KIND[sort] || !SHOP_SLUG_RE.test(slug || '')) return null;
    if (sort === 'newest') {
      if (!TS_RE.test(value || '')) return null;
    } else if (!/^\d{1,9}$/.test(value || '')) {
      return null;
    }
    return { value, slug };
  } catch {
    return null;
  }
}
```
decodeShopCursor(raw, sort): reads a bookmark back. Returns { value, slug } or null when it is not ours, damaged, or made for a different sort.

```js
export function parseShopsQuery(query = {}) {
  const details = {};
```
parseShopsQuery(query): checks every word. Returns { ok:true, params } or { ok:false, details }. params = { q, likeQ, category, town, verified, sort, limit, cursor } details names every bad field at once, so the page can show all problems in one go.

```js
  let q = null;
  if (query.q !== undefined) {
    if (typeof query.q !== 'string') details.q = 'Search must be text';
    else {
      const word = query.q.trim();
      if (word.length > MAX_SEARCH_LENGTH) details.q = `Search is at most ${MAX_SEARCH_LENGTH} letters`;
      else if (word !== '') q = word;
    }
  }
```
Search words: any text up to the shared maximum. Empty means "no search".

```js
  let category = null;
  if (query.category !== undefined && query.category !== '') {
    if (typeof query.category !== 'string' || query.category.length > 60 || !SLUG_RE.test(query.category)) details.category = 'Invalid category';
    else category = query.category;
  }
```
Category: a category word, compared exactly.

```js
  let town = null;
  if (query.town !== undefined && query.town !== '') {
    if (typeof query.town !== 'string' || query.town.trim().length > MAX_TOWN_LENGTH) details.town = 'Invalid town';
    else town = query.town.trim().toLowerCase();
  }
```
Town: free text, compared in lower case.

```js
  const verified = query.verified === '1' || query.verified === 'true';
```
Verified only: 1 or true switches it on; anything else (or nothing) is off.

```js
  let sort = 'newest';
  if (query.sort !== undefined && query.sort !== '') {
    if (typeof query.sort !== 'string' || !SHOP_SORT_WORDS.includes(query.sort)) details.sort = 'Use newest or most_products';
    else sort = query.sort;
  }
```
Plain code: it follows from the explanation above it.

```js
  let limit = SHOP_DEFAULT_LIMIT;
  if (query.limit !== undefined && query.limit !== '') {
    const n = typeof query.limit === 'string' && /^\d{1,3}$/.test(query.limit) ? Number(query.limit) : NaN;
    if (!(n >= 1 && n <= SHOP_MAX_LIMIT)) details.limit = `Use a number from 1 to ${SHOP_MAX_LIMIT}`;
    else limit = n;
  }
```
Plain code: it follows from the explanation above it.

```js
  let cursor = null;
  if (query.cursor !== undefined && query.cursor !== '') {
    cursor = typeof query.cursor === 'string' ? decodeShopCursor(query.cursor, sort) : null;
    if (!cursor) details.cursor = 'Invalid cursor';
  }
```
The bookmark is checked against the sort chosen above.

```js
  if (Object.keys(details).length > 0) return { ok: false, details };
  return { ok: true, params: { q, likeQ: likePattern(q), category, town, verified, sort, limit, cursor } };
}
```
Plain code: it follows from the explanation above it.

## WHEN SOMETHING GOES WRONG, RECAP

Symptom: Show more on the shops page returns 400. Cause: the page sent a bookmark with a different sort than the one in the address. Look at the cursor field in details. Symptom: search always empty with a % sign. Cause: likePattern in productFilters.js changed.

## IF YOU ONLY READ THIS PART

The public shops search takes search words, a category, a town, a verified switch, a sort, a page size and a page bookmark. Anyone on the internet can type anything there. This file turns the raw query string into small, checked values, or says exactly which field is wrong.

const r = parseShopsQuery(req.query); if (!r.ok) return 400 with r.details; const page = await searchMarketplaceShops(r.params);
