# sellerHeroCopy.test.mjs

**FILE: apps/web/tests/sellerHeroCopy.test.mjs** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [tests/sellerHeroCopy.test.mjs](../../tests/sellerHeroCopy.test.mjs) : the code itself.
- [apps/web/docs/tests/sellerHeroCopy.test.md](sellerHeroCopy.test.md) : .. the guide for this file
- [apps/web/src/lib/sellerHeroCopy.js](../../src/lib/sellerHeroCopy.js) : .. the words and links checked here
- [apps/web/src/components/market/SellerHero.js](../../src/components/market/SellerHero.js) : .. draws them
- [apps/web/tests/sellerHero.test.mjs](../../tests/sellerHero.test.mjs) : .. checks the layout that shows them

## WHY THIS FILE EXISTS

Proves the words of the seller hero are complete, say only what is true today (free registration, no commission claim, no price) and cannot be edited while the site runs.

## WHY IMPORTANT

Commission on marketplace purchases is planned. An owner who registers because the hero said No commission would feel misled later. This test stops that wording from coming back by accident.

## DANGER

If this fails, the home page may promise something that is not true, or show a button that goes nowhere.

## WHAT IT SOLVES

Real life: a helper edits the hero at night and pastes the old line No commission, you keep all your money. The test fails the next morning, before any owner reads it.

## SYSTEM DESIGN PRINCIPLE

Test the single source of truth once, so every place that draws it is covered.

## SYSTEM DESIGN

Layer: test (plain node --test). Imports the real words file and reads values only.

## RULES

- One reason per test, each with a REAL LIFE comment.
  - The words are checked as data, the layout is checked in sellerHero.test.mjs.

## WHY IT IS USED

Run by npm test in apps/web and by CI.

## PRACTICAL EXAMPLE

node --test tests/sellerHeroCopy.test.mjs

## DECISIONS

A word test apart from the layout test (separation of concerns): when you change the offer line you only touch this one.

## WHERE USED

npm test and CI.

## TRADEOFFS

Gain: wording mistakes caught in seconds. Cost: when you really do add commission, you must update test 3 on purpose (that is the point).

## HOW TO USE

cd apps/web && npm test. Example: node --test tests/sellerHeroCopy.test.mjs

## REUSE IN FUTURE PROJECTS

1. Salon app: the same checks on a salon hero (no price promise before prices exist).
  2. School fee tracker: check that the hero never names a fee that is not set.
  Copy checklist: this file, the words file. No extra packages.

## WHEN A TEST FAILS

Read the test name as a sentence, find its REAL LIFE line, then open src/lib/sellerHeroCopy.js and fix the word it names.

## EXPLAINED PIECE BY PIECE

Each test reads SELLER_HERO and checks one rule about its words.

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import test from 'node:test';
import assert from 'node:assert/strict';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
import { SELLER_HERO } from '../src/lib/sellerHeroCopy.js';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
const TEXTS = [SELLER_HERO.lead, SELLER_HERO.accent, SELLER_HERO.intro, SELLER_HERO.offer, SELLER_HERO.cta.label, SELLER_HERO.browse.label];
```

WHAT THIS IS: every text field the hero shows, in one list, so the tests can loop over them.

```js
test('1. every word of the hero is filled in', () => {
  for (const t of TEXTS) assert.equal(typeof t, 'string'), assert.ok(t.trim().length > 0);
});
```

REAL LIFE: an empty word would leave a blank gap in the hero that every visitor sees.

```js
test('2. the button says Start selling for free now and opens the Become a seller page', () => {
  assert.equal(SELLER_HERO.cta.label, 'Start selling for free now');
  assert.equal(SELLER_HERO.cta.href, '/sell');
});
```

REAL LIFE: you asked for the button to say Start selling for free now.

```js
test('3. the browse link says or browse below and opens Explore products', () => {
  assert.equal(SELLER_HERO.browse.label, 'or browse below');
  assert.equal(SELLER_HERO.browse.href, '/explore');
});
```

REAL LIFE: shoppers who only want to look must have a way to the shops.

```js
test('4. the offer line says free registration until further notice', () => {
  assert.match(SELLER_HERO.offer, /free registration/i);
  assert.match(SELLER_HERO.offer, /until further notice/i);
});
```

REAL LIFE: registration is free until further notice, and the hero says so in those words.

```js
test('5. no word of the hero promises anything about commission', () => {
  for (const t of TEXTS) assert.doesNotMatch(t, /commission/i);
});
```

REAL LIFE: commission on marketplace purchases is planned, so the hero must not promise no commission.

```js
test('6. no word of the hero shows a price', () => {
  for (const t of TEXTS) assert.doesNotMatch(t, /KES|ksh|\d{3}/i);
});
```

REAL LIFE: the KES 300 price card was removed, plans and prices live on the Become a seller page.

```js
test('7. the intro uses the full brand name Rahisisha Biashara', () => {
  assert.match(SELLER_HERO.intro, /Rahisisha Biashara/);
});
```

REAL LIFE: the brand name is Rahisisha Biashara, not just Rahisisha.

```js
test('8. both links stay inside the site', () => {
  assert.match(SELLER_HERO.cta.href, /^\//);
  assert.match(SELLER_HERO.browse.href, /^\//);
});
```

REAL LIFE: a link that leaves the site would take an owner away from signing up.

```js
test('9. the words are frozen, also the inner button and link objects', () => {
  assert.ok(Object.isFrozen(SELLER_HERO));
  assert.ok(Object.isFrozen(SELLER_HERO.cta));
  assert.ok(Object.isFrozen(SELLER_HERO.browse));
  assert.throws(() => { SELLER_HERO.offer = 'x'; }, TypeError);
});
```

REAL LIFE: no other file may change a word while the site runs.

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Read the test name as a sentence, find its REAL LIFE line, then open src/lib/sellerHeroCopy.js and fix the word it names.

## If you only read this part

- **Why This File Exists:**   Proves the words of the seller hero are complete, say only what is true today (free registration, no commission claim, no price) and cannot be edited while the site runs.
- **What It Solves:**   Real life: a helper edits the hero at night and pastes the old line No commission, you keep all your money. The test fails the next morning, before any owner reads it.
- **How To Use:**   cd apps/web && npm test. Example: node --test tests/sellerHeroCopy.test.mjs
