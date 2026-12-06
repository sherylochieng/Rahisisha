# productsOverview.test.mjs: tests of the overview cards rules

**FILE:** `apps/web/tests/productsOverview.test.mjs`   **Added in:** Week 30 Day 5, batch A
**RELATED FILES:** [productsOverview.test.mjs](../../tests/productsOverview.test.mjs) (the tests) · [productsOverview.js](../../src/lib/productsOverview.js) (under test) · [productsOverview.md](../src/lib/productsOverview.md) · [productsView.js](../../src/lib/productsView.js) (pillsFor and anchorHref) · [productsView.test.md](productsView.test.md) (the pills tests)

## WHAT THIS IS
12 plain `node --test` tests that prove the four Products overview cards: order, words, numbers, hints, which one is lit and where a tap goes. No network, no React, no clock.

## HOW TO RUN
```
cd apps/web
node --test tests/productsOverview.test.mjs
```

## HOW TO USE THIS WHEN A TEST FAILS
Read the test name as a sentence, find its row, see who is affected, decide how urgent it is, fix the lib function first (not the test, unless you really changed the rule).

| Test (as a sentence) | Who is affected if it fails | Urgency | Where to look |
|---|---|---|---|
| there are four cards in a fixed order | every owner sees cards jump around | medium | `OVERVIEW_KEYS`, `WORDS` |
| each card carries the summary number | owners see wrong counts | high | `overviewCards` value |
| the All card hint says how many are visible | owner misreads what buyers can see | low | `hintFor` |
| a real zero says "none right now" | owner sees a confusing hint | low | `hintFor` |
| non-zero cards keep their usual hint | first-time owners lose the explanation | low | `WORDS` |
| the All card is lit when no filter is chosen | no card looks selected | medium | `pill.active` |
| an unlit card links to its own filter and the anchor | tapping opens the wrong list | high | `href` and `anchorHref` |
| choosing low stock lights only the Running low card | two cards lit, owner confused | medium | `activePillKey` |
| the lit card links back to All | one tap cannot undo a filter | high | `href` for active cards |
| a tap keeps the search word and category, drops the page | owner loses the search, or lands on a page that does not exist | high | `pillHref` in `productsView.js` |
| when the summary did not load numbers are null not zero | owner is told "nothing is low" falsely | high | `countOf` |
| card numbers equal the pill numbers | cards and pills disagree | high | someone counted in a component |

## WHEN SOMETHING GOES WRONG
- Many tests fail at once: `productsView.js` `PILLS` changed (a pill key or word). Decide on purpose and update both.
- Only the "equal the pill numbers" test fails: a number is being computed outside `pillsFor`.

## REUSE IN FUTURE PROJECTS
Copy the `COUNTS` and `NOTHING` fixtures and the test shapes for any "overview cards from a summary" feature (a salon app's booking cards, a school's pupil cards). Replace the words, keep the lit and tap-again-clears checks.

## LINE BY LINE
```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { overviewCards, OVERVIEW_KEYS } from '../src/lib/productsOverview.js';
```
Node's built-in test runner and strict assertions (no extra packages), and the file under test. The `.js` ending is required for plain `node --test`.
```js
const COUNTS = { all: 6, visible: 4, hidden: 2, marketplace: 3, low: 1, soldOut: 0, notCounted: 2 };
const NOTHING = { show: null, marketplace: null, stock: null, q: null, category: null, cursor: null };
```
Two fixtures. `COUNTS` is a summary like the API returns (6 products, 1 low, 0 sold out, 2 not counted). `NOTHING` is the address when the owner has chosen no filter. Real life: a fresh visit to /products.
```js
test('there are four cards in a fixed order', () => { ... deepEqual(cards.map((c) => c.key), ['all', 'low', 'out', 'none']) ... });
```
Calls `overviewCards` and checks the keys and labels in order. If it fails, the order or words on the cards changed.
```js
test('each card carries the summary number', ...); // [6, 1, 0, 2]
```
The number on each card equals the matching summary number, in order.
```js
test('the All card hint says how many are visible to buyers', ...);  // '4 visible to buyers'
test('a real zero says "none right now"', ...);                      // Sold out has 0
test('non-zero cards keep their usual hint', ...);
```
The three hint rules from `hintFor`: the All card quotes the visible count, a real 0 becomes good news in words, other cards keep their usual hint.
```js
test('the All card is lit when no filter is chosen', ...);           // [true, false, false, false]
test('choosing low stock lights only the Running low card', ...);    // stock: 'low' -> [false, true, false, false]
```
Which card is lit follows the address words, exactly like the pills.
```js
test('an unlit card links to its own filter and the filters anchor', ...);  // '/products?stock=low#products-filters'
test('the lit card links back to All', ...);                                // '/products#products-filters'
```
Tapping an unlit card goes to its filter and lands on the filters; tapping the lit card goes back to All (one tap undoes the filter).
```js
test('a tap keeps the search word and the category, and drops the page', ...);
```
Builds params with a search word, a category and a page cursor, then checks the address keeps `q` and `category`, includes the new filter, and has no `cursor`.
```js
test('when the summary did not load the numbers are null, not zero', ...);
```
`overviewCards(null, NOTHING)` returns `null` numbers and the plain hints. A false 0 would tell the owner nothing is low.
```js
test('card numbers equal the pill numbers', async () => { const { pillsFor } = await import('../src/lib/productsView.js'); ... });
```
Loads `pillsFor` and compares each card's number with its pill's number. This is the "one truth" test: if it fails, someone counted somewhere else.

## IF YOU ONLY READ THIS PART
12 tests, no network. They prove four cards, the right numbers, the right lit card, tap-to-filter, tap-again-to-clear, search kept, and dash-not-zero when the summary fails.

## UPDATE (6 Dec, Products page on the shared UI kit): tests follow the new tiles

The tests now expect the four catalogue tiles (keys all, visible, hidden, marketplace; values 6, 4, 2, 3 for the fixture), the Hidden tile for the "real zero" and "lit tile links back to All" cases, and a new test that the stock states stay in the pill row (`STOCK_PILL_KEYS`). The rules each test proves are unchanged; only the tile it uses changed.
