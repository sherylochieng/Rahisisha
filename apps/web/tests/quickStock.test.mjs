// =============================================================================
// FILE: apps/web/tests/quickStock.test.mjs   (Week 30 Day 3, Products page, step 2a)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/tests/quickStock.test.md  (its guide)
//   apps/web/src/lib/quickStock.js  (the file under test)
//   apps/web/package.json  (npm test runs node --test)
//
// WHY THIS FILE EXISTS
//   Pins down which boxes the quick stock panel shows, what it validates, and that saving changes only stock numbers and nothing else on the product.
//
// WHY IMPORTANT
//   Quick stock saves through the same table as the full form. A mistake could overwrite prices or rename choices.
//
// DANGER (what breaks without it)
//   Without it, a change could send the wrong body to the API: wiped prices, lost choices, or stock saved as text.
//
// WHAT IT SOLVES
//   15 checks, one sentence each: a product with choices shows one box per choice, labelled; a plain product shows one box, In total; a product never counted starts blank; option names with no rows say the choices must be added on Edit ...
//
// SYSTEM DESIGN PRINCIPLE
//   Functional core: decisions in pure functions; the hook only holds state. Defence in depth with the server's own checks.
//
// RULES
//   Plain `node --test`; imports end in .js; each test has a REAL LIFE comment; fixtures have a WHAT THIS IS comment.
//
// PRACTICAL EXAMPLE
//   applyQuickStock(sizes, { rowKey: '12' }) returns a NEW sheet where only that row's stock is 12.
//
// DECISIONS
//   Tests read like sentences so a failure explains itself. Pure data, no network.
//
// WHERE USED
//   `npm test` in apps/web, and CI.
//
// TRADEOFFS
//   + Instant and exact. - Does not draw the screen (the page build does that).
//
// HOW TO USE
//   cd apps/web ; node --test tests/quickStock.test.mjs   (or npm test for the whole suite)
//
// WHEN A TEST FAILS
//   Read the test name as a sentence, find its REAL LIFE line right above it, fix the rule in the file under test (never the test to match a bug).
// =============================================================================
// EXPLAINED PIECE BY PIECE
//   1. THE TOOLS: imports and the ready-made data (each has a WHAT THIS IS line).
//   2. THE CHECKS: each test() is one sentence, with a REAL LIFE line above it.
//   3. IF ONE FAILS: see WHEN A TEST FAILS above.
// =============================================================================

import test from 'node:test';
import assert from 'node:assert/strict';

import { sizesFromApi, sizesToBody } from '../src/lib/sizesTable.js';
import {
  PLAIN_KEY, quickStockModel, initialValues, applyQuickStock, validateQuickStock,
  quickStockBody, isDirty, bumpValue, cleanTyped, choiceStatus,
} from '../src/lib/quickStock.js';

// WHAT THIS IS: A product with two kinds of choice, as GET /products/:id/variants answers it.
const WITH_CHOICES = {
  option1_name: 'Size',
  option2_name: 'Colour / Pattern',
  variants: [
    { id: 'v1', updated_at: '2026-11-01T10:00:00Z', option1_value: 'S', option2_value: 'Red / Checked', stock: 3, price_cents: null },
    { id: 'v2', updated_at: '2026-11-01T10:00:00Z', option1_value: 'M', option2_value: 'Red / Checked', stock: 9, price_cents: 25000 },
  ],
};
// WHAT THIS IS: A product with one plain stock number (no choices).
const PLAIN = { option1_name: null, option2_name: null, variants: [{ id: 'p1', updated_at: '2026-11-01T10:00:00Z', option1_value: null, option2_value: null, stock: 7, price_cents: null }] };
// WHAT THIS IS: A product never counted.
const EMPTY = { option1_name: null, option2_name: null, variants: [] };

const keysOf = (sizes) => sizes.rows.map((r) => r.key);

// REAL LIFE: the panel must show one box per choice, named the way the owner named them.
test('1. a product with choices shows one box per choice, labelled', () => {
  const m = quickStockModel(sizesFromApi(WITH_CHOICES));
  assert.equal(m.kind, 'rows');
  assert.deepEqual(m.items.map((i) => [i.label, i.value]), [['S, Red / Checked', '3'], ['M, Red / Checked', '9']]);
});

// REAL LIFE: a product with no choices has one number for the whole product.
test('2. a plain product shows one box, In total', () => {
  const m = quickStockModel(sizesFromApi(PLAIN));
  assert.equal(m.kind, 'plain');
  assert.deepEqual(m.items, [{ key: PLAIN_KEY, label: 'In total', value: '7' }]);
});

// REAL LIFE: "Count stock" on a product never counted starts with an empty box, not a fake 0.
test('3. a product never counted starts blank', () => {
  const m = quickStockModel(sizesFromApi(EMPTY));
  assert.equal(m.kind, 'plain');
  assert.equal(m.items[0].value, '');
});

// REAL LIFE: choices named but not listed: the panel cannot invent rows; it sends the owner to Edit.
test('4. option names with no rows say the choices must be added on Edit', () => {
  const m = quickStockModel(sizesFromApi({ option1_name: 'Size', option2_name: null, variants: [] }));
  assert.equal(m.kind, 'needs-choices');
  assert.deepEqual(m.items, []);
});

