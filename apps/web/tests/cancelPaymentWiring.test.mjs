// =============================================================================
// FILE: apps/web/tests/cancelPaymentWiring.test.mjs   (Week 31 Day 5, checks the Cancel button is on the waiting and failed payment screens)
// =============================================================================
//
// RELATED FILES
//
//   apps/web/docs/tests/cancelPaymentWiring.test.md  .. the guide for this file
//   apps/web/src/components/shop/CancelPaymentButton.js  .. the button tested here
//   apps/web/src/components/shop/PaymentStatus.js  .. the screens that use it
//   apps/web/src/components/shop/CheckoutFlow.js  .. onChangeDetails, the way back to the form
//
// -----------------------------------------------------------------------------
//
// WHY THIS FILE EXISTS
//
//   Proves that the waiting screen and the failed screen both have the Cancel button, that only the waiting screen asks first, that the paid screen has none, and that the button never talks to the server.
//   Real life: someone tidies PaymentStatus.js and drops the button; test 1 or 3 fails instead of a customer finding no way out.
//
// -----------------------------------------------------------------------------
//
// WHY IMPORTANT
//
//   A payment screen with no exit costs customers, and a Cancel that warns wrongly can cost money.
//
// -----------------------------------------------------------------------------
//
// DANGER
//
//   If these tests fail and are ignored, a customer can be stuck on a payment screen, or can leave a live M-Pesa request without being warned.
//
// -----------------------------------------------------------------------------
//
// WHAT IT SOLVES
//
//   Real life: the demo works today; this keeps it working after later edits.
//
// -----------------------------------------------------------------------------
//
// SYSTEM DESIGN
//
//   Layer: test (plain node --test).
//
//   Flow: test -> reads PaymentStatus.js and CancelPaymentButton.js as text and checks the connections.
//   It must never fetch private data or change anything.
//
// -----------------------------------------------------------------------------
//
// SYSTEM DESIGN PRINCIPLE
//
//   Single source of truth, separation of concerns, DRY (one place for each job).
//
// -----------------------------------------------------------------------------
//
// RULES
//
//   1. Check only real code, not comments.
//
//   2. Each screen is cut out by its function name.
//
//   3. One promise per test.
//
// -----------------------------------------------------------------------------
//
// WHY IT IS USED
//
//   Used by npm test in apps/web.
//
// -----------------------------------------------------------------------------
//
// PRACTICAL EXAMPLE
//
//   node --test tests/cancelPaymentWiring.test.mjs
//
// -----------------------------------------------------------------------------
//
// DECISIONS
//
//   Text checks versus rendering: text checks catch the wiring in milliseconds; the click behaviour of the button is checked once by hand in a browser.
//
// -----------------------------------------------------------------------------
//
// WHERE USED
//
//   npm test in apps/web.
//
// -----------------------------------------------------------------------------
//
// TRADEOFFS
//
//   Gain: fast. Cost: a rewrite that keeps behaviour but changes a line needs the test updated.
//
// -----------------------------------------------------------------------------
//
// HOW TO USE
//
//   Run the command in PRACTICAL EXAMPLE.
//
// -----------------------------------------------------------------------------
//
// REUSE IN FUTURE PROJECTS
//
//   1. Any payment flow with a waiting screen: copy the pattern.
//
//   2. A booking app: check the deposit screen has its Cancel.
//
//   Copy checklist: copy this file, change the file names, first test: this file. Rahisisha-specific: the wording and brand colours. General: the structure.
//
// -----------------------------------------------------------------------------
//
// WHEN SOMETHING GOES WRONG
//
//   Test 1 fails: the waiting screen lost the button or the way back.
//   Test 3 fails: the failed screen lost the button, or got confirm.
//   Test 6 fails: the warning words changed or Keep waiting is no longer first.
//
// -----------------------------------------------------------------------------
//
// EXPLAINED PIECE BY PIECE
//
//   screen() cuts one screen out of PaymentStatus.js. Each test checks one connection.
//
// =============================================================================
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// WHAT THIS IS: finds a path inside apps/web from the tests folder.
const here = (rel) => fileURLToPath(new URL('../' + rel, import.meta.url));

// WHAT THIS IS: reads a file and drops the comments (// lines, block comments and the multi-line {/* */} comments inside the page markup), so the checks look only at real code.
const code = (rel) => readFileSync(here(rel), 'utf8').replace(/\{\/\*[\s\S]*?\*\/\}/g, '').split('\n').filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).join('\n');

const PAY = 'src/components/shop/PaymentStatus.js';
const BTN = 'src/components/shop/CancelPaymentButton.js';

