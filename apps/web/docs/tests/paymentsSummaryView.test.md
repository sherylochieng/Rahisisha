# paymentsSummaryView.test.mjs

**FILE: apps/web/tests/paymentsSummaryView.test.mjs** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [tests/paymentsSummaryView.test.mjs](../../tests/paymentsSummaryView.test.mjs) : the code itself.
- [apps/web/docs/tests/paymentsSummaryView.test.md](paymentsSummaryView.test.md) : its own guide
- [apps/web/src/lib/paymentsView.js](../../src/lib/paymentsView.js) : the pure rules under test (payToView, summaryCardsView, waitingRowView, visibleTabs, parsePaymentsSearch, paymentsHref)
- [apps/web/src/app/(authed)/payments/page.js](../../src/app/%28authed%29/payments/page.js) : the page whose wiring the last tests read as text
- [apps/web/src/components/owner/payments/PaymentsCards.js](../../src/components/owner/payments/PaymentsCards.js) : WaitingList.js, PaymentsTabs.js  draw what these rules return
- [apps/api/src/services/paymentsSummary.service.js](../../../api/src/services/paymentsSummary.service.js) : produces the summary these rules read

## WHY THIS FILE EXISTS

The Payments page now opens with three cards and a Waiting for payment tab. These tests pin what each card says and which tab opens.

## WHY IMPORTANT

The cards are what an owner trusts to know "do I have money to confirm". A wrong count or a wrong pay-to line sends customers to the wrong place.

## DANGER

If the pay-to tests are removed, a change could show Till 1234 after the owner switched to Paybill, and customers would pay the wrong number.

## WHAT IT SOLVES

Real life: Wanjiru has 3 orders waiting worth KES 4,200. The card must say "3 orders", "KES 4,200", and link to the Waiting tab.

## SYSTEM DESIGN PRINCIPLE

Functional core, thin shell: all decisions live in pure functions, so they are tested without a browser.

## SYSTEM DESIGN

Layer: test (plain node --test). Flow: test -> paymentsView.js (pure). Page wiring is checked by reading the page file as text, because next build cannot run in a unit test.

## RULES

1. Each test has a REAL LIFE line. 2. Imports end in .js. 3. Never change an expectation to fit the code before asking who it hurts.

## WHY IT IS USED

Run with every web test run (node --test "tests/*.test.mjs") before each commit.

## PRACTICAL EXAMPLE

A test fails on "waiting card links to the waiting tab": open paymentsView.js summaryCardsView and check the href.

## DECISIONS

Text-reading of the page instead of rendering it: cheap, stable, and catches the wiring mistakes that matter (missing tab, wrong default).

## WHERE USED

CI and your terminal.

## TRADEOFFS

Text checks do not prove the page looks right; you still open it once in the browser.

## HOW TO USE

cd apps/web ; node --test tests/paymentsSummaryView.test.mjs

## REUSE IN FUTURE PROJECTS

A salon app: swap payTo for "Deposit goes to", keep the same card/tab/test shape. A school fee tracker: Waiting becomes "Fees to confirm".
  Copy: this file and paymentsView.js pieces; first test to run: this file.

## WHEN SOMETHING GOES WRONG

Symptom: a card test fails. Cause: summary shape changed in the API. Look at paymentsSummary.service.js, then summaryCardsView. Fix the one that drifted.

## EXPLAINED PIECE BY PIECE

