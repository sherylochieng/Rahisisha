# sellerHero.test.mjs

**FILE: apps/web/tests/sellerHero.test.mjs** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [tests/sellerHero.test.mjs](../../tests/sellerHero.test.mjs) : the code itself.
- [apps/web/docs/tests/sellerHero.test.md](sellerHero.test.md) : .. the guide for this file
- [apps/web/src/components/market/SellerHero.js](../../src/components/market/SellerHero.js) : .. the hero (read as text)
- [apps/web/src/lib/sellerHeroCopy.js](../../src/lib/sellerHeroCopy.js) : .. the words it must use
- [apps/web/src/app/(market)/page.js](../../src/app/%28market%29/page.js) : .. the home page that renders it (read as text)
- [apps/web/tests/sellerHeroCopy.test.mjs](../../tests/sellerHeroCopy.test.mjs) : .. checks the words themselves

## WHY THIS FILE EXISTS

Proves the new hero keeps the shape you chose: smaller, orange button, browse link under it, two orange phrases, no KES 300 card, and that the home page uses it while keeping every area below it.

## WHY IMPORTANT

You asked to change only the hero. This test fails if the hero grows again, if the price card comes back, or if another area of the home page is lost during an edit.

## DANGER

If this fails, owners may see a tall shouting hero again, or a shopper may lose the search, filters, shops or products on the home page.

## WHAT IT SOLVES

Real life: a later change puts the old hero back by copy and paste. The test names which rule broke.

## SYSTEM DESIGN PRINCIPLE

Test the real source, one reason per test.

## SYSTEM DESIGN

Layer: test (plain node --test). Reads the real files as text, never changes any file.

## RULES

- One reason per test, each with a REAL LIFE comment.
  - Comments are stripped before matching, so a comment can not satisfy a test.

## WHY IT IS USED

Run by npm test in apps/web and by CI.

## PRACTICAL EXAMPLE

node --test tests/sellerHero.test.mjs

## DECISIONS

Text checks (not rendering) because Next pages are server components and the project tests are plain node.

## WHERE USED

npm test and CI.

## TRADEOFFS

Gain: fast, no browser. Cost: checks the wiring and class names, not the pixels (you check those on the phone).

## HOW TO USE

cd apps/web && npm test. Example: node --test tests/sellerHero.test.mjs

## REUSE IN FUTURE PROJECTS

1. Salon app: the same wiring test for a salon hero and its home page.
  2. Farm produce marketplace: rename the words file.
  Copy checklist: this file, the component and page paths. No extra packages.

## WHEN A TEST FAILS

Read the test name as a sentence, find its REAL LIFE line, then open the file named in the message and restore the missing piece first.

## EXPLAINED PIECE BY PIECE

src() reads a file without comment lines; each test checks one rule of the hero or of the page.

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
const HERO = 'src/components/market/SellerHero.js';
const HOME = 'src/app/(market)/page.js';

// REAL LIFE: one place for the words, or the hero and the page can disagree.
test('1. the hero takes every word from SELLER_HERO and types none itself', () => {
  const code = src(HERO);
  assert.match(code, /from '\.\.\/\.\.\/lib\/sellerHeroCopy'/);
  for (const w of ['{lead}', '{accent}', '{intro}', '{offer}', '{cta.label}', '{browse.label}']) assert.ok(code.includes(w), w);
  assert.doesNotMatch(code, /Start selling|browse below|Get paid|Free registration/);
});

// REAL LIFE: you asked for the Start selling button to be orange.
test('2. the Start selling button is orange', () => {
  assert.match(src(HERO), /<Link href=\{cta\.href\} className="[^"]*bg-brand-orange[^"]*text-white/);
});

// REAL LIFE: you asked for or browse below to sit under the button.
test('3. the browse link comes straight after the button, inside the same block', () => {
  const code = src(HERO);
  const a = code.indexOf('{cta.label}');
  const b = code.indexOf('{browse.label}');
  assert.ok(a > 0 && b > a);
  assert.match(code, /sm:flex-col/);
});

// REAL LIFE: you asked to keep the mixed colours of the old hero.
test('4. two phrases are orange: the end of the headline and the offer line', () => {
  const code = src(HERO);
  assert.match(code, /<span className="text-brand-orange">\{accent\}<\/span>/);
  assert.match(code, /<span className="text-brand-orange">\{offer\}<\/span>/);
});

// REAL LIFE: you asked to reduce the size of the hero.
test('5. the hero is smaller than before: short padding and a smaller headline', () => {
  const code = src(HERO);
  assert.match(code, /py-3/);
  assert.doesNotMatch(code, /pt-5|pb-5|text-2xl|text-\[22px\]/);
});

// REAL LIFE: you asked to remove the KES 300 card.
test('6. the price card is gone from the hero and from the home page', () => {
  assert.doesNotMatch(src(HERO), /KES|See all prices/);
  assert.doesNotMatch(src(HOME), /KES 300|See all prices|Start selling from as low as/);
});

// REAL LIFE: the home page must use the new hero and no longer carry its own copy of the words.
test('7. the home page renders SellerHero and holds no old hero words', () => {
  const code = src(HOME);
  assert.match(code, /import SellerHero from '\.\.\/\.\.\/components\/market\/SellerHero'/);
  assert.match(code, /<SellerHero \/>/);
  assert.doesNotMatch(code, /Sell more\.|or browse below|No commission, you keep/);
});

// REAL LIFE: you said the areas below the hero are fine, so none may be lost.
test('8. every area below the hero is still on the home page', () => {
  const code = src(HOME);
  for (const piece of ['<SearchBar', '<ProductFilters', '<CategoryRow', 'Shops on Rahisisha', '<ShopCard', '<ProductCard', 'Have something to sell?', 'Explore more shops', 'Show more']) assert.ok(code.includes(piece), piece);
});

// REAL LIFE: the hero needs no state, so it must stay a server component and cost nothing to load.
test('9. the hero is a server component', () => {
  assert.doesNotMatch(readFileSync(new URL(`../${HERO}`, import.meta.url), 'utf8'), /'use client'/);
});

// REAL LIFE: the navbar above the hero must keep its links and the orange Become a seller button.
// (Week 31 Day 5: the title said untouched, but the phone layout of the navbar now changes in marketHeaderPhone.test.mjs, so this test only checks the words stay.)
test('10. the navbar still has its links and the Become a seller button', () => {
  const code = src('src/components/market/MarketHeader.js');
  assert.match(code, /Become a seller/);
  assert.match(code, /Explore products/);
});
```

WHAT THIS IS: reads a source file and drops comment lines, so only real code is matched.

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Read the test name as a sentence, find its REAL LIFE line, then open the file named in the message and restore the missing piece first.

## If you only read this part

- **Why This File Exists:**   Proves the new hero keeps the shape you chose: smaller, orange button, browse link under it, two orange phrases, no KES 300 card, and that the home page uses it while keeping every area below it.
- **What It Solves:**   Real life: a later change puts the old hero back by copy and paste. The test names which rule broke.
- **How To Use:**   cd apps/web && npm test. Example: node --test tests/sellerHero.test.mjs

## UPDATE (Week 31 Day 5, roomier phone navbar)

- Test 10 was renamed from "the navbar file is untouched by this change" to "the navbar still has its links and the Become a seller button". The check itself is unchanged (it still looks for the words Become a seller and Explore products). Reason: the navbar's phone layout now changes on purpose, and that layout is checked in [marketHeaderPhone.test](marketHeaderPhone.test.md).

Nothing else was removed from this guide by this update.
