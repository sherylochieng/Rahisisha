# marketplaceFilters.test.js: the checking rules for marketplace queries

**FILE:** `apps/api/tests/marketplaceFilters.test.js`   **Added in:** Week 30 Day 3, marketplace data API (step 3)
**RELATED FILES:** [marketplaceFilters.test.md](marketplaceFilters.test.md) its guide · [marketplaceFilters.js](../../src/services/marketplaceFilters.js) the code tested · [marketplace.routes.test.js](../../tests/marketplace.routes.test.js) same rules through the API

## 1. WHY THIS FILE EXISTS
Proves the checking rules for marketplace queries. 13 tests, each with a REAL LIFE comment saying who is hurt if it fails.

## 2. WHY IMPORTANT
Marketplace bugs are silent: a leak or an empty page does not crash anything. These tests are how you find out before a stranger does.

## 3. DANGER
1. If these fail, bad input could reach the database or paging could skip products.
2. You notice a 500 instead of a 400, or repeated products on page 2.

## 4. WHAT IT SOLVES
Real life: a safety inspector who tries the doors every time you change the building.

## 5. SYSTEM DESIGN
Layer: test (pure, no database, no network).
Runs in milliseconds with plain inputs; the clock is injected where time matters.
Must never: depend on test order or on a real database.

## 6. SYSTEM DESIGN PRINCIPLE
Functional core tested with plain inputs, arrange-act-assert, independent tests.

## 7. RULES
- One behaviour per test, named as a sentence.
- Each test has a REAL LIFE comment.
- Helpers have WHAT THIS IS comments.

## 8. WHY IT IS USED
Run by npm test (and CI) in apps/api.

## 9. PRACTICAL EXAMPLE
See each test; the guide lists them in a table.

## 10. DECISIONS
Pure tests are the fastest and need nothing to set up; the same rules are also proven through the real API in marketplace.routes.test.js.

## 11. WHERE USED
Tests apps/api/tests/marketplaceFilters.test.js.

## 12. TRADEOFFS
Gain: confidence. Cost: a few seconds. Change when: the rule changes; update the test first.

## 13. HOW TO USE
cd apps/api; NODE_ENV=test JWT_SECRET=... DATABASE_URL=... node --experimental-vm-modules node_modules/jest-cli/bin/jest.js tests/marketplaceFilters.test.js --runInBand --forceExit (or npm test -- marketplaceFilters.test.js).

## 14. REUSE IN FUTURE PROJECTS
Example 1, school fees app: copy the "world of shops" builder and test who sees what. Example 2, farm market: the same with farms.
Rahisisha-specific: shops and M-Pesa; general: arrange a small world, assert each door.
Checklist: copy the helper block first, then the tests; run them red/green with a deliberate break.

## 15. WHEN SOMETHING GOES WRONG
Symptom: a test fails after a rule change. Read its name as a sentence, find its row in the guide table for who is affected and fix the code, not the test, unless the rule really changed.
Symptom: all fail with connection errors. Cause: DATABASE_URL or migration 038 missing.

## 16. LINE BY LINE
| Test name (read it as a sentence) | Who is hurt if it fails |
|---|---|
| 1. no filters means newest first, 24 per page, nothing else asked | a buyer who just opens the marketplace sends nothing; they must get the newest 24. |
| 2. the search word is trimmed and turned into a safe pattern | the buyer types "  Blue Dress " with spaces; the shop must still be found. |
| 3. an empty or blank search means no search | a blank search box means "no search", not "search for nothing". |
| 4. a search longer than 60 letters is refused | somebody pastes a whole essay into the search; the database must never see it. |
| 5. a search sent twice (a list) is refused | ?q=a&q=b makes Express send a list; that must not reach the database as text. |
| 6. category and shop words must be slug-shaped | a category or shop word must be slug-shaped; anything else is a typo or an attack. |
| 7. the town is trimmed and lower-cased | a buyer picks "Kitengela" from a list; typing it in capitals must still match. |
| 8. only the three sort words are accepted | the three sort buttons must work and any other word is a clear error. |
| 9. limit must be a whole number from 1 to 40 | nobody can ask for 10,000 products in one go and slow the whole site. |
| 10. a bookmark survives encode then decode for every sort | the "Next page" bookmark must survive a round trip so page 2 starts exactly after page 1. |
| 11. a bookmark made for one sort is refused for another | a bookmark made while sorting by newest must not be used after the buyer switches to price. |
| 12. damaged bookmarks are refused | a hand-made or damaged bookmark must be a clean 400, never a database error. |
| 13. all bad fields are reported together | every wrong field is named at once, so the web page can mark all of them. |

