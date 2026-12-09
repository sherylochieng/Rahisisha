/**
 * FILE: apps/web/tests/buyingLayout.test.mjs   (Week 31 Day 3, How customers buy: layout and safety rules)
 *
 * RELATED FILES:
 *  - apps/web/docs/tests/buyingLayout.test.md : the guide for this file.
 *  - apps/web/src/components/owner/BuyingForm.js, orders/MarkPaidBox.js, payments/*.js, Sidebar.js : the pieces.
 *  - apps/web/src/app/(authed)/setup/buying/page.js, payments/page.js, dashboard/page.js : the pages.
 *
 * WHY THIS FILE EXISTS: layout and wiring rules that pure functions cannot prove; it reads the source without comment lines.
 * HOW TO USE: node --test tests/buyingLayout.test.mjs
 * WHEN A TEST FAILS: see the guide; tests 1 and 6 matter most (errors swallowed, wallet unreachable).
 *
 * WHY IT IS USED:
 *      Tests that pin the owner Payments and buying screens. It is called whenever the owner opens the screen or the request this file serves; without it the owner would see nothing or the old behaviour.
 *
 * PRACTICAL EXAMPLE:
 *      Real life: if the Mark as paid wiring is lost from the panel or Payments, this test fails before an owner is confused.
 *
 * DECISIONS:
 *      Kept as one small file with one job (separation of concerns) and shared helpers instead of copied logic (DRY); changed additively in Week 31 Day 4.
 *
 * WHERE USED:
 *      See RELATED FILES at the top of this file; the app wires it in through its normal import or route.
 *
 * TRADEOFFS:
 *      Gain: one place to change and one place to test. Cost: a reader must follow one import to see the whole picture. Change this only when the behaviour itself changes.
 *
 * EXPLAINED PIECE BY PIECE:
 *      Read the comment above each block of code in this file: each says what the piece does, why it exists and what could go wrong, in plain words.
 *
 * REUSE IN FUTURE PROJECTS:
 *      A salon booking app or a school fee tracker can copy this shape: keep the rule in one shared helper, keep this file thin, and rename the shop words. First test to run: the matching test file.
 *
 * WHEN SOMETHING GOES WRONG:
 *      Symptom: the screen or number looks wrong. Cause: usually the data this file reads or a shared helper it calls. Look at RELATED FILES, run the matching test, fix the shared helper, not a copy.
 *
 * WHAT IT SOLVES:
 *      Real life: if the Mark as paid wiring is lost from the panel or Payments, this test fails before an owner is confused.
 *
 * WHY IMPORTANT:
 *      The owner relies on this screen or number to run the shop daily.
 *
 * DANGER:
 *      If wrong, the owner sees wrong money or the wrong page and may act on it.
 *
 * SYSTEM DESIGN:
 *      Layered: route/page -> controller or component -> service or lib -> database or API. It must never hold business rules that belong in a shared helper.
 *
 * SYSTEM DESIGN PRINCIPLE:
 *      Separation of concerns, DRY, single source of truth.
 *
 * RULES:
 *      1. Shared rules live in shared helpers. 2. Additive changes only. 3. Every piece keeps its comment.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// WHAT THIS IS: reads a source file and drops comment lines, so the checks look at real code only.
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
  // (Week 31 Day 4) widened: the page now also reads the setup answer for the next-step button, and ONLY that read may fail softly. The buying read itself must still never be caught.
  assert.doesNotMatch(page, /serverGet\(BUYING_API_PATH\)[^;]*catch/);
  assert.equal((page.match(/catch/g) ?? []).length, 1, 'exactly one catch: the soft setup read');
  assert.match(page, /serverGetOptional\(SETUP_API_PATH\)\.catch/);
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
  // (Week 31 Day 4) widened: the panel now shows a link-only WaitingPaymentNote; the form itself lives on Payments (WaitingList).
  assert.match(panel, /showMarkPaid\(order\) && <WaitingPaymentNote/);
  assert.match(code('src/components/owner/payments/WaitingList.js'), /MarkPaidBox/);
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
  // (Week 31 Day 4) widened: the tabs now come through the shared PaymentsHeader, which draws PaymentsTabs.
  assert.match(pay, /<PaymentsHeader summary=\{summary\} view="wallet"/);
  assert.match(code('src/components/owner/payments/PaymentsHeader.js'), /<PaymentsTabs view=\{view\}/);
  assert.doesNotMatch(side, /label: 'Wallet'/);
  assert.match(side, /How customers buy/);
});

// REAL LIFE: the labels owners rely on are drawn.
test('7. paid rows draw the confirmed label and an empty state', () => {
  assert.match(list, /confirmedLabel/);
  assert.match(list, /<EmptyState/);
  assert.match(tabs, /METHOD_CHIPS\.map/);
  // (Week 31 Day 4) widened: the pills are the shared FilterPills, which sets aria-current itself.
  assert.match(tabs, /<FilterPills/);
  assert.match(code('src/components/shared/FilterPills.js'), /aria-current/);
});

// REAL LIFE: Overview nudges the owner about orders waiting, and a failure must not block the page.
test('8. Overview shows the waiting line and survives a failed request', () => {
  assert.match(dash, /serverGet\('\/orders\/overview'\)\.catch\(\(\) => null\)/);
  assert.match(dash, /waitingPay &&/);
});
