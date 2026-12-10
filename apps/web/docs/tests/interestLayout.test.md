# interestLayout.test.mjs

**FILE: apps/web/tests/interestLayout.test.mjs** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [tests/interestLayout.test.mjs](../../tests/interestLayout.test.mjs) : the code itself.
- [apps/web/docs/tests/interestLayout.test.md](interestLayout.test.md) : .. its own guide
- [apps/web/src/app/(authed)/reports/interest/page.js](../../src/app/%28authed%29/reports/interest/page.js) : .. checked
- [apps/web/src/app/(authed)/dashboard/page.js](../../src/app/%28authed%29/dashboard/page.js) : .. checked (Overview row)
- [apps/web/src/app/shop/[slug]/page.js](../../src/app/shop/[slug]/page.js) : .. checked (visit)
- [apps/web/src/app/shop/[slug]/p/[id]/page.js](../../src/app/shop/[slug]/p/[id]/page.js) : .. checked (visit and product view)
- [apps/web/src/components/shop/ContactButtons.js](../../src/components/shop/ContactButtons.js) : .. checked (onTap)
- [apps/web/src/components/shop/ProductBuyBox.js](../../src/components/shop/ProductBuyBox.js) : .. checked (tap tracking)
- [apps/web/src/components/shop/ShopContactButtons.js](../../src/components/shop/ShopContactButtons.js) : .. checked (tap tracking)
- [apps/web/src/components/shop/ShopContactTab.js](../../src/components/shop/ShopContactTab.js) : .. checked (passes slug)
- [apps/web/src/lib/stockReportView.js](../../src/lib/stockReportView.js) : .. checked (hub card)
- [apps/web/src/components/owner/Sidebar.js](../../src/components/owner/Sidebar.js) : .. checked (menu line)
- [apps/web/src/components/owner/MobileNav.js](../../src/components/owner/MobileNav.js) : .. checked (phone menu uses activeHref)

## WHY THIS FILE EXISTS

Pins that the report, the menu, Overview, the pages and the buttons are wired to the counting.

## WHY IMPORTANT

Real life: if a button stops reporting or a page loses its doorbell, the report quietly shows too little and nobody notices.

## DANGER

If this test is deleted or weakened, a broken counting or report rule can reach an owner unnoticed. if a button stops reporting or a page loses its doorbell, the report quietly shows too little and nobody notices.

## WHAT IT SOLVES

Real life: if a button stops reporting or a page loses its doorbell, the report quietly shows too little and nobody notices.

## SYSTEM DESIGN PRINCIPLE

Functional core tests (pure functions need no browser); source-text wiring checks with comments removed so a comment cannot fake a pass.

## SYSTEM DESIGN

Layer: test. Flow: node --test -> [this file] -> pure lib functions or source text. In: nothing. Out: pass or fail. Must never: call the network, a database or the real clock.

## RULES

Plain node:test, imports end in .js, one REAL LIFE comment above every test, a WHAT THIS IS comment above every helper.

## WHY IT IS USED

Runs in the web suite (node --test "tests/*.test.mjs") before every commit.

## PRACTICAL EXAMPLE

cd apps/web ; node --test tests/interestLayout.test.mjs

## DECISIONS

Text checks for wiring instead of a browser test: fast, no installs, and they fail with a clear name.

## WHERE USED

Web test suite.

## TRADEOFFS

Gain: fast and exact. Cost: wiring checks read source text, so renaming a symbol means updating the test.

## HOW TO USE

cd apps/web ; node --test tests/interestLayout.test.mjs

THIS WHEN A TEST FAILS
  Read the test name as a sentence, find the REAL LIFE comment above it to see who is hurt, then fix the code (not the test) unless the rule really changed. Urgent when it is about wrong numbers or a lost button; calm when it is about wording.

## REUSE IN FUTURE PROJECTS

1. Salon booking app: copy the structure to test its page-view counting. 2. School fee tracker: same for its Fees report. Change the imports and the expected words. First test to run: cd apps/web ; node --test tests/interestLayout.test.mjs

## WHEN SOMETHING GOES WRONG

Read the failing name: it says which rule broke. Fix the code, or if the rule truly changed, change the test and its REAL LIFE line together.

## EXPLAINED PIECE BY PIECE

