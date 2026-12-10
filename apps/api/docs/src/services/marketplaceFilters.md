# marketplaceFilters.js: checks and cleans what a buyer asks for

**FILE:** `apps/api/src/services/marketplaceFilters.js`   **Added in:** Week 30 Day 3, marketplace data API (step 3)
**RELATED FILES:** [marketplaceFilters.md](marketplaceFilters.md) its own guide · [marketplace.controller.js](../../../src/controllers/marketplace.controller.js) calls parseMarketplaceQuery · [marketplace.service.js](../../../src/services/marketplace.service.js) calls encodeMarketCursor · [productFilters.js](../../../src/services/productFilters.js) supplies likePattern and MAX_SEARCH_LENGTH · [marketplaceFilters.test.js](../../../tests/marketplaceFilters.test.js) tests every rule here · [marketplace.routes.test.js](../../../tests/marketplace.routes.test.js) tests it through the real API

## 1. WHY THIS FILE EXISTS
The marketplace address takes search words, a category, a shop, a town, a sort and a page bookmark. Anyone on the internet can type anything there. This file turns the raw query string into a small set of safe, checked values, or tells the buyer exactly which field is wrong.

## 2. WHY IMPORTANT
It is the front gate for the database. Every value that reaches the SQL passed through here, so SQL never sees an essay, a list, or a bookmark made for a different sort.

## 3. DANGER
1. If the length checks went missing, a 10,000-letter search would reach the database and slow it for everyone.
2. If a bookmark were not tied to its sort, a buyer who switches from newest to price would see products skipped or repeated.
3. If a duplicate parameter (?q=a&q=b, which Express turns into a list) got through, the query would crash with a 500 instead of a clear 400.

## 4. WHAT IT SOLVES
Real life: the security guard at the market gate checks what you carry in. ?q=dress&sort=price_asc&limit=12 passes; ?limit=99999 is turned back, and the guard says which item was the problem.

## 5. SYSTEM DESIGN
Layer: pure rules (lib-style service), no database.
Buyer phone -> web page (later step) -> GET /v1/marketplace/products
  -> publicRateLimit (brake) -> marketplace.routes -> [[ marketplace.controller ]] (checks input, sets cache)
  -> marketplace.service (the SQL) -> marketplaceSession (opens the read-only window)
  -> Postgres policies "marketplace_read" (migration 038) -> only listed rows come back
In: req.query. Out: {ok:true, params} or {ok:false, details:{field:message}}. Must never: touch the database, throw on bad input, or trust any value.
Scale: pure and cheap; the same for 1 or 10,000 shops. Two requests at once: no shared state.
Neighbours: the controller calls parseMarketplaceQuery; the service calls encodeMarketCursor; productFilters.js supplies likePattern and MAX_SEARCH_LENGTH (DRY).

## 6. SYSTEM DESIGN PRINCIPLE
Functional core (pure functions, easy to test), validate at the boundary, DRY (reuses likePattern from productFilters.js instead of copying it), fail loudly with named fields.

## 7. RULES
- q: text, trimmed, at most 60 letters; blank means no search.
- category and shop: slug-shaped words only (lowercase letters, digits, hyphens).
- town: trimmed and lower-cased.
- sort: newest, price_asc or price_desc only (default newest).
- limit: whole number 1 to 40 (default 24).
- cursor: must decode, and must have been made for the same sort.
- All wrong fields are reported together.

## 8. WHY IT IS USED
Called by the controller on every products request. Without it the validation would sit inside the controller and be hard to test.

## 9. PRACTICAL EXAMPLE
?q=dress&category=clothing&sort=price_asc&limit=12 -> {ok:true, params:{q:'dress', likeQ:'%dress%', category:'clothing', shop:null, town:null, sort:'price_asc', limit:12, cursor:null}}.

## 10. DECISIONS
- Hand-written checks instead of a validation library: no new dependency, and the messages match the rest of the API.
- Sort-specific bookmark letters (n, a, d): a keyset bookmark is only valid for the order it was made in.
- base64url instead of JSON: short, URL safe, and not meant to be edited.

## 11. WHERE USED
Used by: marketplace.controller.js (parse), marketplace.service.js (encode). Tested by: tests/marketplaceFilters.test.js (13 tests).

## 12. TRADEOFFS
Gain: one tested gate. Cost: another file to keep in step with the SQL sorts. Change it when: you add a new sort word (add it to SORT_WORDS, KIND, and SORTS in the service).

## 13. HOW TO USE
const r = parseMarketplaceQuery(req.query); if (!r.ok) return res.status(400).json({ data:null, error:{ code:'validation', message:'Invalid filters', details:r.details } }); use r.params.

## 14. REUSE IN FUTURE PROJECTS
Example 1, a school fees app: filter payments by class, term and status. Copy the shape: parse -> {ok, params|details}; change the field list.
Example 2, a farm produce market: filter by crop, county and price. Keep the keyset bookmark with a sort letter.
Rahisisha-specific: the sort words, towns in Kenya. General: slug check, limit clamp, sort-bound bookmark.
Checklist: copy this file and its test; point imports at your own likePattern. First test: "a bookmark made for one sort is refused for another".

## 15. WHEN SOMETHING GOES WRONG
Symptom: 400 with details.cursor after switching sort. Cause: the old bookmark belongs to the other sort; the web page must drop the bookmark when sort changes.
Symptom: search always empty with '%'. Cause: likePattern escaping changed; check productFilters.js tests.
Symptom: 500 on ?q=a&q=b. Cause: the typeof check was removed.

## 16. LINE BY LINE
See the comments above each piece; the guide quotes them below.

