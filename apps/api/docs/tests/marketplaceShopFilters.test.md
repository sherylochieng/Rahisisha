**FILE: apps/api/tests/marketplaceShopFilters.test.js**

## RELATED FILES

- apps/api/docs/tests/marketplaceShopFilters.test.md  (its guide)
- [apps/api/src/services/marketplaceShopFilters.js](../../src/services/marketplaceShopFilters.js) (the file under test)
- [apps/api/tests/marketplaceFilters.test.js](../../tests/marketplaceFilters.test.js) (the product version of these tests)

## WHY THIS FILE EXISTS

Pins every rule of the shops search gate: words, limits, sorts and the page bookmark.

## WHY IMPORTANT

This gate stands between the open internet and the shops SQL.

## DANGER

Without it, a loosened rule could let a made-up bookmark or an oversize page size through, and nobody would notice until the database slowed.

## WHAT IT SOLVES

15 one-sentence checks on plain values; no database needed, they run in milliseconds.

## SYSTEM DESIGN PRINCIPLE

Test the pure core with plain data (functional core, imperative shell).

## RULES

Each test has a REAL LIFE comment; each helper a WHAT THIS IS comment.

## HOW TO USE

cd apps/api && npm test -- marketplaceShopFilters

## REUSE IN FUTURE PROJECTS

Any search endpoint: copy the shape (empty input, each bad field, limits, bookmark made for another sort). Salon directory: same tests with your own sort words.

## WHEN A TEST FAILS

Read the test name as a sentence, find its REAL LIFE line, fix the rule in marketplaceShopFilters.js before anything else. A failing bookmark test is urgent: it protects the SQL.

## LINE BY LINE (each piece of code, then its explanation)

```js
import { parseShopsQuery, encodeShopCursor, decodeShopCursor, SHOP_DEFAULT_LIMIT, SHOP_MAX_LIMIT } from '../src/services/marketplaceShopFilters.js';
```
Plain code: it follows from the explanation above it.

```js
const TS = '2026-11-30T07:00:00.123456Z';
```
WHAT THIS IS: a real time text, as Postgres gives it (with microseconds), for building bookmarks.

