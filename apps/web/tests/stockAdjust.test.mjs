// =============================================================================
// FILE: apps/web/tests/stockAdjust.test.mjs   (Week 30 Day 5, Batch C1c web: Update stock)
// RELATED FILES: apps/web/src/lib/stockAdjust.js (what it tests), apps/web/src/lib/stockView.js (historyView tag),
//                apps/web/docs/tests/stockAdjust.test.md (guide), apps/web/tests/stockView.test.mjs (older stock tests),
//                apps/api/src/services/stockMovements.service.js (the reason words must agree)
// WHY THIS FILE EXISTS: Add, Reduce and Count rules, the preview and the history tags are plain functions; these tests pin them without a browser.
// WHERE USED: cd apps/web && node --test tests/stockAdjust.test.mjs
// WHEN SOMETHING GOES WRONG: read the test name as a sentence, then the REAL LIFE line above it.
// =============================================================================

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  UPDATE_TABS, TAB_WORDS, REDUCE_REASONS, DEFAULT_REDUCE_REASON, reasonLabel,
  checkQuantityForTab, stockPreview, movementTag,
} from '../src/lib/stockAdjust.js';
import { historyView, recentView } from '../src/lib/stockView.js';

// REAL LIFE: the three tabs you asked for, in your words and your order.
test('1. the tabs are Add stock, Reduce stock, Count stock and each has its own words', () => {
  assert.deepEqual(UPDATE_TABS.map((t) => t.value), ['add', 'reduce', 'count']);
  assert.equal(UPDATE_TABS[0].label, '+ Add stock');
  assert.equal(UPDATE_TABS[1].label, '− Reduce stock');
  assert.equal(UPDATE_TABS[2].label, 'Count stock');
  assert.equal(TAB_WORDS.add.quantityLabel, 'How many items are you adding?');
  assert.equal(TAB_WORDS.reduce.quantityLabel, 'How many items are you reducing?');
  assert.equal(TAB_WORDS.count.quantityLabel, 'How many are on the shelf now?');
  assert.equal(TAB_WORDS.reduce.notePlaceholder, 'Strap broke while packing');
  assert.match(TAB_WORDS.count.hint, /does not match what you see on your shelf/);
  assert.equal(TAB_WORDS.add.hint, '');
});

// REAL LIFE: a word the API refuses would make Reduce stock fail for a real shop.
test('2. the reasons are the five the API allows, and the API file still lists the same words', () => {
  assert.deepEqual(REDUCE_REASONS.map((r) => r.value), ['damaged', 'lost', 'counted_again', 'returned_to_supplier', 'other']);
  assert.equal(DEFAULT_REDUCE_REASON, 'damaged');
  assert.equal(reasonLabel('returned_to_supplier'), 'Returned to supplier');
  assert.equal(reasonLabel('stock_count'), '');
  // The API source is read as text: every word the web offers must appear in the API's REDUCE_REASONS line.
  const api = readFileSync(new URL('../../api/src/services/stockMovements.service.js', import.meta.url), 'utf8');
  const line = api.split('\n').find((l) => l.includes('REDUCE_REASONS') && l.includes('=')) ?? '';
  const block = api.slice(api.indexOf(line), api.indexOf(line) + 300);
  for (const r of REDUCE_REASONS) assert.ok(block.includes(r.value), `API list is missing ${r.value}`);
});

// REAL LIFE: you type 10 handbags arrived; letters, zero and silly numbers never reach the API.
test('3. Add: 1 up to 100,000, and the total may not pass 100,000', () => {
  assert.deepEqual(checkQuantityForTab('add', '10', 12), { ok: true, quantity: 10 });
  assert.equal(checkQuantityForTab('add', '', 12).ok, false);
  assert.equal(checkQuantityForTab('add', '0', 12).message, 'Enter 1 or more');
  assert.equal(checkQuantityForTab('add', '100001', 0).ok, false);
  assert.match(checkQuantityForTab('add', '10', 99995).message, /would pass 100,000/);
  assert.deepEqual(checkQuantityForTab('add', '12abc', 0), { ok: true, quantity: 12 });
});

// REAL LIFE: you have 3 handbags and type 5; you read the same sentence the API would send.
test('4. Reduce: never more than you have, with the exact sentence', () => {
  assert.deepEqual(checkQuantityForTab('reduce', '2', 3), { ok: true, quantity: 2 });
  assert.deepEqual(checkQuantityForTab('reduce', '3', 3), { ok: true, quantity: 3 });
  assert.equal(checkQuantityForTab('reduce', '5', 3).message, 'You only have 3, so you cannot reduce by 5');
  assert.equal(checkQuantityForTab('reduce', '1', 0).message, 'You only have 0, so you cannot reduce by 1');
  assert.equal(checkQuantityForTab('reduce', '0', 3).message, 'Enter 1 or more');
  assert.equal(checkQuantityForTab('reduce', '', 3).message, 'Enter how many you are reducing');
});