```js
import { likePattern, MAX_SEARCH_LENGTH } from './productFilters.js';
```
In plain words: Reuse the search-escaping helper from the shop's own product filters (DRY): one rule for what % and _ mean in a search, everywhere.

```js
export const SORT_WORDS = ['newest', 'price_asc', 'price_desc'];
```
In plain words: The ways a buyer may sort the marketplace.

```js
export const DEFAULT_LIMIT = 24;
export const MAX_LIMIT = 40;
```
In plain words: How many products come back at once: 24 by default, never more than 40.

```js
export const MAX_TOWN_LENGTH = 60;
```
In plain words: The longest town name accepted (same as the shop profile's own limit).

```js
const SLUG_RE = /^[a-z0-9]([a-z0-9-]*[a-z0-9])?$/;
const TS_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{6}Z$/;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
```
In plain words: What a category or shop word looks like: lowercase letters, digits and hyphens, not starting or ending with a hyphen. Shop words may be up to 63 characters, category words up to 60.

```js
const KIND = { newest: 'n', price_asc: 'a', price_desc: 'd' };
```
In plain words: Which letter in the bookmark means which sort. A bookmark made for one sort is refused for another.

```js
export function encodeMarketCursor(sort, value, id) {
  return Buffer.from(`${KIND[sort]}|${value}|${id}`, 'utf8').toString('base64url');
}
```
In plain words: encodeMarketCursor(sort, value, id): makes the "next page" bookmark. value = the sort value of the LAST row on this page (a timestamp text, or a price in cents). Real life: a bookmark that says "I stopped at this price, on this item".

```js
export function decodeMarketCursor(raw, sort) {
  try {
    const [kind, value, id, extra] = Buffer.from(raw, 'base64url').toString('utf8').split('|');
    if (extra !== undefined || kind !== KIND[sort] || !UUID_RE.test(id || '')) return null;
    if (sort === 'newest') {
      if (!TS_RE.test(value || '')) return null;
    } else if (!/^\d{1,9}$/.test(value || '')) {
      return null;
    }
    return { value, id };
  } catch {
    return null;
  }
}
```
In plain words: decodeMarketCursor(raw, sort): reads a bookmark back. Returns { value, id } or null when it is not ours, is damaged, or was made for a different sort.

```js
function slugOrNull(value, max, field, details) {
  if (value === undefined || value === '') return null;
  if (typeof value !== 'string' || value.length > max || !SLUG_RE.test(value)) {
    details[field] = `Invalid ${field}`;
    return null;
  }
  return value;
}
```
In plain words: slugOrNull(value, max, field, details): one optional word (category or shop).

```js
export function parseMarketplaceQuery(query = {}) {
  const details = {};
```
In plain words: parseMarketplaceQuery(query): checks everything a buyer may ask for. query = req.query. Returns { ok:true, params:{ q, likeQ, category, shop, town, sort, limit, cursor } } or { ok:false, details:{ field: message } } naming every bad field. Real life: ?q=dress&category=clothing&sort=price_asc&limit=12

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
In plain words: The search word.

```js
  const category = slugOrNull(query.category, 60, 'category', details);
  const shop = slugOrNull(query.shop, 63, 'shop', details);
```
In plain words: The category and shop words: both optional, both must be slug-shaped.

```js
  let town = null;
  if (query.town !== undefined && query.town !== '') {
    if (typeof query.town !== 'string' || query.town.trim().length > MAX_TOWN_LENGTH) details.town = 'Invalid town';
    else town = query.town.trim().toLowerCase();
  }
```
In plain words: The town: free text, compared in lower case.

```js
  let sort = 'newest';
  if (query.sort !== undefined && query.sort !== '') {
    if (typeof query.sort !== 'string' || !SORT_WORDS.includes(query.sort)) details.sort = 'Use newest, price_asc or price_desc';
    else sort = query.sort;
  }
```
In plain words: The sort.

```js
  let limit = DEFAULT_LIMIT;
  if (query.limit !== undefined && query.limit !== '') {
    const n = typeof query.limit === 'string' && /^\d{1,3}$/.test(query.limit) ? Number(query.limit) : NaN;
    if (!(n >= 1 && n <= MAX_LIMIT)) details.limit = `Use a number from 1 to ${MAX_LIMIT}`;
    else limit = n;
  }
```
In plain words: The page size.

```js
  let cursor = null;
  if (query.cursor !== undefined && query.cursor !== '') {
    cursor = typeof query.cursor === 'string' ? decodeMarketCursor(query.cursor, sort) : null;
    if (!cursor) details.cursor = 'Invalid cursor';
  }
```
In plain words: The bookmark (checked against the sort, so a stale bookmark is a clear 400, not odd results).

```js
  if (Object.keys(details).length > 0) return { ok: false, details };
  return { ok: true, params: { q, likeQ: likePattern(q), category, shop, town, sort, limit, cursor } };
}
```
In plain words: If any field was wrong, return ALL the wrong fields together; otherwise return the clean params for the service.

## 17. IF YOU ONLY READ THIS PART
Pure checks, named errors, sort-bound bookmarks. If you add a sort, change three places: SORT_WORDS, KIND, and the service's SORTS.

## UPDATE (Week 31 Day 5, products search by town and the same filters as Explore shops)

- **New word `verified`.** `parseMarketplaceQuery` now reads `verified` (only `1` or `true` turn it on; anything else is off) and returns it in `params`, the same rule as the shops search. Example: `?verified=1` gives `params.verified === true`.
- **When something goes wrong:** Verified only shows everything -> the word is not `1` or `true`, or the web page is not sending it. Nothing else in this guide changed.

Nothing was removed from this guide by this update.