// REAL LIFE: correcting one number after a sale must not touch prices, names or ids.
test('5. only stock numbers change; names, prices and ids are kept', () => {
  const sizes = sizesFromApi(WITH_CHOICES);
  const [k1] = keysOf(sizes);
  const body = quickStockBody(sizes, { [k1]: '1' });
  const original = sizesToBody(sizes);
  assert.equal(body.variants[0].stock, 1);
  assert.equal(body.variants[1].stock, 9);
  assert.deepEqual({ ...body.variants[0], stock: 0 }, { ...original.variants[0], stock: 0 });
  assert.deepEqual(body.variants[1], original.variants[1]);
  assert.equal(body.variants[0].id, 'v1');
  assert.equal(body.variants[1].priceCents, 25000);
  assert.equal(body.option1Name, 'Size');
  assert.equal(body.option2Name, 'Colour / Pattern');
});

// REAL LIFE: the function must not secretly change the screen state it was given.
test('6. applying numbers returns a new object and leaves the original alone', () => {
  const sizes = sizesFromApi(WITH_CHOICES);
  const before = JSON.stringify(sizes);
  const [k1] = keysOf(sizes);
  const next = applyQuickStock(sizes, { [k1]: '50' });
  assert.notEqual(next, sizes);
  assert.equal(JSON.stringify(sizes), before);
  assert.equal(next.rows[0].stock, '50');
});

// REAL LIFE: counting a product for the first time saves one plain row.
test('7. counting a never-counted product makes one plain stock row', () => {
  const sizes = sizesFromApi(EMPTY);
  const body = quickStockBody(sizes, { [PLAIN_KEY]: '12' });
  assert.deepEqual(body, { option1Name: null, option2Name: null, variants: [{ option1Value: null, option2Value: null, stock: 12, priceCents: null }] });
});

// REAL LIFE: a plain product keeps its row id, or saving would replace the row and lose its history.
test('8. a plain product keeps its row id when saved', () => {
  const sizes = sizesFromApi(PLAIN);
  const body = quickStockBody(sizes, { [PLAIN_KEY]: '5' });
  assert.equal(body.variants[0].id, 'p1');
  assert.equal(body.variants[0].stock, 5);
});

// REAL LIFE: a choice cannot be left blank, or buyers would see it as having stock "unknown".
test('9. a blank or invalid number on a choice is refused, beside that box', () => {
  const sizes = sizesFromApi(WITH_CHOICES);
  const [k1, k2] = keysOf(sizes);
  const blank = validateQuickStock(sizes, { [k1]: '', [k2]: '4' });
  assert.equal(blank.ok, false);
  assert.deepEqual(Object.keys(blank.errors), [k1]);
  assert.equal(validateQuickStock(sizes, { [k1]: '100001' }).ok, false);
  assert.equal(validateQuickStock(sizes, { [k1]: '0', [k2]: '100000' }).ok, true);
});

// REAL LIFE: a plain product may be cleared back to "not counted"; that is a real choice.
test('10. a plain product may be left blank (not counted)', () => {
  assert.equal(validateQuickStock(sizesFromApi(PLAIN), { [PLAIN_KEY]: '' }).ok, true);
  assert.equal(validateQuickStock(sizesFromApi(PLAIN), { [PLAIN_KEY]: '1.5' }).ok, false);
});

// REAL LIFE: Save is only useful when something changed; it must not be lit for nothing.
test('11. dirty means at least one number differs from what was loaded', () => {
  const sizes = sizesFromApi(WITH_CHOICES);
  const model = quickStockModel(sizes);
  const values = initialValues(model);
  assert.equal(isDirty(model, values), false);
  const [k1] = keysOf(sizes);
  assert.equal(isDirty(model, { ...values, [k1]: '4' }), true);
  assert.equal(isDirty(model, { ...values, [k1]: '3' }), false);
});

// REAL LIFE: the + and - buttons: blank counts as 0, never negative, never above the limit.
test('12. plus and minus stay between 0 and 100000, and blank counts as 0', () => {
  assert.equal(bumpValue('5', 1), '6');
  assert.equal(bumpValue('5', -1), '4');
  assert.equal(bumpValue('0', -1), '0');
  assert.equal(bumpValue('', 1), '1');
  assert.equal(bumpValue('', -1), '0');
  assert.equal(bumpValue('100000', 1), '100000');
  assert.equal(bumpValue('abc', 1), '1');
});

// REAL LIFE: the owner pastes "1,200 pcs" or types a minus; only digits may stay.
test('13. typing keeps only digits, at most six', () => {
  assert.equal(cleanTyped('1,200 pcs'), '1200');
  assert.equal(cleanTyped('-5'), '5');
  assert.equal(cleanTyped('1234567'), '123456');
  assert.equal(cleanTyped(''), '');
});

// REAL LIFE: the small "Low" / "Sold out" word beside a box helps her see what to restock while typing.
test('14. the word beside a box appears only for low or sold out', () => {
  assert.equal(choiceStatus('10'), null);
  assert.equal(choiceStatus(''), null);
  assert.equal(choiceStatus('0').tone, 'out');
  assert.equal(choiceStatus('2').tone, 'low');
  assert.equal(choiceStatus('3').tone, 'low');
  assert.equal(choiceStatus('4'), null);
});

// REAL LIFE: a key that is not in the product must not add a phantom row or change another.
test('15. an unknown key is ignored', () => {
  const sizes = sizesFromApi(WITH_CHOICES);
  const next = applyQuickStock(sizes, { 'no-such-row': '9' });
  assert.equal(JSON.stringify(sizesToBody(next)), JSON.stringify(sizesToBody(sizes)));
});