A small helper (if any), then one test per rule, each with a REAL LIFE comment.

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
import { REPORTS_HUB } from '../src/lib/stockReportView.js';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
const code = (p) => readFileSync(new URL(p, import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\{\/\*[\s\S]*?\*\/\}/g, '');
const page = code('../src/app/(authed)/reports/interest/page.js');
```

WHAT THIS IS: a source file with its comments removed, so a word in a comment cannot fake a pass.

```js
test('1. the Interest page is built from the shared report pieces and asks the API', () => {
  for (const w of ['PageHeader', 'ReportPeriodBar', 'ReportTiles', 'ReportBarRows', 'SectionCard', 'EmptyState', 'serverGet', 'customReady', "reportApiPath('interest'"]) {
    assert.ok(page.includes(w), `${w} missing`);
  }
});

// REAL LIFE: a custom period with one date missing must not call the API (it would answer 400 and break the page).
test('2. the page fetches only when the period is complete', () => {
  assert.match(page, /ready \? interestReportView\(await serverGet/);
});

// REAL LIFE: the owner asked for the report in the Reports page, the menu and Overview; each must really link to it.
test('3. the report is in the hub, the menu and Overview', () => {
  assert.ok(REPORTS_HUB.some((r) => r.href === '/reports/interest' && r.title === 'Interest and visits'));
  assert.match(readFileSync(new URL('../src/components/owner/Sidebar.js', import.meta.url), 'utf8'), /label: 'Interest and visits', href: '\/reports\/interest', ready: true/);
  const dash = code('../src/app/(authed)/dashboard/page.js');
  assert.match(dash, /interestOverviewTiles\(await serverGet\(INTEREST_OVERVIEW_PATH\)\.catch\(\(\) => null\)\)/);
  assert.match(dash, /interestTiles && \(/);
});

// REAL LIFE: on /reports/interest two menu lines (Reports and Interest) would light up at once and confuse the owner.
test('4. both menus light up only the best-matching line', () => {
  for (const f of ['Sidebar', 'MobileNav']) {
    const s = code(`../src/components/owner/${f}.js`);
    assert.match(s, /item\.href === activeHref\(pathname, NAV_ITEMS\)/, f);
  }
});

// REAL LIFE: no visits counted means the owner's report stays at zero forever without anybody noticing.
test('5. the shop home page counts a visit and the product page counts a visit and the product view', () => {
  const shop = code('../src/app/shop/[slug]/page.js');
  assert.match(shop, /<TrackView slug=\{slug\} events=\{\[\{ kind: 'visit' \}\]\} \/>/);
  const product = code('../src/app/shop/[slug]/p/[id]/page.js');
  assert.match(product, /<TrackView slug=\{slug\} events=\{\[\{ kind: 'visit' \}, \{ kind: 'product_view', productId: product\.id \}\]\} \/>/);
});

// REAL LIFE: taps on WhatsApp and Call are the whole point of the report; if a button stops reporting, the numbers quietly fall.
test('6. the product buttons and the Contact tab buttons report taps', () => {
  const box = code('../src/components/shop/ProductBuyBox.js');
  assert.match(box, /onTap=\{\(id\) => \{ const kind = kindForButton\(id\); if \(kind\) track\(kind, product\.id\); \}\}/);
  const buttons = code('../src/components/shop/ContactButtons.js');
  assert.match(buttons, /onClick=\{onTap \? \(\) => onTap\(b\.id\) : undefined\}/);
  const shopButtons = code('../src/components/shop/ShopContactButtons.js');
  assert.match(shopButtons, /track\('call_tap'\)/);
  assert.match(shopButtons, /track\('whatsapp_tap'\)/);
  assert.match(code('../src/components/shop/ShopContactTab.js'), /slug=\{slug\}/);
  assert.match(code('../src/app/shop/[slug]/page.js'), /<ShopContactTab shop=\{shop\} slug=\{slug\} \/>/);
});

// REAL LIFE: the counting piece must draw nothing (the page must not shift) and the hook must not crash in private mode.
test('7. TrackView draws nothing and the hook guards storage', () => {
  assert.match(code('../src/components/shop/TrackView.js'), /return null;/);
  const hook = code('../src/hooks/useTrackEvent.js');
  assert.equal((hook.match(/try \{/g) || []).length, 2);
  assert.match(hook, /useCallback/);
  assert.match(hook, /writeSeen\(markSent\(seen, key, now\)\);\s*\n\s*sendEvent/);
});
```

REAL LIFE: this report must look like the other reports, or Reports feels like two apps.

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Read the failing name: it says which rule broke. Fix the code, or if the rule truly changed, change the test and its REAL LIFE line together.

## If you only read this part

- **Why This File Exists:**   Pins that the report, the menu, Overview, the pages and the buttons are wired to the counting.
- **What It Solves:**   Real life: if a button stops reporting or a page loses its doorbell, the report quietly shows too little and nobody notices.
- **How To Use:**   cd apps/web ; node --test tests/interestLayout.test.mjs THIS WHEN A TEST FAILS   Read the test name as a sentence, find the REAL LIFE comment above it to see who is hurt, then fix the code (not the test) unless the rule really changed. Urgent when it is about wrong numbers or a lost button; calm when it is about wording.
