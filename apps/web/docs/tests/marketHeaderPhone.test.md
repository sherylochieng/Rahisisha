# marketHeaderPhone.test.mjs

**FILE: apps/web/tests/marketHeaderPhone.test.mjs** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [tests/marketHeaderPhone.test.mjs](../../tests/marketHeaderPhone.test.mjs) : the code itself.
- [apps/web/docs/tests/marketHeaderPhone.test.md](marketHeaderPhone.test.md) : .. the guide for this file
- [apps/web/src/components/market/MarketHeader.js](../../src/components/market/MarketHeader.js) : .. the navbar (read as text)
- [apps/web/src/components/market/BagButton.js](../../src/components/market/BagButton.js) : .. the bag whose tap area grew (read as text)
- [apps/web/tests/sellerHero.test.mjs](../../tests/sellerHero.test.mjs) : .. checks the hero right under the navbar

## WHY THIS FILE EXISTS

Proves the new phone navbar layout you chose (option A with the bag beside Login): row 1 holds the brand and the orange Become a seller button, row 2 holds Explore products, Explore shops, the bag and Login. It also proves the computer layout did not change.

## WHY IMPORTANT

The navbar is on every marketplace page and is the sticky door for owners who pay for plans. A bad edit could hide the Become a seller button on phones or make the bag disappear.

## DANGER

If this fails, phone shoppers may lose the bag or Login, owners may lose the orange button, or the row may be crowded again.

## WHAT IT SOLVES

Real life: a later change puts Login back on row 1 of the phone. The test names the rule that broke.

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

node --test tests/marketHeaderPhone.test.mjs

## DECISIONS

Text checks (not rendering) because the header is a client component and the project tests are plain node.

## WHERE USED

npm test and CI.

## TRADEOFFS

Gain: fast, no browser. Cost: checks class names and order, not pixels (you check those on the phone).

## HOW TO USE

cd apps/web && npm test. Example: node --test tests/marketHeaderPhone.test.mjs

## REUSE IN FUTURE PROJECTS

1. Salon app: the same checks for a salon header with a Book now button.
  2. School fee tracker: check the Pay fees button stays visible on phones.
  Copy checklist: this file and the header path. No extra packages.

## WHEN A TEST FAILS

Read the test name as a sentence, find its REAL LIFE line, then open MarketHeader.js and restore the missing piece first.

## EXPLAINED PIECE BY PIECE

src() reads a file without comment lines; each test checks one rule of the header.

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
const HEADER = 'src/components/market/MarketHeader.js';
const BAG = 'src/components/market/BagButton.js';

// WHAT THIS IS: the code of the header, split at the start of the phone row, so tests can talk about "row 1" and "row 2".
const rows = () => {
  const code = src(HEADER);
  // Start row 2 at the opening <div of the phone row (the one whose class holds md:hidden), so its own classes belong to row 2.
  const i = code.lastIndexOf('<div', code.indexOf('md:hidden'));
  return { code, row1: code.slice(0, i), row2: code.slice(i) };
};

// REAL LIFE: owners must be able to open the Become a seller page from the navbar on a phone.
test('1. the Become a seller button is on row 1 and is not hidden on a phone', () => {
  const { row1 } = rows();
  const m = row1.match(/<Link href="\/sell" className="([^"]*)">Become a seller<\/Link>/);
  assert.ok(m, 'button missing from row 1');
  assert.doesNotMatch(m[1], /\bhidden\b/);
  assert.match(m[1], /bg-brand-orange/);
});

// REAL LIFE: on a computer the bag and Login stay on the top row, as before.
test('2. on a computer the bag and Login stay on row 1, shown only from md up', () => {
  const { row1 } = rows();
  assert.match(row1, /<div className="hidden items-center gap-3 md:flex">\{bagAndLogin\}<\/div>/);
});

// REAL LIFE: this is the change you asked for, links then bag then Login on the second row of the phone.
test('3. on a phone row 2 holds the links, then the bag and Login, spread evenly, and is hidden from md up', () => {
  const { row2 } = rows();
  const a = row2.indexOf('Explore products');
  const b = row2.indexOf('Explore shops');
  const c = row2.indexOf('{bagAndLogin}');
  assert.ok(a > 0 && b > a && c > b, 'order must be products, shops, then the bag and Login');
  assert.match(row2, /justify-between/);
  assert.doesNotMatch(row2, /ml-auto/);
});

// REAL LIFE: written once, so the bag and Login can never differ between phone and computer.
test('4. the bag and Login are written once and drawn twice', () => {
  const code = src(HEADER);
  assert.equal(code.split('{bagAndLogin}').length - 1, 2);
  assert.equal(code.split('<BagButton />').length - 1, 1);
  assert.equal(code.split('>Login</Link>').length - 1, 1);
});

// REAL LIFE: Login must still lead to the login page and the bag to its own button.
test('5. Login goes to /login', () => {
  assert.match(src(HEADER), /<Link href="\/login"[^>]*>Login<\/Link>/);
});

// REAL LIFE: the two links next to the brand on a computer did not change.
test('6. the computer links are unchanged: Explore products and Explore shops next to the brand', () => {
  const { row1 } = rows();
  assert.match(row1, /className="hidden items-center gap-5 md:flex"/);
  assert.match(row1, /href="\/explore"[\s\S]*Explore products[\s\S]*href="\/shops"[\s\S]*Explore shops/);
});

// REAL LIFE: the compact search that appears after scrolling is still there.
test('7. the compact search and category chips after scrolling are still there', () => {
  const code = src(HEADER);
  assert.match(code, /scrolled && \(/);
  assert.match(code, /<SearchBar categories=\{categories\} size="sm" \/>/);
});

// REAL LIFE: a thumb must hit the bag on the thin second row.
test('8. the bag has a larger invisible tap area on a phone, switched off from md up', () => {
  const code = src(BAG);
  assert.match(code, /after:absolute after:-inset-1/);
  assert.match(code, /md:after:hidden/);
  assert.match(code, /h-8 w-8/);
});

// REAL LIFE: the two row-2 links must still open the right pages.
test('9. the phone links open Explore products and Explore shops', () => {
  const { row2 } = rows();
  assert.match(row2, /href="\/explore"/);
  assert.match(row2, /href="\/shops"/);
});

// REAL LIFE: you asked for the lower buttons to be spread evenly, so all four items must be direct children of one justify-between row.
test('10. the four row 2 items share one row with equal gaps: the nav adds no box of its own', () => {
  const { row2 } = rows();
  assert.match(row2, /<div className="mx-auto flex max-w-5xl items-center justify-between px-4 pb-1\.5 md:hidden">/);
  assert.match(row2, /<nav aria-label="Marketplace" className="contents">/);
  assert.doesNotMatch(row2, /<div className="ml-auto/);
});
```

WHAT THIS IS: reads a source file and drops comment lines, so only real code is matched.

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Read the test name as a sentence, find its REAL LIFE line, then open MarketHeader.js and restore the missing piece first.

## If you only read this part

- **Why This File Exists:**   Proves the new phone navbar layout you chose (option A with the bag beside Login): row 1 holds the brand and the orange Become a seller button, row 2 holds Explore products, Explore shops, the bag and Login. It also proves the computer layout did not change.
- **What It Solves:**   Real life: a later change puts Login back on row 1 of the phone. The test names the rule that broke.
- **How To Use:**   cd apps/web && npm test. Example: node --test tests/marketHeaderPhone.test.mjs
