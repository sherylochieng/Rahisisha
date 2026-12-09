// =============================================================================
// FILE: apps/web/tests/paymentsSummaryView.test.mjs   (Week 31 Day 4, money in one place)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/tests/paymentsSummaryView.test.md  its own guide
//   apps/web/src/lib/paymentsView.js  the pure rules under test (payToView, summaryCardsView, waitingRowView, visibleTabs, parsePaymentsSearch, paymentsHref)
//   apps/web/src/app/(authed)/payments/page.js  the page whose wiring the last tests read as text
//   apps/web/src/components/owner/payments/PaymentsCards.js, WaitingList.js, PaymentsTabs.js  draw what these rules return
//   apps/api/src/services/paymentsSummary.service.js  produces the summary these rules read
//
// WHY THIS FILE EXISTS
//   The Payments page now opens with three cards and a Waiting for payment tab. These tests pin what each card says and which tab opens.
//
// WHY IMPORTANT
//   The cards are what an owner trusts to know "do I have money to confirm". A wrong count or a wrong pay-to line sends customers to the wrong place.
//
// DANGER
//   If the pay-to tests are removed, a change could show Till 1234 after the owner switched to Paybill, and customers would pay the wrong number.
//
// WHAT IT SOLVES
//   Real life: Wanjiru has 3 orders waiting worth KES 4,200. The card must say "3 orders", "KES 4,200", and link to the Waiting tab.
//
// SYSTEM DESIGN
//   Layer: test (plain node --test). Flow: test -> paymentsView.js (pure). Page wiring is checked by reading the page file as text, because next build cannot run in a unit test.
//
// SYSTEM DESIGN PRINCIPLE
//   Functional core, thin shell: all decisions live in pure functions, so they are tested without a browser.
//
// RULES
//   1. Each test has a REAL LIFE line. 2. Imports end in .js. 3. Never change an expectation to fit the code before asking who it hurts.
//
// WHY IT IS USED
//   Run with every web test run (node --test "tests/*.test.mjs") before each commit.
//
// PRACTICAL EXAMPLE
//   A test fails on "waiting card links to the waiting tab": open paymentsView.js summaryCardsView and check the href.
//
// DECISIONS
//   Text-reading of the page instead of rendering it: cheap, stable, and catches the wiring mistakes that matter (missing tab, wrong default).
//
// WHERE USED
//   CI and your terminal.
//
// TRADEOFFS
//   Text checks do not prove the page looks right; you still open it once in the browser.
//
// HOW TO USE
//   cd apps/web ; node --test tests/paymentsSummaryView.test.mjs
//
// REUSE IN FUTURE PROJECTS
//   A salon app: swap payTo for "Deposit goes to", keep the same card/tab/test shape. A school fee tracker: Waiting becomes "Fees to confirm".
//   Copy: this file and paymentsView.js pieces; first test to run: this file.
//
// WHEN SOMETHING GOES WRONG
//   Symptom: a card test fails. Cause: summary shape changed in the API. Look at paymentsSummary.service.js, then summaryCardsView. Fix the one that drifted.
//
// EXPLAINED PIECE BY PIECE
//   Piece 1 reads the file text helper. Pieces 2 to 5 test the pure rules. Piece 6 reads the page wiring.
// =============================================================================

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  payToView, summaryCardsView, waitingRowView, visibleTabs, parsePaymentsSearch, paymentsHref, waitingPath, keepConfirmedRows,
} from '../src/lib/paymentsView.js';

// WHAT THIS IS: reads a source file with comment lines removed, so a word inside a comment cannot satisfy a wiring test.
const code = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8').split('\n').filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).join('\n');

// REAL LIFE: customers must be told the same number the owner saved.
test('1. payToView follows the saved choice', () => {
  assert.equal(payToView({ state: 'till', number: '123456' }).value, 'Till 123456');
  const pb = payToView({ state: 'paybill', number: '400200', account: 'ORDER' });
  assert.equal(pb.value, 'Paybill 400200');
  assert.equal(pb.sub, 'Account: ORDER');
  assert.equal(payToView({ state: 'auto' }).value, 'Automatic M-Pesa');
  assert.equal(payToView({ state: 'chat' }).value, 'Chat or phone');
});

