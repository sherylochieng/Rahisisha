// =============================================================================
// FILE: apps/web/tests/shopPlanBoxWiring.test.mjs   (Week 31 Day 5, proves the Plan box is wired into the admin shop page with the shared pieces)
// =============================================================================
//
// RELATED FILES
//
//   apps/web/docs/tests/shopPlanBoxWiring.test.md  .. the guide for this file
//   apps/web/src/components/admin/ShopPlanBox.js  .. the box
//   apps/web/src/app/admin/(panel)/shops/[id]/ShopDetail.js  .. the page that shows it
//   apps/web/src/lib/admin/adminApi.js  .. the call
//   apps/web/src/components/admin/ReasonDialog.js  .. now shares the reason rule
//   apps/web/src/components/admin/ShopSummary.js and ReceiptsList.js  .. show the plan name and the from-to line
//   apps/web/tests/shopPlanView.test.mjs  .. proves the rules themselves
//
// -----------------------------------------------------------------------------
//
// WHY THIS FILE EXISTS
//
//   Proves the Plan box is on the admin shop page, uses the shared rule, price list, field and button, sends the right call, and that older screens now share the one reason rule.
//
// -----------------------------------------------------------------------------
//
// WHY IMPORTANT
//
//   A box that is written but not wired in, or that quietly keeps its own copy of the rules, would look done and fail months later.
//
// -----------------------------------------------------------------------------
//
// DANGER
//
//   These tests read source text, so they check wiring, not behaviour; the behaviour is in shopPlanView.test.mjs and the API test.
//
// -----------------------------------------------------------------------------
//
// WHAT IT SOLVES
//
//   Real life: proof that the page really shows the box and nobody copied the price list or the reason numbers into it.
//
// -----------------------------------------------------------------------------
//
// SYSTEM DESIGN
//
//   Layer: test (plain node --test).
//
//   Flow: node --test -> import the lib file (and read source text) -> assert. No browser, no network.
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
//   1. One behaviour per test. 2. Every test has a REAL LIFE line. 3. No network.
//
// -----------------------------------------------------------------------------
//
// WHY IT IS USED
//
//   Used by Run with `npm test` in apps/web before every commit that touches the admin plan screens.
//
// -----------------------------------------------------------------------------
//
// PRACTICAL EXAMPLE
//
//   node --test tests/shopPlanBoxWiring.test.mjs  ->  6 pass
//
// -----------------------------------------------------------------------------
//
// DECISIONS
//
//   Plain node:test like the other web tests, so the whole suite runs with one command.
//
// -----------------------------------------------------------------------------
//
// WHERE USED
//
//   Run with `npm test` in apps/web before every commit that touches the admin plan screens.
//
// -----------------------------------------------------------------------------
//
// TRADEOFFS
//
//   Gain: fast and exact. Cost: wiring tests read source text, so renaming something on purpose means updating the test.
//
// -----------------------------------------------------------------------------
//
// HOW TO USE
//
//   From apps/web: node --test tests/shopPlanBoxWiring.test.mjs
//
// -----------------------------------------------------------------------------
//
// REUSE IN FUTURE PROJECTS
//
//   1. Salon booking app: same wiring checks for your admin page.
//
//   2. School fee tracker: same.
//
//   Copy checklist: copy the test, change the file paths and patterns, run it. Rahisisha-specific: the wording and brand colours. General: the structure.
//
// -----------------------------------------------------------------------------
//
// WHEN SOMETHING GOES WRONG
//
//   How to use this when a test fails: read the test name as a sentence, find its REAL LIFE line.
//   Test 1 fails: the box was removed from the page or moved above Actions.
//   Test 2 fails: someone typed a price or limit into the box, or removed a shared piece.
//   Test 3 fails: the API call changed shape; the API will refuse it.
//   Test 4 fails: the dialog has its own reason numbers again.
//
// -----------------------------------------------------------------------------
//
// EXPLAINED PIECE BY PIECE
//
//   Six tests: on the page, shared pieces, the API call, the dialog, the summary and receipts, the deleted shop.
//
// =============================================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

// WHAT THIS IS: read a source file as text, and check a file exists (paths are from apps/web).
const src = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const exists = (p) => existsSync(new URL('../' + p, import.meta.url));

// REAL LIFE: if the box is not on the shop page, head office has no way to change a plan.
test('1. the shop page shows the Plan box under the Actions box and reloads after it', () => {
  const page = src('src/app/admin/(panel)/shops/[id]/ShopDetail.js');
  assert.match(page, /import ShopPlanBox from/);
  assert.match(page, /<ShopPlanBox shop=\{shop\} onDone=\{reload\} \/>/);
  assert.ok(page.indexOf('<ShopActions') < page.indexOf('<ShopPlanBox'));
});

// REAL LIFE: the box must use the shared pieces, or a copy of the rules would drift away from the others.
test('2. the box uses the shared rule, price list, field and button (no copies)', () => {
  const box = src('src/components/admin/ShopPlanBox.js');
  assert.match(box, /checkPlanForm\(/);
  assert.match(box, /PLAN_CHOICES\.map/);
  assert.match(box, /<AdminField/);
  assert.match(box, /<AdminButton type="submit"/);
  assert.match(box, /adminApi\.changeShopPlan\(/);
  assert.match(box, /REASON_MAX/);
  // No copy of the price list: the names and prices come only from PLAN_CHOICES (a note or placeholder may mention a payment, so we look for list-like code, not any "KES").
  assert.doesNotMatch(box, /monthlyKes|name: 'Duka'|name: 'Biashara'|price: 'KES/);
  assert.doesNotMatch(box, /=\s*5;|=\s*500;/);
});

// REAL LIFE: the call must go to the plan address with the plan word and the reason, or the API refuses it.
test('3. changeShopPlan posts the plan word and the reason to /plan', () => {
  const api = src('src/lib/admin/adminApi.js');
  assert.match(api, /changeShopPlan\(id, plan, reason\) \{ return shopAction\(id, 'plan', reason, \{ plan \}\); \}/);
  assert.match(api, /JSON\.stringify\(\{ reason, \.\.\.extra \}\)/);
});

// REAL LIFE: the confirm dialog (suspend, verify) and the Plan box must keep ONE reason rule.
test('4. the confirm dialog uses the shared reason rule instead of its own numbers', () => {
  const dialog = src('src/components/admin/ReasonDialog.js');
  assert.match(dialog, /from '\.\.\/\.\.\/lib\/admin\/reasonRules'/);
  assert.match(dialog, /reasonError\(clean\)/);
  assert.doesNotMatch(dialog, /const REASON_(MIN|MAX) =/);
});

// REAL LIFE: head office must see "Biashara" not "growth", and "Duka to Biashara" in the receipts.
test('5. the summary shows the plan name and the receipts show the from-to line', () => {
  assert.match(src('src/components/admin/ShopSummary.js'), /planName\(shop\.plan\)/);
  assert.match(src('src/components/admin/ReceiptsList.js'), /receiptDetail\(r\)/);
});

// REAL LIFE: a deleted shop must not show a box that can only fail.
test('6. a deleted shop shows no Plan box', () => {
  assert.match(src('src/components/admin/ShopPlanBox.js'), /shop\.status === 'deleted'\) return null/);
  assert.ok(exists('src/components/admin/ShopPlanBox.js'));
});
