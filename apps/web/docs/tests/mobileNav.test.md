# mobileNav.test.mjs

**FILE: apps/web/tests/mobileNav.test.mjs** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [tests/mobileNav.test.mjs](../../tests/mobileNav.test.mjs) : the code itself.
- [apps/web/docs/tests/mobileNav.test.md](mobileNav.test.md) : .. the guide for this file
- [apps/web/src/lib/mobileNav.js](../../src/lib/mobileNav.js) : .. what this test checks (read or imported)
- [apps/web/tests/navGroups.test.mjs](../../tests/navGroups.test.mjs) : .. neighbouring menu tests

## WHY THIS FILE EXISTS

The phone bar and More sheet never lose or repeat a page.

## WHY IMPORTANT

These pieces only help owners if they stay correct. A page owners cannot reach on their phone.

## DANGER

If this test is removed or weakened, a page owners cannot reach on their phone. You would find out from an owner, not from a failing test.

## WHAT IT SOLVES

Real life: A page owners cannot reach on their phone.

## SYSTEM DESIGN PRINCIPLE

Test the real source, not a copy; one reason per test; fail with the name of the page or row that broke.

## SYSTEM DESIGN

Layer: test (plain node --test, no browser).
  Flow: test -> reads or imports the real file -> asserts.
  In: source files. Out: pass or fail. Never changes any file.

## RULES

- Imports end in .js.
  - Comments are stripped before text checks so commented-out code does not count.
  - Each test has a REAL LIFE line.

## WHY IT IS USED

Runs in npm test and before every push.

## PRACTICAL EXAMPLE

node --test tests/mobileNav.test.mjs

## DECISIONS

Text-based checks for wiring (no browser needed); pure-function checks for rules.

## WHERE USED

npm test in apps/web.

## TRADEOFFS

Fast and simple; cannot see real pixels (the build and a phone check do that).

## HOW TO USE

Run node --test tests/mobileNav.test.mjs from apps/web.

## REUSE IN FUTURE PROJECTS

1. Salon app: copy, point at its own menu or pages.
  2. School fee tracker: same.
  Copy checklist: this file + the lib it checks; first run: node --test tests/mobileNav.test.mjs. Rahisisha-specific: the page names. General: the checks.

## WHEN SOMETHING GOES WRONG

Read the test name as a sentence, open the file named in RELATED FILES, fix the source (not the test) unless the change was intended.

## EXPLAINED PIECE BY PIECE

Each test is a numbered rule with a REAL LIFE line saying who is hurt if it fails.

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BAR_HREFS, barItems, moreGroups, barActiveHref, isMoreActive } from '../src/lib/mobileNav.js';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
const sidebar = readFileSync(new URL('../src/components/owner/Sidebar.js', import.meta.url), 'utf8');
const items = [...sidebar.matchAll(/\{\s*label:\s*'([^']+)',\s*href:\s*'([^']+)',\s*ready:\s*(true|false)(?:,\s*icon:\s*'(\w+)')?\s*\}/g)]
  .map((m) => ({ label: m[1], href: m[2], ready: m[3] === 'true', icon: m[4] }));
```

WHAT THIS IS: the real menu list, read out of Sidebar.js as text.

```js
test('1. the bar has Overview, Orders, Products, Payments in order', () => {
  assert.deepEqual(BAR_HREFS, ['/dashboard', '/orders', '/products', '/payments']);
  assert.deepEqual(barItems(items).map((i) => i.label), ['Overview', 'Orders', 'Products', 'Payments']);
});
```

REAL LIFE: a missing tab leaves a hole in the bar.

```js
test('2. every ready page is on the bar or in More, never both', () => {
  const more = moreGroups(items).flatMap((g) => g.items.map((i) => i.href));
  for (const i of items.filter((x) => x.ready)) {
    const onBar = BAR_HREFS.includes(i.href);
    const inMore = more.includes(i.href);
    assert.ok(onBar !== inMore, `${i.href} bar=${onBar} more=${inMore}`);
  }
});
```

REAL LIFE: a page on the bar AND in More confuses owners; a page in neither cannot be found.

```js
test('3. Today and Settings are in More', () => {
  const more = moreGroups(items).flatMap((g) => g.items.map((i) => i.href));
  assert.ok(more.includes('/today'));
  assert.ok(more.includes('/settings'));
});
```

REAL LIFE: Today moved off the bar; it must still be one tap away.

```js
test('4. bad input gives empty lists', () => {
  assert.deepEqual(barItems(null), []);
  assert.deepEqual(moreGroups(undefined), []);
});
```

REAL LIFE: bad input must not crash the layout.

```js
test('5. the lit tab follows the page', () => {
  assert.equal(barActiveHref('/orders/12', items), '/orders');
  assert.equal(barActiveHref('/reports/interest', items), null);
  assert.equal(barActiveHref('/today', items), null);
});
```

REAL LIFE: the right tab is lit; Interest must not light a bar tab.

```js
test('6. More is lit for pages inside it only', () => {
  assert.equal(isMoreActive('/reports/interest', items), true);
  assert.equal(isMoreActive('/settings', items), true);
  assert.equal(isMoreActive('/orders', items), false);
  assert.equal(isMoreActive('/unknown', items), false);
});
```

REAL LIFE: More is lit when you are on a page that lives inside it.

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Read the test name as a sentence, open the file named in RELATED FILES, fix the source (not the test) unless the change was intended.

## If you only read this part

- **Why This File Exists:**   The phone bar and More sheet never lose or repeat a page.
- **What It Solves:**   Real life: A page owners cannot reach on their phone.
- **How To Use:**   Run node --test tests/mobileNav.test.mjs from apps/web.