// REAL LIFE: an owner with nothing saved sees a clear dashed prompt, not a blank card.
test('2. payToView with nothing saved is the dashed Not set yet card', () => {
  for (const bad of [null, undefined, {}, { state: 'till' }, { state: 'none' }, 'x']) {
    const v = payToView(bad);
    assert.equal(v.value, 'Not set yet');
    assert.equal(v.dashed, true);
  }
});

// REAL LIFE: 3 orders waiting is highlighted and links to the tab where she confirms them.
test('3. summaryCardsView counts waiting orders and links to the Waiting tab', () => {
  const c = summaryCardsView({ payTo: { state: 'till', number: '1' }, waiting: { count: 3, totalCents: 420000 }, received: { cents: 100000, orders: 1 } });
  assert.equal(c.count, 3);
  assert.equal(c.waiting.value, '3 orders');
  assert.equal(c.waiting.attention, true);
  assert.equal(c.waiting.href, '/payments?view=waiting');
  assert.equal(c.received.sub, '1 paid order');
  assert.equal(c.received.href, '/payments?view=orders');
});

// REAL LIFE: nothing waiting means a calm card, and a broken API answer means no cards, never a crash.
test('4. summaryCardsView is calm at zero and null on a bad summary', () => {
  const z = summaryCardsView({ payTo: {}, waiting: { count: 0, totalCents: 0 }, received: { cents: 0, orders: 0 } });
  assert.equal(z.waiting.attention, false);
  assert.equal(z.waiting.sub, 'Nothing to confirm');
  assert.equal(summaryCardsView(null), null);
  assert.equal(summaryCardsView({ payTo: {} }), null);
});

// REAL LIFE: the Wallet tab is hidden for shops with no wallet lines, so they are not shown a confusing KES 0.
test('5. visibleTabs hides Wallet unless the shop has wallet lines, and Waiting comes first', () => {
  assert.deepEqual(visibleTabs(false).map((t) => t.id), ['waiting', 'orders']);
  assert.deepEqual(visibleTabs(true).map((t) => t.id), ['waiting', 'orders', 'wallet']);
});

// REAL LIFE: a hand-typed URL cannot open a tab that does not exist.
test('6. parsePaymentsSearch accepts waiting, falls back safely, hrefs round-trip', () => {
  assert.equal(parsePaymentsSearch({ view: 'waiting' }).view, 'waiting');
  assert.equal(parsePaymentsSearch({ view: 'x' }).view, 'orders');
  assert.equal(parsePaymentsSearch({}, 'waiting').view, 'waiting');
  assert.equal(paymentsHref({ view: 'waiting' }), '/payments?view=waiting');
  assert.equal(paymentsHref({ view: 'orders' }), '/payments');
  assert.equal(waitingPath(), '/orders?view=waiting&sort=oldest&limit=50');
});

// REAL LIFE: a waiting row shows who, how much, and whether the customer already said they paid.
test('7. waitingRowView shapes a row and survives junk', () => {
  const r = waitingRowView({ id: 'abcdef12-0000-0000-0000-000000000000', customer_name: 'Wanjiru', total_cents: 350000, customer_said_paid_at: '2026-12-09', customer_phone: '0712345678' });
  assert.equal(r.ref, 'ORD-ABCDEF12');
  assert.equal(r.name, 'Wanjiru');
  assert.equal(r.saidPaid, true);
  const j = waitingRowView(null);
  assert.equal(j.name, 'Customer');
  assert.equal(j.amount, '');
});

// REAL LIFE: the page must open on Waiting when there is money to confirm, read the summary, and hide Wallet when empty.
test('8. the payments page is wired to the summary, the waiting tab and the cards', () => {
  const page = code('src/app/(authed)/payments/page.js');
  assert.match(page, /PAYMENTS_API_PATH\}\/summary/);
  assert.match(page, /<PaymentsHeader/);
  assert.doesNotMatch(page, /<PaymentsCards|<PaymentsTabs|<h1/);
  assert.match(page, /<WaitingList/);
  assert.match(page, /hasWallet/);
  assert.doesNotMatch(page, /'use client'/);
  assert.match(code('src/components/owner/payments/WaitingList.js'), /^'use client'/);
});

