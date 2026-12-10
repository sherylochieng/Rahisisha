# reportsLayout.test.mjs

**FILE: apps/web/tests/reportsLayout.test.mjs** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [tests/reportsLayout.test.mjs](../../tests/reportsLayout.test.mjs) : the code itself.
- [apps/web/docs/tests/reportsLayout.test.md](reportsLayout.test.md) : its own guide
- [apps/web/src/app/(authed)/reports/payments/page.js](../../src/app/%28authed%29/reports/payments/page.js) : checked
- [apps/web/src/app/(authed)/reports/unpaid/page.js](../../src/app/%28authed%29/reports/unpaid/page.js) : checked
- [apps/web/src/app/(authed)/reports/sales/page.js](../../src/app/%28authed%29/reports/sales/page.js) : checked
- [apps/web/src/components/owner/reports/ReportPeriodBar.js](../../src/components/owner/reports/ReportPeriodBar.js) : checked
- [apps/web/src/lib/csvProxy.js](../../src/lib/csvProxy.js) : checked

## WHY THIS FILE EXISTS

Pins that the report pages are built from the shared pieces and never swallow an API error.

## WHY IMPORTANT

Real life: a hand-styled tile would make Reports look like another app; a swallowed error would show a calm zero.

## DANGER

If this test is deleted or weakened, a broken report or search can reach an owner unnoticed: wrong totals, a lost filter or a message to the wrong number.

## WHAT IT SOLVES

Real life: a hand-styled tile would make Reports look like another app; a swallowed error would show a calm zero.

## SYSTEM DESIGN PRINCIPLE

Functional core tests (pure functions need no browser); source-text wiring checks with comments removed so a comment cannot fake a pass.

## SYSTEM DESIGN

Layer: test. Flow: node --test -> [this file] -> pure lib functions or source text. In: nothing. Out: pass or fail. Must never: call the network, a database or the real clock.

## RULES

Plain node:test, imports end in .js, one real-life comment above every test.

## WHY IT IS USED

Runs in the web test suite (node --test "tests/*.test.mjs") before every commit.

## PRACTICAL EXAMPLE

cd apps/web ; node --test tests/reportsLayout.test.mjs

## DECISIONS

Text checks for wiring instead of a browser test: fast, no installs, and they fail with a clear name.

## WHERE USED

Web test suite.

## TRADEOFFS

Gain: fast and exact. Cost: wiring checks read source text, so renaming a symbol means updating the test.

## HOW TO USE

cd apps/web ; node --test tests/reportsLayout.test.mjs

THIS WHEN A TEST FAILS
  Read the test name as a sentence, find the REAL LIFE comment above it to see who is hurt, then fix the code (not the test) unless the rule really changed.

## REUSE IN FUTURE PROJECTS

1. A salon booking app: copy the structure to test its Takings report rules. 2. A school fee tracker: same for Fees reports. Change the imports and the expected words.

## WHEN SOMETHING GOES WRONG

Read the failing name: it says which page lost which shared piece. Restore the import and the use.

## EXPLAINED PIECE BY PIECE

A small helper, then one test per rule, each with a REAL LIFE comment.

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
const code = (p) => readFileSync(new URL(p, import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\{\/\*[\s\S]*?\*\/\}/g, '');
const pages = ['payments', 'unpaid', 'sales'].map((k) => [k, code(`../src/app/(authed)/reports/${k}/page.js`)]);
```

WHAT THIS IS: a source file with its comments removed, so a word in a comment cannot fake a pass.

```js
test('every report page uses PageHeader, ReportTiles and serverGet', () => {
  for (const [k, s] of pages) {
    assert.match(s, /PageHeader/, k);
    assert.match(s, /ReportTiles/, k);
    assert.match(s, /serverGet/, k);
  }
});
// REAL LIFE: a failing API must show the error page, never a calm zero.
test('report pages never swallow an API error', () => {
  for (const [k, s] of pages) assert.doesNotMatch(s, /catch\s*\(/, k);
});
// REAL LIFE: the period bar is shared by the two date-based reports.
test('payments and sales use ReportPeriodBar; unpaid does not', () => {
  assert.match(pages[0][1], /ReportPeriodBar/);
  assert.match(pages[2][1], /ReportPeriodBar/);
  assert.doesNotMatch(pages[1][1], /ReportPeriodBar/);
});
// REAL LIFE: the pills are the shared FilterPills, tiles are the shared StatTile.
test('components draw with the shared pieces', () => {
  assert.match(code('../src/components/owner/reports/ReportPeriodBar.js'), /FilterPills/);
  assert.match(code('../src/components/owner/reports/ReportTiles.js'), /StatTile/);
  assert.match(code('../src/components/owner/reports/UnpaidRows.js'), /THEME\.card/);
});
// REAL LIFE: the reminder opens the owner's own WhatsApp; the page never sends anything.
test('reminder is a link the owner sends', () => {
  const s = code('../src/components/owner/reports/UnpaidRows.js');
  assert.match(s, /reminderHref/);
  assert.match(s, /rel="noopener noreferrer"/);
  assert.doesNotMatch(s, /fetch\(/);
});
// REAL LIFE: the download goes through the server so the login cookie never reaches the browser.
test('csv routes use csvProxy', () => {
  for (const k of ['payments', 'unpaid']) assert.match(code(`../src/app/(authed)/reports/${k}/csv/route.js`), /csvProxy/);
  assert.match(code('../src/lib/csvProxy.js'), /Cookie: `token=\$\{token\}`/);
  assert.match(code('../src/lib/csvProxy.js'), /res.status === 400/);
  assert.match(code('../src/lib/csvProxy.js'), /res.status === 401/);
});
// REAL LIFE: the hub shows three new report cards.
test('hub page still draws every REPORTS_HUB entry', () => {
  assert.match(code('../src/app/(authed)/reports/page.js'), /REPORTS_HUB\.map/);
});
```

REAL LIFE: every report starts the same way, so the app feels like one app.

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Read the failing name: it says which page lost which shared piece. Restore the import and the use.

## If you only read this part

- **Why This File Exists:**   Pins that the report pages are built from the shared pieces and never swallow an API error.
- **What It Solves:**   Real life: a hand-styled tile would make Reports look like another app; a swallowed error would show a calm zero.
- **How To Use:**   cd apps/web ; node --test tests/reportsLayout.test.mjs THIS WHEN A TEST FAILS   Read the test name as a sentence, find the REAL LIFE comment above it to see who is hurt, then fix the code (not the test) unless the rule really changed.