Piece 1 reads the file text helper. Pieces 2 to 5 test the pure rules. Piece 6 reads the page wiring.

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  payToView, summaryCardsView, waitingRowView, visibleTabs, parsePaymentsSearch, paymentsHref, waitingPath,
} from '../src/lib/paymentsView.js';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
const code = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8').split('\n').filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).join('\n');
```

WHAT THIS IS: reads a source file with comment lines removed, so a word inside a comment cannot satisfy a wiring test.

```js
test('1. payToView follows the saved choice', () => {
  assert.equal(payToView({ state: 'till', number: '123456' }).value, 'Till 123456');
  const pb = payToView({ state: 'paybill', number: '400200', account: 'ORDER' });
  assert.equal(pb.value, 'Paybill 400200');
  assert.equal(pb.sub, 'Account: ORDER');
  assert.equal(payToView({ state: 'auto' }).value, 'Automatic M-Pesa');
  assert.equal(payToView({ state: 'chat' }).value, 'Chat or phone');
});
```

REAL LIFE: customers must be told the same number the owner saved.

```js
test('2. payToView with nothing saved is the dashed Not set yet card', () => {
  for (const bad of [null, undefined, {}, { state: 'till' }, { state: 'none' }, 'x']) {
    const v = payToView(bad);
    assert.equal(v.value, 'Not set yet');
    assert.equal(v.dashed, true);
  }
});
```

REAL LIFE: an owner with nothing saved sees a clear dashed prompt, not a blank card.

```js
test('3. summaryCardsView counts waiting orders and links to the Waiting tab', () => {
  const c = summaryCardsView({ payTo: { state: 'till', number: '1' }, waiting: { count: 3, totalCents: 420000 }, received: { cents: 100000, orders: 1 } });
  assert.equal(c.count, 3);
  assert.equal(c.waiting.value, '3 orders');
  assert.equal(c.waiting.attention, true);
  assert.equal(c.waiting.href, '/payments?view=waiting');
  assert.equal(c.received.sub, '1 paid order');
  assert.equal(c.received.href, '/payments?view=orders');
});
```

REAL LIFE: 3 orders waiting is highlighted and links to the tab where she confirms them.

```js
test('4. summaryCardsView is calm at zero and null on a bad summary', () => {
  const z = summaryCardsView({ payTo: {}, waiting: { count: 0, totalCents: 0 }, received: { cents: 0, orders: 0 } });
  assert.equal(z.waiting.attention, false);
  assert.equal(z.waiting.sub, 'Nothing to confirm');
  assert.equal(summaryCardsView(null), null);
  assert.equal(summaryCardsView({ payTo: {} }), null);
});
```

REAL LIFE: nothing waiting means a calm card, and a broken API answer means no cards, never a crash.

```js
test('5. visibleTabs hides Wallet unless the shop has wallet lines, and Waiting comes first', () => {
  assert.deepEqual(visibleTabs(false).map((t) => t.id), ['waiting', 'orders']);
  assert.deepEqual(visibleTabs(true).map((t) => t.id), ['waiting', 'orders', 'wallet']);
});
```

REAL LIFE: the Wallet tab is hidden for shops with no wallet lines, so they are not shown a confusing KES 0.

```js
test('6. parsePaymentsSearch accepts waiting, falls back safely, hrefs round-trip', () => {
  assert.equal(parsePaymentsSearch({ view: 'waiting' }).view, 'waiting');
  assert.equal(parsePaymentsSearch({ view: 'x' }).view, 'orders');
  assert.equal(parsePaymentsSearch({}, 'waiting').view, 'waiting');
  assert.equal(paymentsHref({ view: 'waiting' }), '/payments?view=waiting');
  assert.equal(paymentsHref({ view: 'orders' }), '/payments');
  assert.equal(waitingPath(), '/orders?view=waiting&sort=oldest&limit=50');
});
```

REAL LIFE: a hand-typed URL cannot open a tab that does not exist.

```js
test('7. waitingRowView shapes a row and survives junk', () => {
  const r = waitingRowView({ id: 'abcdef12-0000-0000-0000-000000000000', customer_name: 'Wanjiru', total_cents: 350000, customer_said_paid_at: '2026-12-09', customer_phone: '0712345678' });
  assert.equal(r.ref, 'ORD-ABCDEF12');
  assert.equal(r.name, 'Wanjiru');
  assert.equal(r.saidPaid, true);
  const j = waitingRowView(null);
  assert.equal(j.name, 'Customer');
  assert.equal(j.amount, '');
});
```

REAL LIFE: a waiting row shows who, how much, and whether the customer already said they paid.

```js
test('8. the payments page is wired to the summary, the waiting tab and the cards', () => {
  const page = code('src/app/(authed)/payments/page.js');
  assert.match(page, /PAYMENTS_API_PATH\}\/summary/);
  assert.match(page, /<PaymentsCards/);
  assert.match(page, /<WaitingList/);
  assert.match(page, /hasWallet/);
  assert.doesNotMatch(page, /'use client'/);
  assert.match(code('src/components/owner/payments/WaitingList.js'), /^'use client'/);
});
```

REAL LIFE: the page must open on Waiting when there is money to confirm, read the summary, and hide Wallet when empty.

```js
test('9. dashboard tile, sidebar and inbox heading use the new wording', () => {
  assert.match(code('src/app/(authed)/dashboard/page.js'), /hasWallet \?/);
  assert.match(code('src/app/(authed)/dashboard/page.js'), /Money received/);
  assert.match(code('src/components/owner/Sidebar.js'), /Customer messages/);
  assert.match(code('src/app/(authed)/inbox/page.js'), /Customer messages/);
});
```

REAL LIFE: Overview shows Money received for shops with no wallet lines, and the sidebar says what the page is.

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Symptom: a card test fails. Cause: summary shape changed in the API. Look at paymentsSummary.service.js, then summaryCardsView. Fix the one that drifted.

## If you only read this part

- **Why This File Exists:**   The Payments page now opens with three cards and a Waiting for payment tab. These tests pin what each card says and which tab opens.
- **What It Solves:**   Real life: Wanjiru has 3 orders waiting worth KES 4,200. The card must say "3 orders", "KES 4,200", and link to the Waiting tab.
- **How To Use:**   cd apps/web ; node --test tests/paymentsSummaryView.test.mjs

## Week 31 Day 4 fix: receipt link disappearing

Tests 10 and 11 added: keepConfirmedRows keeps a confirmed order after the API stops sending it (the bug where Send receipt vanished too fast to tap), and WaitingList must hold that state in the list, not in Row. If test 10 fails, open paymentsView.js keepConfirmedRows; if test 11 fails, someone moved useState back into Row.

## Week 31 Day 4 update: shared tile for the Payments cards

Test 12 added: PaymentsCards must use the shared StatTile (no copied border colours), and theme.js and StatTile must carry the dashed tone. If it fails, someone drew a custom tile again.

## Week 31 Day 4 update: shared pills and one header

Tests 13 and 14 added: the card of the current tab is active; tabs use FilterPills; one PaymentsHeader draws the top block three times in the page.