How to use this when a test fails: (1) read the test name as a sentence, (2) find its row, (3) the right column says who is affected and how urgent it is, (4) fix the code first, change the test only if the rule really changed. Anything touching hidden products, other shops, or writes is urgent: do not deploy.

See the table of tests in the guide.

```js
import {
  parseMarketplaceQuery, encodeMarketCursor, decodeMarketCursor,
  SORT_WORDS, DEFAULT_LIMIT, MAX_LIMIT,
} from '../src/services/marketplaceFilters.js';
```
In plain words: The tests need the checker and the bookmark helpers, and the node test tools.

```js
const ID = '3f2b8a0e-1c4d-4e5f-8a9b-0c1d2e3f4a5b';
const TS = '2026-11-29T10:15:30.123456Z';
```
In plain words: WHAT THIS IS: a real-looking product id, used inside bookmarks. WHAT THIS IS: a bookmark time in the exact shape the database gives.

```js
test('1. no filters means newest first, 24 per page, nothing else asked', () => {
  const r = parseMarketplaceQuery({});
  expect(r.ok).toBe(true);
  expect(r.params).toEqual({
    q: null, likeQ: null, category: null, shop: null, town: null,
    sort: 'newest', limit: DEFAULT_LIMIT, cursor: null,
  });
});
```
In plain words: REAL LIFE: a buyer who just opens the marketplace sends nothing; they must get the newest 24.

```js
test('2. the search word is trimmed and turned into a safe pattern', () => {
  const r = parseMarketplaceQuery({ q: '  Blue 50%_off  ' });
  expect(r.params.q).toBe('Blue 50%_off');
  expect(r.params.likeQ).toBe('%Blue 50\\%\\_off%');
});
```
In plain words: REAL LIFE: the buyer types "  Blue Dress " with spaces; the shop must still be found.

```js
test('3. an empty or blank search means no search', () => {
  expect(parseMarketplaceQuery({ q: '' }).params.q).toBeNull();
  expect(parseMarketplaceQuery({ q: '   ' }).params.q).toBeNull();
});
```
In plain words: REAL LIFE: a blank search box means "no search", not "search for nothing".

```js
test('4. a search longer than 60 letters is refused', () => {
  const r = parseMarketplaceQuery({ q: 'a'.repeat(61) });
  expect(r.ok).toBe(false);
  expect(r.details.q).toMatch(/60/);
});
```
In plain words: REAL LIFE: somebody pastes a whole essay into the search; the database must never see it.

```js
test('5. a search sent twice (a list) is refused', () => {
  expect(parseMarketplaceQuery({ q: ['a', 'b'] }).details.q).toBeDefined();
});
```
In plain words: REAL LIFE: ?q=a&q=b makes Express send a list; that must not reach the database as text.

```js
test('6. category and shop words must be slug-shaped', () => {
  expect(parseMarketplaceQuery({ category: 'clothing', shop: 'brio-hardware' }).ok).toBe(true);
  for (const bad of ['Clothing', 'a b', '-x', 'x-', "x'; DROP TABLE products;--", ['a']]) {
    expect(parseMarketplaceQuery({ category: bad }).details.category).toBeDefined();
    expect(parseMarketplaceQuery({ shop: bad }).details.shop).toBeDefined();
  }
});
```
In plain words: REAL LIFE: a category or shop word must be slug-shaped; anything else is a typo or an attack.

