// =============================================================================
// FILE: apps/web/tests/productAttention.test.mjs   (Week 30 Day 5, Products page revamp, batch A)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/tests/productAttention.test.md   its guide
//   apps/web/src/lib/productAttention.js   the file under test
//   apps/web/src/lib/productsView.js   rowView(): the tests feed it real product rows so the two files stay in step
//   apps/web/tests/productsView.test.mjs   the existing tests of rowView
//
// WHY THIS FILE EXISTS
//   Proves the warning strip on each product card: which problem wins, the words, the button, the colour and what
//   a healthy or archived product gets (nothing).
// WHY IMPORTANT
//   A missed strip means a sold-out product nobody notices; a wrong strip nags the owner about nothing.
// DANGER
//   1. Never fake the `view` by hand when you can use rowView(): the tests below do, so a rowView change shows up here.
//   2. Pure functions only: no network, no React.
// HOW TO USE
//   cd apps/web && node --test tests/productAttention.test.mjs
// WHEN A TEST FAILS
//   Read the test name as a sentence, find its REAL LIFE line, fix attentionFor (or rowView if the stock word changed).
// SYSTEM DESIGN
//   Test layer for a lib file (functional core). Plain `node --test`, imports end in .js.
// REUSE IN FUTURE PROJECTS
//   Copy the `row()` helper idea: build the test input through the real view function, then assert the decision.
// =============================================================================

import test from 'node:test';
import assert from 'node:assert/strict';

import { attentionFor } from '../src/lib/productAttention.js';
import { rowView } from '../src/lib/productsView.js';

// WHAT THIS IS: a product row as the API returns it, with only the fields the tests change.
// Defaults: active, counted, 18 in stock, enough stock (label ok).
function row(over = {}) {
  return { status: 'active', list_in_marketplace: true, image_url: 'x', stock_total: 18, stock_label: 'in_stock', sizes_count: 1, ...over };
}

// REAL LIFE: a product with plenty of stock needs no warning.
test('a healthy product has no strip', () => {
  assert.equal(attentionFor(rowView(row())), null);
});

// REAL LIFE: nothing left: the loudest strip, red, with a Restock button.
test('sold out is red with a Restock button', () => {
  const a = attentionFor(rowView(row({ stock_total: 0, stock_label: 'sold_out' })));
  assert.deepEqual(a, { kind: 'out', tone: 'red', text: 'Sold out: buyers see "Sold out"', button: 'Restock', action: 'stock' });
});

// REAL LIFE: 2 left: orange, and the owner reads the number on the strip itself.
test('running low is orange and shows how many are left', () => {
  const a = attentionFor(rowView(row({ stock_total: 2, stock_label: 'low' })));
  assert.equal(a.kind, 'low');
  assert.equal(a.tone, 'orange');
  assert.equal(a.text, 'Running low: 2 in stock');
  assert.equal(a.button, 'Restock');
  assert.equal(a.action, 'stock');
});

// REAL LIFE: sizes are counted per choice; the strip keeps the "in 3 choices" words rowView writes.
test('running low keeps the choices words from rowView', () => {
  const a = attentionFor(rowView(row({ stock_total: 2, stock_label: 'low', sizes_count: 3 })));
  assert.equal(a.text, 'Running low: 2 in stock in 3 choices');
});

// REAL LIFE: never counted is NOT sold out. It is orange and asks the owner to count.
test('never counted is orange with a Count stock button, not red', () => {
  const a = attentionFor(rowView(row({ stock_total: null, stock_label: null })));
  assert.equal(a.kind, 'none');
  assert.equal(a.tone, 'orange');
  assert.equal(a.button, 'Count stock');
  assert.equal(a.action, 'stock');
});

// REAL LIFE: a hidden product is information, not an alarm: grey, and the button flips the Visible switch.
test('hidden is grey with a Show it button that flips the switch', () => {
  const a = attentionFor(rowView(row({ status: 'draft' })));
  assert.deepEqual(a, { kind: 'hidden', tone: 'grey', text: 'Hidden from buyers', button: 'Show it', action: 'visible' });
});

// REAL LIFE: archived on purpose: do not nag.
test('an archived product has no strip', () => {
  assert.equal(attentionFor(rowView(row({ status: 'archived', stock_total: 0, stock_label: 'sold_out' }))), null);
});

// REAL LIFE: a hidden product that is also sold out shows the stock problem first (it matters when it is shown again).
test('the stock problem wins over hidden', () => {
  const a = attentionFor(rowView(row({ status: 'draft', stock_total: 0, stock_label: 'sold_out' })));
  assert.equal(a.kind, 'out');
});

// REAL LIFE: sold out beats low, low beats not counted: only the most urgent strip shows.
test('priority is out, then low, then none, then hidden', () => {
  const kinds = [
    row({ stock_total: 0, stock_label: 'sold_out' }),
    row({ stock_total: 2, stock_label: 'low' }),
    row({ stock_total: null, stock_label: null }),
    row({ status: 'draft' }),
  ].map((r) => attentionFor(rowView(r)).kind);
  assert.deepEqual(kinds, ['out', 'low', 'none', 'hidden']);
});

// REAL LIFE: the owner shows a hidden product; the strip must follow the LIVE switch, not the old server row.
test('flipping Visible on (live view) removes the hidden strip', () => {
  const live = rowView({ ...row({ status: 'draft' }), status: 'active' });
  assert.equal(attentionFor(live), null);
});

// REAL LIFE: a missing view (a bug upstream) must not crash the whole Products page.
test('no view means no strip, not a crash', () => {
  assert.equal(attentionFor(null), null);
  assert.equal(attentionFor(undefined), null);
});
