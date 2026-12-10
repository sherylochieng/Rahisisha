# productFilters.test.mjs

**FILE: apps/web/tests/productFilters.test.mjs** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [tests/productFilters.test.mjs](../../tests/productFilters.test.mjs) : the code itself.
- [apps/web/docs/tests/productFilters.test.md](productFilters.test.md) : .. the guide for this file
- [apps/web/src/components/market/ProductFilters.js](../../src/components/market/ProductFilters.js) : .. the shared filter rows (read as text)
- [apps/web/src/app/(market)/explore/page.js](../../src/app/%28market%29/explore/page.js) : .. Explore products (read as text)
- [apps/web/src/app/(market)/page.js](../../src/app/%28market%29/page.js) : .. the home page (read as text)
- [apps/web/src/app/(market)/shops/page.js](../../src/app/%28market%29/shops/page.js) : .. the shops page whose look is copied (read as text)

## WHY THIS FILE EXISTS

Proves that Explore products and the home page show exactly the filters of Explore shops: sort, Verified only, categories, towns, and a search box that says it also searches towns.

## WHY IMPORTANT

You asked for all three pages to be exactly alike. Without this test, one page can quietly lose a filter or go back to its own pill code.

## DANGER

If this fails, a shopper may find towns on one page and not on another, or a pill may drop her search words.

## WHAT IT SOLVES

Real life: a shopper types nairobi on the home page, then taps Verified only, and expects the same rows she saw on Explore shops.

## SYSTEM DESIGN PRINCIPLE

Test the real source, one reason per test.

## SYSTEM DESIGN

Layer: test (plain node --test). Reads the real files as text, never changes any file.

## RULES

- One reason per test, each with a REAL LIFE comment.
  - Comments are stripped before matching, so a comment can not satisfy a test.

## WHY IT IS USED

Run by npm test in apps/web.

## PRACTICAL EXAMPLE

node --test tests/productFilters.test.mjs

## DECISIONS

Text checks (not rendering) because Next pages are server components and the project tests are plain node.

## WHERE USED

npm test and CI.

## TRADEOFFS

Gain: fast, no browser. Cost: checks wiring, not pixels.

## HOW TO USE

cd apps/web && npm test. Example: node --test tests/productFilters.test.mjs

## REUSE IN FUTURE PROJECTS

1. Salon app: the same wiring test for a services page and its home page.
  2. Farm produce marketplace: rename town to county.
  Copy checklist: this file, the page paths. No extra packages.

## WHEN A TEST FAILS

Read the test name as a sentence, find its REAL LIFE line, then open the page named in the message and restore the missing piece first.

## EXPLAINED PIECE BY PIECE

src() reads a file without comment lines; each test checks one wiring rule.

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
const src = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8').split('\n').filter((l) => !/^\s*(\/\/|\*|\/\*|\{\/\*)/.test(l)).join('\n');
const FILTERS = 'src/components/market/ProductFilters.js';
const EXPLORE = 'src/app/(market)/explore/page.js';
const HOME = 'src/app/(market)/page.js';
const SHOPS = 'src/app/(market)/shops/page.js';

// REAL LIFE: the shared rows must hold every filter the shops page has, or a page loses one.
test('1. the shared rows have sort, Verified only, categories and towns like the shops page', () => {
  const code = src(FILTERS);
  assert.match(code, /SORT_WORDS\.map/);
  assert.match(code, /Verified only/);
  assert.match(code, /noun="categories"[\s\S]*max=\{8\}/);
  assert.match(code, /noun="towns"[\s\S]*max=\{6\}/);
  assert.match(code, /label: 'Anywhere'/);
  // the same pill look as the shops page
  assert.match(code, /chipClass\(on\)/);
  assert.match(src(SHOPS), /noun="towns"[\s\S]*max=\{6\}/);
});

// REAL LIFE: tapping a pill must keep the search words and other filters.
test('2. every pill keeps the other filters', () => {
  const code = src(FILTERS);
  assert.match(code, /marketplaceHref\('\/explore', \{ \.\.\.params, \.\.\.change \}\)/);
  assert.doesNotMatch(code, /href="\/explore"/);
});

// REAL LIFE: Explore products must use the shared rows, ask for towns, and say it searches towns.
test('3. Explore products uses the shared rows and the towns call', () => {
  const code = src(EXPLORE);
  assert.match(code, /<ProductFilters params=\{params\}/);
  assert.match(code, /fetchMarketplaceShopTowns\(toTownsApiQuery\(params\)\)/);
  assert.match(code, /Search products, shops or towns/);
  assert.match(code, /params\.verified/);
  assert.doesNotMatch(code, /SORT_WORDS\.map/, 'Explore must not draw its own sort pills any more');
});

// REAL LIFE: the home page needs the same filters, and a search box that mentions towns.
test('4. the home page shows the same rows and the towns', () => {
  const code = src(HOME);
  assert.match(code, /<ProductFilters params=\{readMarketplaceParams\(\{\}\)\}/);
  assert.match(code, /fetchMarketplaceShopTowns\(\{\}\)/);
  assert.match(code, /Search products, shops or towns/);
  assert.doesNotMatch(code, />Newest<\/Link>/, 'the old single Newest chip is replaced');
});
```

WHAT THIS IS: reads a source file and drops comment lines, so only real code is matched.

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Read the test name as a sentence, find its REAL LIFE line, then open the page named in the message and restore the missing piece first.

## If you only read this part

- **Why This File Exists:**   Proves that Explore products and the home page show exactly the filters of Explore shops: sort, Verified only, categories, towns, and a search box that says it also searches towns.
- **What It Solves:**   Real life: a shopper types nairobi on the home page, then taps Verified only, and expects the same rows she saw on Explore shops.
- **How To Use:**   cd apps/web && npm test. Example: node --test tests/productFilters.test.mjs
