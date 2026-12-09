# buyingLayout.test.mjs

**FILE: apps/web/tests/buyingLayout.test.mjs** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [tests/buyingLayout.test.mjs](../../tests/buyingLayout.test.mjs) : the code itself.
- [apps/web/docs/tests/buyingLayout.test.md](buyingLayout.test.md) : the guide for this file.
- [apps/web/src/components/owner/BuyingForm.js](../../src/components/owner/BuyingForm.js) : orders/MarkPaidBox.js, payments/*.js, Sidebar.js : the pieces.
- [apps/web/src/app/(authed)/setup/buying/page.js](../../src/app/%28authed%29/setup/buying/page.js) : payments/page.js, dashboard/page.js : the pages.

## WHY THIS FILE EXISTS

layout and wiring rules that pure functions cannot prove; it reads the source without comment lines.

## HOW TO USE

node --test tests/buyingLayout.test.mjs

## WHEN A TEST FAILS

see the guide; tests 1 and 6 matter most (errors swallowed, wallet unreachable).

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
const code = (p) =>
  readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')
    .replace(/\r\n/g, '\n').split('\n')
    .filter((l) => !l.trim().startsWith('//') && !l.trim().startsWith('*') && !l.trim().startsWith('/*') && !l.trim().startsWith('{/*'))
    .join('\n');

const page = code('src/app/(authed)/setup/buying/page.js');
const form = code('src/components/owner/BuyingForm.js');
const box = code('src/components/owner/orders/MarkPaidBox.js');
const panel = code('src/components/owner/orders/OrderDetailPanel.js');
const pay = code('src/app/(authed)/payments/page.js');
const tabs = code('src/components/owner/payments/PaymentsTabs.js');
const list = code('src/components/owner/payments/PaidOrdersList.js');
const side = code('src/components/owner/Sidebar.js');
const dash = code('src/app/(authed)/dashboard/page.js');

// REAL LIFE: a failed API call must show an error page, never a calm form with wrong switches.
test('1. the buying page reads through serverGet and swallows nothing', () => {
  assert.match(page, /serverGet\(BUYING_API_PATH\)/);
  assert.doesNotMatch(page, /catch/);
  assert.doesNotMatch(page, /'use client'/);
  assert.match(page, /ownerShop\(\)/);
});

// REAL LIFE: switches are real, labelled controls and pay boxes show only while Order now is on.
test('2. the form uses switches, labels and conditional pay boxes', () => {
  assert.match(form, /^'use client'/);
  assert.match(form, /role="switch"/);
  assert.match(form, /f\.draft\.checkout &&/);
  // The boxes are one shared component, also used by the older setup form (DRY).
  assert.match(form, /<PayDetailsFields idPrefix="buy"/);
  assert.match(code('src/components/owner/PaymentChoiceForm.js'), /<PayDetailsFields idPrefix="pay"/);
  assert.match(code('src/components/owner/PayDetailsFields.js'), /htmlFor=\{`\$\{idPrefix\}-number`\}/);
  assert.match(form, /buttonsPreview|f\.preview/);
});

// REAL LIFE: the preview is marked as example so nobody thinks the amount is real.
test('3. the preview says the amount is an example', () => {
  assert.match(form, /are examples/);
});

// REAL LIFE: Mark as paid is wired into the panel only for orders waiting on payment, and calls the right API.
test('4. Mark as paid appears through showMarkPaid and is a client piece', () => {
  assert.match(panel, /showMarkPaid\(order\) && <MarkPaidBox/);
  assert.match(box, /^'use client'/);
  assert.match(box, /Mark as paid/);
  assert.match(code('src/lib/api.js'), /mark-paid/);
});

// REAL LIFE: the Payments page reads through serverGetPage, errors are loud, and the paid orders view is the default.
test('5. Payments shows paid orders by default and reads the API loudly', () => {
  assert.match(pay, /serverGetPage\(`\$\{PAYMENTS_API_PATH\}/);
  assert.match(pay, /choice\.view === 'orders'/);
  assert.match(pay, /<PaidOrdersList/);
  assert.doesNotMatch(pay, /'use client'/);
});

// REAL LIFE: Wallet left the menu, so the wallet view must stay reachable from Payments.
test('6. the wallet ledger stays reachable and Wallet is not in the menu', () => {
  assert.match(pay, /\/wallet\/entries/);
  assert.match(pay, /<PaymentsTabs view="wallet"/);
  assert.doesNotMatch(side, /label: 'Wallet'/);
  assert.match(side, /How customers buy/);
});

// REAL LIFE: the labels owners rely on are drawn.
test('7. paid rows draw the confirmed label and an empty state', () => {
  assert.match(list, /confirmedLabel/);
  assert.match(list, /<EmptyState/);
  assert.match(tabs, /METHOD_CHIPS\.map/);
  assert.match(tabs, /aria-current/);
});

// REAL LIFE: Overview nudges the owner about orders waiting, and a failure must not block the page.
test('8. Overview shows the waiting line and survives a failed request', () => {
  assert.match(dash, /serverGet\('\/orders\/overview'\)\.catch\(\(\) => null\)/);
  assert.match(dash, /waitingPay &&/);
});
```

WHAT THIS IS: reads a source file and drops comment lines, so the checks look at real code only.

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

see the guide; tests 1 and 6 matter most (errors swallowed, wallet unreachable).

## If you only read this part

- **Why This File Exists:** layout and wiring rules that pure functions cannot prove; it reads the source without comment lines.
- **How To Use:** node --test tests/buyingLayout.test.mjs

## Week 31 Day 4 update (added, nothing above was removed)

Test 1 was widened (not weakened). It used to say "no `catch` anywhere in the buying page". The page now also reads the setup answer for the next-step button, and that read alone may fail softly. The test now says: the buying read is never caught, there is exactly one `catch`, and it belongs to the setup read. A new catch added by mistake fails this test.

## Week 31 Day 4 update

Test 4 widened: the panel shows WaitingPaymentNote and the MarkPaidBox now lives in WaitingList. The old expectation was replaced because the form moved, not because the rule was relaxed.

## Week 31 Day 4 update: shared pills and one header

Tests 6 and 7 widened again: the tabs reach the page through PaymentsHeader and the pills come from the shared FilterPills (which sets aria-current). Same rules, new place.
