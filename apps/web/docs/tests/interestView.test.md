# interestView.test.mjs

**FILE: apps/web/tests/interestView.test.mjs** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [tests/interestView.test.mjs](../../tests/interestView.test.mjs) : the code itself.
- [apps/web/docs/tests/interestView.test.md](interestView.test.md) : .. its own guide
- [apps/web/src/lib/interestView.js](../../src/lib/interestView.js) : .. the file under test
- [apps/web/src/lib/reportsView.js](../../src/lib/reportsView.js) : .. rangeLine, reused by the view

## WHY THIS FILE EXISTS

Pins how the API numbers become tiles, the 100-visitors line, day rows and product rows.

## WHY IMPORTANT

Real life: a wrong percentage tells the owner her shop does better or worse than it does; a NaN would break the page.

## DANGER

If this test is deleted or weakened, a broken counting or report rule can reach an owner unnoticed. a wrong percentage tells the owner her shop does better or worse than it does; a NaN would break the page.

## WHAT IT SOLVES

Real life: a wrong percentage tells the owner her shop does better or worse than it does; a NaN would break the page.

## SYSTEM DESIGN PRINCIPLE

Functional core tests (pure functions need no browser); source-text wiring checks with comments removed so a comment cannot fake a pass.

## SYSTEM DESIGN

Layer: test. Flow: node --test -> [this file] -> pure lib functions or source text. In: nothing. Out: pass or fail. Must never: call the network, a database or the real clock.

## RULES

Plain node:test, imports end in .js, one REAL LIFE comment above every test, a WHAT THIS IS comment above every helper.

## WHY IT IS USED

Runs in the web suite (node --test "tests/*.test.mjs") before every commit.

## PRACTICAL EXAMPLE

cd apps/web ; node --test tests/interestView.test.mjs

## DECISIONS

Text checks for wiring instead of a browser test: fast, no installs, and they fail with a clear name.

## WHERE USED

Web test suite.

## TRADEOFFS

Gain: fast and exact. Cost: wiring checks read source text, so renaming a symbol means updating the test.

## HOW TO USE

cd apps/web ; node --test tests/interestView.test.mjs

THIS WHEN A TEST FAILS
  Read the test name as a sentence, find the REAL LIFE comment above it to see who is hurt, then fix the code (not the test) unless the rule really changed. Urgent when it is about wrong numbers or a lost button; calm when it is about wording.

## REUSE IN FUTURE PROJECTS

1. Salon booking app: copy the structure to test its page-view counting. 2. School fee tracker: same for its Fees report. Change the imports and the expected words. First test to run: cd apps/web ; node --test tests/interestView.test.mjs

## WHEN SOMETHING GOES WRONG

Read the failing name: it says which rule broke. Fix the code, or if the rule truly changed, change the test and its REAL LIFE line together.

## EXPLAINED PIECE BY PIECE