// REAL LIFE: Overview shows Money received for shops with no wallet lines, and the sidebar says what the page is.
test('9. dashboard tile, sidebar and inbox heading use the new wording', () => {
  assert.match(code('src/app/(authed)/dashboard/page.js'), /hasWallet \?/);
  assert.match(code('src/app/(authed)/dashboard/page.js'), /Money received/);
  assert.match(code('src/components/owner/Sidebar.js'), /Customer messages/);
  assert.match(code('src/app/(authed)/inbox/page.js'), /Customer messages/);
});

// REAL LIFE: Amina confirms an order, the page refreshes and the API stops sending it. Its Paid line and Send receipt link must stay so she can tap it (this was the bug she reported).
test('10. keepConfirmedRows keeps a confirmed order after the API stops sending it', () => {
  const a = { id: 'a' }; const b = { id: 'b' };
  const afterRefresh = keepConfirmedRows([b], [{ id: 'a', row: a, saved: { code: 'QK1' } }]);
  assert.deepEqual(afterRefresh.map((x) => x.row.id), ['b', 'a']);
  assert.equal(afterRefresh[1].saved.code, 'QK1');
  assert.equal(afterRefresh[0].saved, null);
  const before = keepConfirmedRows([a, b], []);
  assert.equal(before.length, 2);
  assert.equal(keepConfirmedRows(null, null).length, 0);
  const still = keepConfirmedRows([a, b], [{ id: 'a', row: a, saved: {} }]);
  assert.equal(still.length, 2);
  assert.deepEqual(still[0].saved, {});
});

// REAL LIFE: the list, not the row, must hold the paid state, or the bug comes back.
test('11. WaitingList keeps the confirmed state in the list', () => {
  const src = code('src/components/owner/payments/WaitingList.js');
  assert.match(src, /keepConfirmedRows\(rows, done\)/);
  assert.match(src, /useState\(\[\]\)/);
  assert.doesNotMatch(src.slice(0, src.indexOf('export default')), /useState\(/);
});

// REAL LIFE: the cards must look like every other tile (Orders, Overview), so they use the shared StatTile and the theme, not copied colours.
test('12. PaymentsCards uses the shared StatTile and the theme gets a dashed tile', () => {
  const cards = code('src/components/owner/payments/PaymentsCards.js');
  assert.match(cards, /import StatTile from '..\/..\/shared\/StatTile'/);
  assert.match(cards, /<StatTile /);
  assert.doesNotMatch(cards, /border-brand-orange|border-gray-/);
  assert.match(code('src/lib/theme.js'), /statTileDashed:/);
  assert.match(code('src/components/shared/StatTile.js'), /tone === 'dashed'/);
});

// REAL LIFE: opening Waiting lights the Waiting card, opening Paid orders lights Received, like the stat tiles on Orders.
test('13. the card for the tab you are on is active', () => {
  const sum = { payTo: {}, waiting: { count: 1, totalCents: 100 }, received: { cents: 0, orders: 0 } };
  assert.equal(summaryCardsView(sum, 'waiting').waiting.active, true);
  assert.equal(summaryCardsView(sum, 'waiting').received.active, false);
  assert.equal(summaryCardsView(sum, 'orders').received.active, true);
  assert.equal(summaryCardsView(sum).waiting.active, false);
});

// REAL LIFE: the tabs and chips look like the pills on Orders and Stock, and the top block is drawn once.
test('14. tabs use FilterPills and one PaymentsHeader draws the top of every tab', () => {
  const tabs = code('src/components/owner/payments/PaymentsTabs.js');
  assert.equal((tabs.match(/<FilterPills/g) ?? []).length, 2);
  assert.doesNotMatch(tabs, /rounded-full|bg-brand-navy/);
  const page = code('src/app/(authed)/payments/page.js');
  assert.equal((page.match(/<PaymentsHeader/g) ?? []).length, 3);
  assert.match(code('src/components/owner/payments/PaymentsHeader.js'), /summaryCardsView\(summary, view\)/);
});