// WHAT THIS IS: the text of one screen of PaymentStatus.js, cut from "function Name" to the next "function ".
function screen(name) {
  const src = code(PAY);
  const start = src.indexOf(`function ${name}(`);
  assert.ok(start > -1, `${name} was not found`);
  const next = src.indexOf('\nfunction ', start + 10);
  const nextExport = src.indexOf('\nexport default', start + 10);
  const ends = [next, nextExport].filter((i) => i > -1);
  return src.slice(start, ends.length ? Math.min(...ends) : undefined);
}

// REAL LIFE: if this fails, the waiting screen has lost its Cancel, so a customer who tapped Pay by mistake has no clear way out again.
test('1. the waiting screen has the Cancel button and asks first', () => {
  const waiting = screen('WaitingView');
  assert.match(waiting, /<CancelPaymentButton onCancel=\{onChangeDetails\} confirm \/>/);
  assert.match(waiting, /onSendToNumber, onChangeDetails,\s*\}\)/);
});

// REAL LIFE: if this fails, WaitingView is never given the way back, so the button does nothing when tapped in front of a customer.
test('2. the payment screen hands the way back to the waiting screen', () => {
  const src = code(PAY);
  assert.match(src, /<WaitingView[\s\S]*?onChangeDetails=\{onChangeDetails\}[\s\S]*?\/>/);
});

// REAL LIFE: if this fails, the failed screen asks "are you sure?" about a payment that cannot be charged any more, or loses the Cancel.
test('3. the failed screen has the Cancel button with one tap, next to Try again and a different number', () => {
  const failed = screen('FailedView');
  assert.match(failed, /<CancelPaymentButton onCancel=\{onChangeDetails\} \/>/);
  assert.doesNotMatch(failed, /CancelPaymentButton[^>]*confirm/);
  assert.match(failed, /Try again/);
  assert.match(failed, /<ChangeNumberForm onSend=\{onSendToNumber\} \/>/);
  // The old small link was replaced, not kept beside it.
  assert.doesNotMatch(failed, /Start over with new details/);
});

// REAL LIFE: if this fails, a Cancel appears on the PAID screen, which would let a paid customer walk away from her receipt.
test('4. the paid screen has no Cancel', () => {
  assert.doesNotMatch(screen('PaidView'), /CancelPaymentButton/);
});

// REAL LIFE: if this fails, the button is a thin shell no more: it starts talking to the server and a cancel could be mistaken for a refund.
test('5. the button never calls the server or touches storage', () => {
  const src = code(BTN);
  assert.doesNotMatch(src, /fetch\(|localStorage|sessionStorage|api\./);
  assert.match(src, /type="button"/);
});

// REAL LIFE: if this fails, the waiting screen leaves without warning, and a customer who already entered her PIN may be charged for an order she thinks she cancelled.
test('6. the waiting question says the money may still be taken, and Keep waiting is the first choice', () => {
  const src = code(BTN);
  assert.match(src, /If you already entered your M-Pesa PIN, the money may still be taken/);
  assert.ok(src.indexOf('Keep waiting') < src.indexOf('Yes, go back'));
  assert.match(src, /role="alertdialog"/);
  assert.match(src, /if \(!confirm\) \{/);
});

// REAL LIFE: if this fails, the first tap on the waiting screen leaves at once without asking (or Keep waiting leaves the screen), which is the exact risk the question exists to prevent.
test('8. the buttons do the right thing: first tap asks, Keep waiting closes it, Yes goes back', () => {
  const src = code(BTN);
  assert.match(src, /onClick=\{\(\) => setAsking\(true\)\}/);
  assert.match(src, /onClick=\{\(\) => setAsking\(false\)\}[\s\S]*?>\s*Keep waiting/);
  assert.match(src, /onClick=\{onCancel\}[^>]*>\s*Yes, go back/);
  // The one-tap button (no confirm) calls onCancel straight away.
  assert.match(src, /if \(!confirm\) \{\s*return \(\s*<button type="button" onClick=\{onCancel\}/);
});

// REAL LIFE: if this fails, a button without type="button" can submit a form around it and send the customer's M-Pesa request again.
test('9. every button in the file is type="button"', () => {
  const src = code(BTN);
  const buttons = src.match(/<button\b/g) || [];
  const typed = src.match(/<button\s+type="button"|<button\n\s+type="button"/g) || [];
  assert.equal(buttons.length, 4);
  assert.equal(typed.length, buttons.length);
});

// REAL LIFE: if this fails, the text of the waiting question is copied somewhere else and one copy goes out of date.
test('7. both screens use the one button file and no copy of its words exists', () => {
  const pay = code(PAY);
  assert.match(pay, /import CancelPaymentButton from '.\/CancelPaymentButton'/);
  assert.doesNotMatch(pay, /Yes, go back|Keep waiting|Cancel and go back/);
});