A small helper (if any), then one test per rule, each with a REAL LIFE comment.

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import test from 'node:test';
import assert from 'node:assert/strict';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
import { interestReportView, interestOverviewTiles, outOf100, INTEREST_OVERVIEW_PATH } from '../src/lib/interestView.js';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
const DATA = {
  range: { period: 'this_week', from: '2026-12-04', to: '2026-12-10' },
  totals: { visits: 200, whatsappTaps: 18, callTaps: 12, productViews: 60, orders: 9 },
  byDay: [
    { day: '2026-12-10', visits: 80, whatsappTaps: 10, callTaps: 4, productViews: 20, orders: 5 },
    { day: '2026-12-09', visits: 40, whatsappTaps: 1, callTaps: 1, productViews: 5, orders: 0 },
  ],
  topProducts: [
    { productId: 'p1', name: 'Black heels', taps: 8, views: 30 },
    { productId: 'p2', name: 'Zulu hat', taps: 1, views: 3 },
  ],
};
```

WHAT THIS IS: a realistic answer from GET /v1/reports/interest (200 visits, 18 WhatsApp taps, 12 calls, 9 orders).

```js
test('1. four tiles show visits, WhatsApp taps, calls and orders', () => {
  const v = interestReportView(DATA);
  assert.deepEqual(v.tiles.map((t) => [t.label, t.value]), [['Visits', '200'], ['WhatsApp taps', '18'], ['Calls', '12'], ['Orders', '9']]);
  assert.equal(v.empty, false);
});
```

REAL LIFE: the owner reads these four tiles first; a wrong number here is a wrong decision.

```js
test('2. the funnel says how many of every 100 visitors contacted and ordered', () => {
  const v = interestReportView(DATA);
  assert.deepEqual(v.funnel.map((f) => [f.key, f.percent]), [['contacted', 15], ['ordered', 5]]);
  assert.equal(v.funnelLine, 'Out of every 100 visitors, 15 contacted you and 5 ordered.');
});
```

REAL LIFE: 30 contacts and 9 orders out of 200 visits is 15 and 5 out of every 100.

```js
test('3. no visits means no funnel and no division by zero', () => {
  const v = interestReportView({ totals: { visits: 0, whatsappTaps: 3 } });
  assert.deepEqual(v.funnel, []);
  assert.equal(v.funnelLine, '');
  assert.equal(outOf100(5, 0), null);
});
```

REAL LIFE: a shop nobody visited yet must show no percentage, never NaN.

```js
test('4. percentages are whole numbers and never above 100', () => {
  assert.equal(outOf100(150, 100), 100);
  assert.equal(outOf100(1, 3), 33);
  assert.equal(outOf100(-4, 10), 0);
});
```

REAL LIFE: one visitor can tap twice, so taps may exceed visits; the page must never say 150 out of 100.

```js
test('5. day rows keep the API order and read in plain words', () => {
  const v = interestReportView(DATA);
  assert.equal(v.dayRows.length, 2);
  assert.equal(v.dayRows[0].amount, '80 visits');
  assert.equal(v.dayRows[0].orders, '10 WhatsApp taps, 4 calls, 5 orders');
  assert.equal(v.dayRows[1].orders, '1 WhatsApp tap, 1 call, 0 orders');
  assert.equal(v.dayRows[0].percent, 100);
  assert.equal(v.dayRows[1].percent, 50);
});
```

REAL LIFE: a day row tells the owner which day the link was shared.

```js
test('6. top products show taps and views with a bar', () => {
  const v = interestReportView(DATA);
  assert.equal(v.topRows[0].label, 'Black heels');
  assert.equal(v.topRows[0].amount, '8 taps');
  assert.equal(v.topRows[0].orders, '30 views');
  assert.equal(v.topRows[0].percent, 100);
  assert.equal(v.topRows[1].amount, '1 tap');
  assert.equal(v.topRows[1].percent, 13);
});
```

REAL LIFE: "Most asked about" shows taps first and views second, with the singular for one.

```js
test('7. missing or damaged data gives zeros and never throws', () => {
  for (const bad of [undefined, null, 'x', {}, { totals: 5, byDay: 'x', topProducts: {} }]) {
    const v = interestReportView(bad);
    assert.equal(v.empty, true);
    assert.deepEqual(v.tiles.map((t) => t.value), ['0', '0', '0', '0']);
    assert.deepEqual(v.dayRows, []);
    assert.deepEqual(v.topRows, []);
  }
});
```

REAL LIFE: an older API, a failed request or damaged data must give calm zeros, not a crash.

```js
test('8. empty is false when any count is above zero', () => {
  assert.equal(interestReportView({ totals: { productViews: 1 } }).empty, false);
  assert.equal(interestReportView({ totals: { orders: 1 } }).empty, false);
});
```

REAL LIFE: only product views, no visits (an older link) is still activity, so the page must not say "nothing counted".

```js
test('9. the range text names the days', () => {
  assert.match(interestReportView(DATA).rangeText, /2026/);
  assert.equal(interestReportView({}).rangeText, '');
});
```

REAL LIFE: the date line under the title tells the owner which days the numbers cover.

```js
test('10. Overview tiles link to the report and hide when there is no data', () => {
  const tiles = interestOverviewTiles(DATA);
  assert.equal(tiles.length, 4);
  for (const t of tiles) assert.equal(t.href, '/reports/interest?period=this_week');
  assert.equal(interestOverviewTiles(null), null);
  assert.equal(interestOverviewTiles({}), null);
  assert.equal(INTEREST_OVERVIEW_PATH, '/reports/interest?period=this_week');
});
```

REAL LIFE: Overview shows this week's four tiles, each opening the full report; if the request failed it shows nothing, not zeros.

```js
test('11. a small row keeps a visible sliver of bar (at least 3 percent)', () => {
  const v = interestReportView({ totals: { visits: 201 }, byDay: [{ day: '2026-12-10', visits: 200 }, { day: '2026-12-09', visits: 1 }, { day: '2026-12-08', visits: 0 }] });
  assert.deepEqual(v.dayRows.map((r) => r.percent), [100, 3, 0]);
});
```

REAL LIFE: a day with 1 visit next to a day with 200 must still show a small sliver, or it looks like nothing happened.

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Read the failing name: it says which rule broke. Fix the code, or if the rule truly changed, change the test and its REAL LIFE line together.

## If you only read this part

- **Why This File Exists:**   Pins how the API numbers become tiles, the 100-visitors line, day rows and product rows.
- **What It Solves:**   Real life: a wrong percentage tells the owner her shop does better or worse than it does; a NaN would break the page.
- **How To Use:**   cd apps/web ; node --test tests/interestView.test.mjs THIS WHEN A TEST FAILS   Read the test name as a sentence, find the REAL LIFE comment above it to see who is hurt, then fix the code (not the test) unless the rule really changed. Urgent when it is about wrong numbers or a lost button; calm when it is about wording.
