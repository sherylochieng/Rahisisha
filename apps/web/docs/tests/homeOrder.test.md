# homeOrder.test.mjs

**FILE: apps/web/tests/homeOrder.test.mjs** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [tests/homeOrder.test.mjs](../../tests/homeOrder.test.mjs) : the code itself.
- [apps/web/docs/tests/homeOrder.test.md](homeOrder.test.md) : .. the guide for this file
- [apps/web/src/app/(market)/page.js](../../src/app/%28market%29/page.js) : .. the home page (read as text)
- [apps/web/tests/sellerHero.test.mjs](../../tests/sellerHero.test.mjs) : .. checks the hero and that the areas below it are kept

## WHY THIS FILE EXISTS

Proves the home page order you chose: hero, search and filters, categories, then Products (with the Have something to sell? band and Show more), and only then Shops on Rahisisha.

## WHY IMPORTANT

On a phone the three stacked shop cards used to take a whole screen before the first product. If the order slips back, shoppers see shops before things to buy again.

## DANGER

If this fails, the home page may show shops first again, or one of the two sections may have been lost while moving.

## WHAT IT SOLVES

Real life: a later edit pastes the shops block above the products again. The test names the order that broke.

## SYSTEM DESIGN PRINCIPLE

Test the real source, one reason per test.

## SYSTEM DESIGN

Layer: test (plain node --test). Reads the real page as text, never changes any file.

## RULES

- One reason per test, each with a REAL LIFE comment.
  - Comments are stripped before matching, so a comment can not satisfy a test.

## WHY IT IS USED

Run by npm test in apps/web and by CI.

## PRACTICAL EXAMPLE

node --test tests/homeOrder.test.mjs

## DECISIONS

Order is checked by the position of each piece in the file, because the page is a server component and the project tests are plain node.

## WHERE USED

npm test and CI.

## TRADEOFFS

Gain: fast, no browser. Cost: checks the order in the code, not the pixels.

## HOW TO USE

cd apps/web && npm test. Example: node --test tests/homeOrder.test.mjs

## REUSE IN FUTURE PROJECTS

1. Salon app: check that services come before staff on the home page.
  2. Farm produce marketplace: check that produce comes before farms.
  Copy checklist: this file and the page path. No extra packages.

## WHEN A TEST FAILS

Read the test name as a sentence, find its REAL LIFE line, then open the home page and put the section back in the order named.

## EXPLAINED PIECE BY PIECE

src() reads a file without comment lines; at() gives the position of a piece; each test compares positions.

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
const code = src('src/app/(market)/page.js');
// WHAT THIS IS: the position of a piece of the page in the file; a bigger number means lower on the page.
const at = (piece) => {
  const i = code.indexOf(piece);
  assert.ok(i >= 0, `missing: ${piece}`);
  return i;
};

// REAL LIFE: the whole point, a shopper sees things to buy before the shops.
test('1. the Products section comes before the Shops on Rahisisha section', () => {
  assert.ok(at('<SectionHead title="Products" />') < at('<SectionHead title="Shops on Rahisisha" />'));
});

// REAL LIFE: search, filters and categories stay right under the hero, ahead of both lists.
test('2. hero, search, filters and categories come first, then products, then shops', () => {
  const order = ['<SellerHero />', '<SearchBar', '<ProductFilters', '<CategoryRow', '<SectionHead title="Products" />', '<SectionHead title="Shops on Rahisisha" />'].map(at);
  assert.deepEqual(order, [...order].sort((a, b) => a - b));
});

// REAL LIFE: Show more belongs to the products, so it must come before the shops start.
test('3. the sell band and Show more are inside the products part, before the shops', () => {
  const shops = at('<SectionHead title="Shops on Rahisisha" />');
  assert.ok(at('Have something to sell?') < shops);
  assert.ok(at('>Show more<') < shops);
});

// REAL LIFE: moving a block must not lose any part of it.
test('4. the shops block is complete: shop cards, Explore more shops, shown only when there are shops', () => {
  assert.match(code, /\{shops\.length > 0 && \(/);
  assert.match(code, /shops\.map\(\(s\) => <ShopCard key=\{s\.slug\} shop=\{s\} \/>\)/);
  assert.match(code, /href="\/shops"[^>]*>Explore more shops<\/Link>/);
});

// REAL LIFE: the products part still shows its two rows and the empty message.
test('5. the products block is complete: two rows, the empty message and Show more', () => {
  assert.match(code, /firstRow\.map/);
  assert.match(code, /secondRow\.map/);
  assert.match(code, /title="Nothing here yet"/);
  assert.match(code, /href="\/explore"[^>]*>Show more<\/Link>/);
});

// REAL LIFE: the page still reads the same three lists, so nothing goes blank after the move.
test('6. the page still reads products, categories, shops and towns', () => {
  for (const f of ['fetchMarketplaceProducts', 'fetchMarketplaceCategories', 'fetchMarketplaceShops', 'fetchMarketplaceShopTowns']) assert.ok(code.includes(f + '('), f);
});
```

WHAT THIS IS: reads a source file and drops comment lines, so only real code is matched.

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Read the test name as a sentence, find its REAL LIFE line, then open the home page and put the section back in the order named.

## If you only read this part

- **Why This File Exists:**   Proves the home page order you chose: hero, search and filters, categories, then Products (with the Have something to sell? band and Show more), and only then Shops on Rahisisha.
- **What It Solves:**   Real life: a later edit pastes the shops block above the products again. The test names the order that broke.
- **How To Use:**   cd apps/web && npm test. Example: node --test tests/homeOrder.test.mjs