```js
test('no words gives the defaults', () => {
  const r = parseShopsQuery({});
  expect(r.ok).toBe(true);
  expect(r.params).toMatchObject({ q: null, category: null, town: null, verified: false, sort: 'newest', limit: SHOP_DEFAULT_LIMIT, cursor: null });
});
// REAL LIFE: pasted spaces must not stop a search.
test('search words are trimmed and an empty search means no search', () => {
  expect(parseShopsQuery({ q: '  shoes ' }).params.q).toBe('shoes');
  expect(parseShopsQuery({ q: '   ' }).params.q).toBeNull();
});
// REAL LIFE: a % typed by a shopper is plain text, not a wildcard.
test('a percent sign in the search is escaped for LIKE', () => {
  expect(parseShopsQuery({ q: '50%' }).params.likeQ).toBe('%50\\%%');
});
// REAL LIFE: a huge search word must not reach the database.
test('a search that is too long is refused by field', () => {
  const r = parseShopsQuery({ q: 'a'.repeat(200) });
  expect(r.ok).toBe(false);
  expect(Object.keys(r.details)).toEqual(['q']);
});
// REAL LIFE: only real category words go to the SQL.
test('a category must look like a category word', () => {
  expect(parseShopsQuery({ category: 'shoes' }).params.category).toBe('shoes');
  expect(parseShopsQuery({ category: 'Bad Word' }).details.category).toBe('Invalid category');
});
// REAL LIFE: "Nairobi", "NAIROBI" and " nairobi " are the same town.
test('a town is trimmed and lower-cased', () => {
  expect(parseShopsQuery({ town: '  NAIROBI ' }).params.town).toBe('nairobi');
});
// REAL LIFE: the Verified only chip sends 1; anything odd means off, never an error.
test('verified is on only for 1 or true', () => {
  expect(parseShopsQuery({ verified: '1' }).params.verified).toBe(true);
  expect(parseShopsQuery({ verified: 'true' }).params.verified).toBe(true);
  expect(parseShopsQuery({ verified: 'yes' }).params.verified).toBe(false);
});
// REAL LIFE: a hand-typed sort gets a clear message, not a database error.
test('only the two real sorts are accepted', () => {
  expect(parseShopsQuery({ sort: 'most_products' }).params.sort).toBe('most_products');
  expect(parseShopsQuery({ sort: 'price_asc' }).details.sort).toBe('Use newest or most_products');
});
// REAL LIFE: one request must not be able to ask for every shop.
test('the page size is clamped between 1 and the maximum', () => {
  expect(parseShopsQuery({ limit: '5' }).params.limit).toBe(5);
  expect(parseShopsQuery({ limit: '0' }).ok).toBe(false);
  expect(parseShopsQuery({ limit: String(SHOP_MAX_LIMIT + 1) }).ok).toBe(false);
  expect(parseShopsQuery({ limit: '1e3' }).ok).toBe(false);
});
// REAL LIFE: every bad field is named at once so the page can show them all.
test('all bad fields are reported together', () => {
  const r = parseShopsQuery({ sort: 'x', limit: '0', category: 'Bad Word' });
  expect(Object.keys(r.details).sort()).toEqual(['category', 'limit', 'sort']);
});
// REAL LIFE: Show more hands back exactly the bookmark the last page made.
test('a bookmark survives the round trip for both sorts', () => {
  expect(decodeShopCursor(encodeShopCursor('newest', TS, 'alpha-shop'), 'newest')).toEqual({ value: TS, slug: 'alpha-shop' });
  expect(decodeShopCursor(encodeShopCursor('most_products', '7', 'alpha-shop'), 'most_products')).toEqual({ value: '7', slug: 'alpha-shop' });
});
// REAL LIFE: a bookmark from one sort must not be used after the shopper changes the sort.
test('a bookmark made for one sort is refused for another', () => {
  const c = encodeShopCursor('newest', TS, 'alpha-shop');
  expect(decodeShopCursor(c, 'most_products')).toBeNull();
  expect(parseShopsQuery({ sort: 'most_products', cursor: c }).details.cursor).toBe('Invalid cursor');
});
// REAL LIFE: a made-up bookmark must never reach the SQL.
test('junk, damaged and over-long bookmarks are refused', () => {
  for (const bad of ['junk', '', Buffer.from('n|not-a-time|alpha').toString('base64url'), Buffer.from(`n|${TS}|Bad Slug`).toString('base64url'), Buffer.from(`n|${TS}|a|extra`).toString('base64url')]) {
    expect(decodeShopCursor(bad, 'newest')).toBeNull();
  }
});
// REAL LIFE: a bookmark sent twice (an array) is refused, not guessed.
test('a bookmark given twice is refused', () => {
  expect(parseShopsQuery({ cursor: ['a', 'b'] }).details.cursor).toBe('Invalid cursor');
});
// REAL LIFE: an injection attempt in a bookmark slug is refused.
test('a bookmark slug with SQL in it is refused', () => {
  const evil = Buffer.from(`m|5|x'; DROP TABLE tenants;--`).toString('base64url');
  expect(decodeShopCursor(evil, 'most_products')).toBeNull();
});
```
REAL LIFE: a bare /shops/search must give the default list.

## WHEN SOMETHING GOES WRONG, RECAP

Read the test name as a sentence, find its REAL LIFE line, fix the rule in marketplaceShopFilters.js before anything else. A failing bookmark test is urgent: it protects the SQL.

## IF YOU ONLY READ THIS PART

Pins every rule of the shops search gate: words, limits, sorts and the page bookmark.

cd apps/api && npm test -- marketplaceShopFilters