```js
test('7. the town is trimmed and lower-cased', () => {
  expect(parseMarketplaceQuery({ town: '  Kitengela ' }).params.town).toBe('kitengela');
  expect(parseMarketplaceQuery({ town: 'x'.repeat(61) }).details.town).toBeDefined();
});
```
In plain words: REAL LIFE: a buyer picks "Kitengela" from a list; typing it in capitals must still match.

```js
test('8. only the three sort words are accepted', () => {
  for (const s of SORT_WORDS) expect(parseMarketplaceQuery({ sort: s }).params.sort).toBe(s);
  expect(parseMarketplaceQuery({ sort: 'cheapest' }).details.sort).toBeDefined();
});
```
In plain words: REAL LIFE: the three sort buttons must work and any other word is a clear error.

```js
test('9. limit must be a whole number from 1 to 40', () => {
  expect(parseMarketplaceQuery({ limit: '1' }).params.limit).toBe(1);
  expect(parseMarketplaceQuery({ limit: String(MAX_LIMIT) }).params.limit).toBe(MAX_LIMIT);
  for (const bad of ['0', '41', '-3', '2.5', 'abc', '1000', ['5']]) {
    expect(parseMarketplaceQuery({ limit: bad }).details.limit).toBeDefined();
  }
});
```
In plain words: REAL LIFE: nobody can ask for 10,000 products in one go and slow the whole site.

```js
test('10. a bookmark survives encode then decode for every sort', () => {
  expect(decodeMarketCursor(encodeMarketCursor('newest', TS, ID), 'newest')).toEqual({ value: TS, id: ID });
  expect(decodeMarketCursor(encodeMarketCursor('price_asc', '25000', ID), 'price_asc')).toEqual({ value: '25000', id: ID });
  expect(decodeMarketCursor(encodeMarketCursor('price_desc', '0', ID), 'price_desc')).toEqual({ value: '0', id: ID });
});
```
In plain words: REAL LIFE: the "Next page" bookmark must survive a round trip so page 2 starts exactly after page 1.

```js
test('11. a bookmark made for one sort is refused for another', () => {
  const c = encodeMarketCursor('newest', TS, ID);
  expect(decodeMarketCursor(c, 'price_asc')).toBeNull();
  const r = parseMarketplaceQuery({ sort: 'price_asc', cursor: c });
  expect(r.ok).toBe(false);
  expect(r.details.cursor).toBeDefined();
});
```
In plain words: REAL LIFE: a bookmark made while sorting by newest must not be used after the buyer switches to price.

```js
test('12. damaged bookmarks are refused', () => {
  const bad = ['', 'abc', Buffer.from('n|nope|x').toString('base64url'),
    Buffer.from(`a|12x|${ID}`).toString('base64url'),
    Buffer.from(`a|1234567890|${ID}`).toString('base64url'),
    Buffer.from(`a|5|${ID}|extra`).toString('base64url')];
  for (const raw of bad) expect(decodeMarketCursor(raw, 'price_asc')).toBeNull();
  expect(parseMarketplaceQuery({ cursor: 'abc' }).details.cursor).toBeDefined();
});
```
In plain words: REAL LIFE: a hand-made or damaged bookmark must be a clean 400, never a database error.

```js
test('13. all bad fields are reported together', () => {
  const r = parseMarketplaceQuery({ sort: 'x', limit: '0', category: 'Bad Word' });
  expect(Object.keys(r.details).sort()).toEqual(['category', 'limit', 'sort']);
});
```
In plain words: REAL LIFE: every wrong field is named at once, so the web page can mark all of them.

## 17. IF YOU ONLY READ THIS PART
Read the failing test name as a sentence, find its row, fix the rule.

## UPDATE (Week 31 Day 5, products search by town and the same filters as Explore shops)

- **Test 14 (new):** `verified` is on only for `1` or `true`. REAL LIFE: a stray word must not hide products on Explore products. Test 1 now also expects `verified: false` by default.
- **How to use when it fails:** open `marketplaceFilters.js` and check the `verified` line. Nothing else in this guide changed.

Nothing was removed from this guide by this update.
