# paymentsSearch.test.mjs

**FILE: apps/web/tests/paymentsSearch.test.mjs** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [tests/paymentsSearch.test.mjs](../../tests/paymentsSearch.test.mjs) : the code itself.
- [apps/web/docs/tests/paymentsSearch.test.md](paymentsSearch.test.md) : its own guide
- [apps/web/src/lib/paymentsView.js](../../src/lib/paymentsView.js) : tested
- [apps/web/src/components/owner/payments/PaymentsSearch.js](../../src/components/owner/payments/PaymentsSearch.js) : checked
- [apps/web/src/hooks/useSearchBoxUrl.js](../../src/hooks/useSearchBoxUrl.js) : checked
- [apps/web/src/app/(authed)/payments/page.js](../../src/app/%28authed%29/payments/page.js) : checked

## WHY THIS FILE EXISTS

Pins the search word and paid-day rules of the Payments page and that the box is wired to the shared pieces.

## WHY IMPORTANT

Real life: if Older payments forgets the search, Amina searches for Wanjiru, taps Older and suddenly sees everyone.

## DANGER

If this test is deleted or weakened, a broken report or search can reach an owner unnoticed: wrong totals, a lost filter or a message to the wrong number.

## WHAT IT SOLVES

Real life: if Older payments forgets the search, Amina searches for Wanjiru, taps Older and suddenly sees everyone.

## SYSTEM DESIGN PRINCIPLE

Functional core tests (pure functions need no browser); source-text wiring checks with comments removed so a comment cannot fake a pass.

## SYSTEM DESIGN

Layer: test. Flow: node --test -> [this file] -> pure lib functions or source text. In: nothing. Out: pass or fail. Must never: call the network, a database or the real clock.

## RULES

Plain node:test, imports end in .js, one real-life comment above every test.

## WHY IT IS USED

Runs in the web test suite (node --test "tests/*.test.mjs") before every commit.

## PRACTICAL EXAMPLE

cd apps/web ; node --test tests/paymentsSearch.test.mjs

## DECISIONS

Text checks for wiring instead of a browser test: fast, no installs, and they fail with a clear name.

## WHERE USED

Web test suite.

## TRADEOFFS

Gain: fast and exact. Cost: wiring checks read source text, so renaming a symbol means updating the test.

## HOW TO USE

cd apps/web ; node --test tests/paymentsSearch.test.mjs

THIS WHEN A TEST FAILS
  Read the test name as a sentence, find the REAL LIFE comment above it to see who is hurt, then fix the code (not the test) unless the rule really changed.

## REUSE IN FUTURE PROJECTS

1. A salon booking app: copy the structure to test its Takings report rules. 2. A school fee tracker: same for Fees reports. Change the imports and the expected words.

## WHEN SOMETHING GOES WRONG

A href test failing means a link lost q, from or to. A wiring test failing means the page or the box stopped using the shared piece.

## EXPLAINED PIECE BY PIECE

A small helper, then one test per rule, each with a REAL LIFE comment.

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parsePaymentsFilters, paymentsHref, paymentsQuery, waitingPath, filterSummary, waitingSummary, methodLabel, PAYMENTS_SEARCH_MAX } from '../src/lib/paymentsView.js';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
const code = (p) => readFileSync(new URL(p, import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\{\/\*[\s\S]*?\*\/\}/g, '');
```

WHAT THIS IS: a source file with its // and /* */ comments removed, so a word in a comment cannot fake a pass.

```js
test('parsePaymentsFilters trims, caps, validates and swaps', () => {
  assert.deepEqual(parsePaymentsFilters({ q: '  Wanjiru ', from: '2026-12-05', to: '2026-12-01' }), { q: 'Wanjiru', from: '2026-12-01', to: '2026-12-05' });
  assert.equal(parsePaymentsFilters({ q: 'x'.repeat(200) }).q.length, PAYMENTS_SEARCH_MAX);
  assert.deepEqual(parsePaymentsFilters({ from: '2026-02-31', to: 'abc' }), { q: '', from: null, to: null });
  assert.deepEqual(parsePaymentsFilters(undefined), { q: '', from: null, to: null });
});
// REAL LIFE: going to the next page or switching a chip must not lose what Amina searched for.
test('paymentsHref keeps the search and days', () => {
  assert.equal(paymentsHref({ view: 'orders', method: 'till', q: 'amina', from: '2026-12-01', to: '2026-12-05', explicit: true }), '/payments?view=orders&method=till&q=amina&from=2026-12-01&to=2026-12-05');
  assert.equal(paymentsHref({ view: 'waiting', q: 'amina', from: '2026-12-01' }), '/payments?view=waiting&q=amina');
});
// REAL LIFE: the word reaches the API encoded, so a space or & cannot break the address.
test('paymentsQuery and waitingPath encode the word', () => {
  assert.equal(paymentsQuery({ q: 'a&b', from: '2026-12-01', to: '2026-12-02' }), '?limit=50&q=a%26b&from=2026-12-01&to=2026-12-02');
  assert.match(waitingPath('a b'), /&q=a%20b$/);
  assert.doesNotMatch(waitingPath(), /q=/);
});
// REAL LIFE: the line under the search box says what was found and for how much.
test('filterSummary and waitingSummary', () => {
  assert.equal(filterSummary({ q: '', from: null, to: null }, { count: 3 }), '');
  assert.match(filterSummary({ q: 'amina', from: null, to: null }, { count: 1, totalCents: 100000 }), /^1 order found/);
  assert.equal(waitingSummary(0), 'No waiting orders found.');
  assert.equal(waitingSummary(2), '2 waiting orders found');
});
test('methodLabel', () => {
  assert.equal(methodLabel('stk'), 'M-Pesa prompt');
  assert.equal(methodLabel('all'), '');
  assert.equal(methodLabel('zz'), '');
});
// REAL LIFE: the search box must really use the shared pieces, not a private copy.
test('PaymentsSearch uses the shared SearchBox, the hook and THEME', () => {
  const s = code('../src/components/owner/payments/PaymentsSearch.js');
  assert.match(s, /SearchBox/);
  assert.match(s, /useSearchBoxUrl/);
  assert.match(s, /THEME\.field/);
  assert.match(s, /type="date"/);
});
// REAL LIFE: typing must not fire a request per letter.
test('useSearchBoxUrl waits before searching and replaces, not pushes', () => {
  const s = code('../src/hooks/useSearchBoxUrl.js');
  assert.match(s, /delayMs\s*=\s*350/);
  assert.match(s, /router\.replace/);
  assert.doesNotMatch(s, /router\.push/);
});
// REAL LIFE: the page must pass the filters to every link and to the API.
test('payments page reads the filters and passes them on', () => {
  const s = code('../src/app/(authed)/payments/page.js');
  assert.match(s, /parsePaymentsFilters/);
  assert.match(s, /waitingPath\(filters\.q\)/);
  assert.match(s, /PaymentsSearch/);
});
```

REAL LIFE: junk in the address never breaks the page, and a backwards range still works.

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

A href test failing means a link lost q, from or to. A wiring test failing means the page or the box stopped using the shared piece.

## If you only read this part

- **Why This File Exists:**   Pins the search word and paid-day rules of the Payments page and that the box is wired to the shared pieces.
- **What It Solves:**   Real life: if Older payments forgets the search, Amina searches for Wanjiru, taps Older and suddenly sees everyone.
- **How To Use:**   cd apps/web ; node --test tests/paymentsSearch.test.mjs THIS WHEN A TEST FAILS   Read the test name as a sentence, find the REAL LIFE comment above it to see who is hurt, then fix the code (not the test) unless the rule really changed.