// REAL LIFE: "I looked and the shelf is empty" must be allowed: 0 is a real count.
test('5. Count: 0 is allowed, the top is 100,000', () => {
  assert.deepEqual(checkQuantityForTab('count', '0', 12), { ok: true, quantity: 0 });
  assert.deepEqual(checkQuantityForTab('count', '9', 12), { ok: true, quantity: 9 });
  assert.equal(checkQuantityForTab('count', '100001', 12).ok, false);
  assert.equal(checkQuantityForTab('count', '', 12).message, 'Enter how many are on the shelf now');
  assert.equal(checkQuantityForTab('nope', '1', 1).ok, false);
});

// REAL LIFE: the grey box under the number reads "Total stock now: 12" and then "after adding: 22".
test('6. the preview shows now and after for each tab, and stays quiet when empty', () => {
  const add = stockPreview('add', 12, '10');
  assert.equal(add.nowText, 'Total stock now: 12');
  assert.equal(add.afterText, 'after adding: 22');
  assert.equal(add.valid, true);
  assert.equal(stockPreview('reduce', 12, '2').afterText, 'after reducing: 10');
  assert.equal(stockPreview('count', 12, '9').afterText, 'after your count: 9');
  const quiet = stockPreview('add', 12, '');
  assert.deepEqual([quiet.valid, quiet.afterText, quiet.problem], [false, '', '']);
  const bad = stockPreview('reduce', 3, '5');
  assert.equal(bad.valid, false);
  assert.equal(bad.problem, 'You only have 3, so you cannot reduce by 5');
  assert.equal(stockPreview('add', undefined, '2').nowText, 'Total stock now: 0');
});

// REAL LIFE: the coloured tag is how you read a long list; each kind must have the right colour and words.
test('7. movementTag names and colours every kind of line', () => {
  assert.deepEqual(movementTag({ type: 'import', quantity: 10 }), { text: 'Added by you', tone: 'green' });
  assert.deepEqual(movementTag({ type: 'sale', quantity: -1 }), { text: 'Sold', tone: 'indigo' });
  assert.deepEqual(movementTag({ type: 'return', quantity: 1 }), { text: 'Returned by buyer', tone: 'amber' });
  assert.deepEqual(movementTag({ type: 'adjustment', reason: 'damaged', quantity: -2 }), { text: 'Reduced: Damaged', tone: 'red' });
  assert.deepEqual(movementTag({ type: 'adjustment', reason: 'returned_to_supplier', quantity: -2 }), { text: 'Reduced: Returned to supplier', tone: 'red' });
  assert.deepEqual(movementTag({ type: 'adjustment', reason: 'stock_count', quantity: -3, stockAfter: 9 }), { text: 'Counted 9, had 12', tone: 'blue' });
  assert.deepEqual(movementTag({ type: 'adjustment', reason: 'stock_count', quantity: 4 }), { text: 'Counted', tone: 'blue' });
  assert.deepEqual(movementTag({ type: 'adjustment', reason: 'first_count', quantity: 12 }), { text: 'First count', tone: 'gray' });
  assert.deepEqual(movementTag({}), { text: 'Stock changed', tone: 'gray' });
});

// REAL LIFE: lines written before this update have no reason; the first count of a product still reads "First count".
test('8. an old first-count line (no reason, note "First stock count") reads First count', () => {
  const old = { type: 'adjustment', reason: null, note: 'First stock count', quantity: 12 };
  assert.deepEqual(movementTag(old), { text: 'First count', tone: 'gray' });
  // another old adjustment with a different note stays a plain correction
  assert.deepEqual(movementTag({ type: 'adjustment', reason: null, note: 'oops', quantity: 1 }), { text: 'Stock corrected', tone: 'gray' });
});

// REAL LIFE: History and Recent changes get the tag from the same place, and the old note is not said twice.
test('9. historyView and recentView carry the tag and hide the repeated first-count note', () => {
  const h = historyView({ id: '1', type: 'adjustment', reason: 'damaged', quantity: -2, note: 'Strap broke', createdAt: '2026-12-03T14:20:00.000Z' });
  assert.deepEqual(h.tag, { text: 'Reduced: Damaged', tone: 'red' });
  assert.equal(h.quantityText, '-2');
  assert.equal(h.detail, 'Strap broke');
  const first = historyView({ id: '2', type: 'adjustment', reason: null, quantity: 12, note: 'First stock count', createdAt: '2026-12-03T14:20:00.000Z' });
  assert.equal(first.tag.text, 'First count');
  assert.equal(first.detail, '');
  const r = recentView({ id: '3', type: 'sale', quantity: -1, productName: 'Red dress', createdAt: '2026-12-03T14:20:00.000Z' });
  assert.equal(r.tag.text, 'Sold');
  assert.equal(r.productName, 'Red dress');
  assert.equal(r.detail, 'Paid order');
});
