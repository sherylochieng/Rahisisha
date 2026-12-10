# batch4Layout.test.mjs

**FILE: apps/web/tests/batch4Layout.test.mjs** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [tests/batch4Layout.test.mjs](../../tests/batch4Layout.test.mjs) : the code itself.
- [apps/web/docs/tests/batch4Layout.test.md](batch4Layout.test.md) : .. the guide for this file
- [apps/web/src/app/(authed)/layout.js](../../src/app/%28authed%29/layout.js) : and the Batch 4 components  .. what this test checks (read or imported)
- [apps/web/tests/navGroups.test.mjs](../../tests/navGroups.test.mjs) : .. neighbouring menu tests

## WHY THIS FILE EXISTS

The bar, intro card, Settings and Log out are wired together.

## WHY IMPORTANT

These pieces only help owners if they stay correct. The phone bar vanishes or owners cannot log out.

## DANGER

If this test is removed or weakened, the phone bar vanishes or owners cannot log out. You would find out from an owner, not from a failing test.

## WHAT IT SOLVES

Real life: The phone bar vanishes or owners cannot log out.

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

node --test tests/batch4Layout.test.mjs

## DECISIONS

Text-based checks for wiring (no browser needed); pure-function checks for rules.

## WHERE USED

npm test in apps/web.

## TRADEOFFS

Fast and simple; cannot see real pixels (the build and a phone check do that).

## HOW TO USE

Run node --test tests/batch4Layout.test.mjs from apps/web.

## REUSE IN FUTURE PROJECTS

1. Salon app: copy, point at its own menu or pages.
  2. School fee tracker: same.
  Copy checklist: this file + the lib it checks; first run: node --test tests/batch4Layout.test.mjs. Rahisisha-specific: the page names. General: the checks.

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
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
const src = (p) =>
  readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')
    .replace(/\r\n/g, '\n').split('\n')
    .filter((l) => !l.trim().startsWith('//') && !l.trim().startsWith('*') && !l.trim().startsWith('/*') && !l.trim().startsWith('{/*') && !l.includes('*/}'))
    .join('\n');
const layout = src('src/app/(authed)/layout.js');
```

WHAT THIS IS: reads a source file with comments stripped, so commented-out code does not count.

```js
test('1. the layout renders the bottom bar with the badge and setup button', () => {
  assert.match(layout, /<MobileBottomBar todayBadge=\{todayBadge\} setupNav=\{setupNav\}/);
});
```

REAL LIFE: without these the phone has no bottom bar.

```js
test('2. the old MobileNav is no longer rendered', () => {
  assert.doesNotMatch(layout, /<MobileNav\b/);
});
```

REAL LIFE: the old top phone menu must not appear next to the new bar.

```js
test('3. a spacer keeps content above the bar', () => {
  assert.match(layout, /h-20 md:hidden/);
  assert.match(layout, /bottom-20 md:bottom-5/);
});
```

REAL LIFE: the last card on a page hides behind the bar without room.

```js
test('4. the layout renders PageIntro once', () => {
  assert.equal((layout.match(/<PageIntro \/>/g) || []).length, 1);
});
```

REAL LIFE: no explanation cards without this line.

```js
test('5. the bar is phone only and More can close', () => {
  const bar = src('src/components/owner/MobileBottomBar.js');
  const sheet = src('src/components/owner/MoreSheet.js');
  assert.match(bar, /md:hidden/);
  assert.match(bar, /aria-expanded/);
  assert.match(sheet, /Escape/);
  assert.match(sheet, /moreGroups\(NAV_ITEMS\)/);
});
```

REAL LIFE: the bar must hide on laptops and the sheet must close.

```js
test('6. Settings has the Log out button, which calls the API then goes to login', () => {
  assert.match(src('src/app/(authed)/settings/page.js'), /<LogoutButton \/>/);
  const hook = src('src/hooks/useLogout.js');
  assert.match(hook, /request\('\/logout', \{ method: 'POST' \}\)/);
  assert.match(hook, /router\.replace\('\/login'\)/);
  assert.ok(hook.indexOf("request('/logout'") < hook.indexOf("router.replace('/login')"));
});

// REAL LIFE: a card that cannot be dismissed nags forever.
test('7. the intro card has Got it, reopen link and safe storage', () => {
  assert.match(src('src/components/owner/PageIntro.js'), /Got it/);
  const hook = src('src/hooks/useIntroState.js');
  assert.match(hook, /setItem/);
  assert.match(hook, /removeItem/);
  assert.equal((hook.match(/catch/g) || []).length, 3);
});

// REAL LIFE: the Guide renders every step.
test('8. the Guide page draws guideSteps', () => {
  assert.match(src('src/app/(authed)/guide/page.js'), /guideSteps\(\)\.map/);
});
```

REAL LIFE: owners could never log out before.

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Read the test name as a sentence, open the file named in RELATED FILES, fix the source (not the test) unless the change was intended.

## If you only read this part

- **Why This File Exists:**   The bar, intro card, Settings and Log out are wired together.
- **What It Solves:**   Real life: The phone bar vanishes or owners cannot log out.
- **How To Use:**   Run node --test tests/batch4Layout.test.mjs from apps/web.

## UPDATE (Week 31 Day 5, phone bar colour and hover)

New test 9 pins the navy bar and the hover and pressed colours. Nothing was removed.

New test 10 pins the sidebar hover and pressed colours.
