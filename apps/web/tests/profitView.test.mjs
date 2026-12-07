// =============================================================================
// FILE: apps/web/tests/profitView.test.mjs   (Week 31 Day 1, Batch C3: profit and best earners, web part)
// =============================================================================
//
// RELATED FILES
//   - apps/web/docs/tests/profitView.test.md ........ this file's guide (including "how to use this when a test fails")
//   - apps/web/src/lib/profitView.js ................ the rules under test
//   - apps/web/src/lib/salesView.js ................. kes and bestSellerHref, reused by the rules
//   - apps/api/tests/profit.happy-path.test.js ...... the API side that produces the data shape used here
//
// WHY THIS FILE EXISTS   profitView decides which situation a shop is in and every sentence the Best earners card shows.
//   These tests pin all of it without a browser.
// WHY IMPORTANT   A fake "0%" or a loss shown as a gain would send an owner to restock the wrong things.
// DANGER   Pure functions only. How the card LOOKS is guarded by bestEarnersLayout.test.mjs and by eye.
// HOW TO USE   cd apps/web && node --test tests/profitView.test.mjs     Expect: all pass.
// REUSE IN FUTURE PROJECTS   Salon app or farm marketplace: copy with profitView.js and rename the words.
// WHEN SOMETHING GOES WRONG   See the guide: find the failing test name in its table.
// =============================================================================

import test from 'node:test';
import assert from 'node:assert/strict';

import { profitPath, profitCardView, signedKes, percentText, PROFIT_PERIOD, PROFIT_LIMIT } from '../src/lib/profitView.js';

// WHAT THIS IS: a typical API answer for a shop with costs, shaped exactly like GET /v1/sales/profit.
const answer = (over = {}) => ({
  period: 'month',
  profitCents: 4230000,
  countedSalesCents: 11000000,
  marginPercent: 38,
  topEarners: [
    { name: 'Floral dress', sold: 16, countedUnits: 16, profitCents: 1440000, marginPercent: 40 },
    { name: 'Kitenge top', sold: 14, countedUnits: 14, profitCents: 980000, marginPercent: 35 },
  ],
  missingCost: { products: 0, units: 0 },
  ...over,
});

// REAL LIFE: the card must ask the API for exactly this month and five products, in one place.
test('the request address is this month and five products', () => {
  assert.equal(PROFIT_PERIOD, 'month');
  assert.equal(PROFIT_LIMIT, 5);
  assert.equal(profitPath(), '/sales/profit?period=month&limit=5');
});

// REAL LIFE: the headline numbers the owner reads first.
test('ready: profit and margin words, and one row per earner with rank, profit, margin and a link', () => {
  const v = profitCardView(answer());
  assert.equal(v.state, 'ready');
  assert.equal(v.profitText, 'KES 42,300');
  assert.equal(v.marginText, '38%');
  assert.equal(v.rows.length, 2);
  assert.deepEqual(
    { rank: v.rows[0].rank, name: v.rows[0].name, profitText: v.rows[0].profitText, marginText: v.rows[0].marginText, isLoss: v.rows[0].isLoss },
    { rank: 1, name: 'Floral dress', profitText: 'KES 14,400', marginText: '40%', isLoss: false }
  );
  assert.match(v.rows[0].href, /^\/products\?/);
  assert.match(v.rows[0].href, /Floral/);
  assert.equal(v.note, null);
});

// REAL LIFE: a new shop with no sales: a friendly sentence, not "KES 0 at 0%".
test('empty: no sales this month gives the invitation sentence', () => {
  const v = profitCardView(answer({ profitCents: 0, marginPercent: null, topEarners: [], missingCost: { products: 0, units: 0 } }));
  assert.equal(v.state, 'empty');
  assert.match(v.message, /after your first paid order/);
  assert.equal(v.note, null);
});

// REAL LIFE: sales exist but no cost was ever typed: say what to do instead of showing a fake zero.
test('needsCost: sales but no costs gives the add-costs message and the note', () => {
  const v = profitCardView(answer({ profitCents: 0, marginPercent: null, topEarners: [], missingCost: { products: 3, units: 9 } }));
  assert.equal(v.state, 'needsCost');
  assert.match(v.message, /Add your cost prices/);
  assert.equal(v.marginText, '-');
  assert.ok(v.note);
});

// REAL LIFE: some products have costs, some not: the orange note tells the owner honestly.
test('the note appears with the right words for one product and for many', () => {
  const one = profitCardView(answer({ missingCost: { products: 1, units: 1 } })).note;
  assert.equal(one.text, '1 product sold this month has no cost yet, so some sales are left out.');
  assert.equal(one.linkText, 'Add costs');
  assert.equal(one.href, '/products');
  const many = profitCardView(answer({ missingCost: { products: 5, units: 12 } })).note;
  assert.equal(many.text, '5 products sold this month have no cost yet, so some sales are left out.');
});

// REAL LIFE: the API request failed (for example still deploying): the Overview must still open.
test('unavailable: a missing or broken answer degrades quietly and never throws', () => {
  for (const bad of [null, undefined, 'oops', 42, {}, { topEarners: 'no' }]) {
    const v = profitCardView(bad);
    assert.equal(v.state, 'unavailable');
    assert.match(v.message, /not available right now/);
    assert.deepEqual(v.rows, []);
  }
});

// REAL LIFE: a product that sells below its cost must not look like a gain.
test('a loss shows with a minus and is flagged', () => {
  const v = profitCardView(answer({
    profitCents: -20000, marginPercent: -20,
    topEarners: [{ name: 'Loss leader', sold: 2, countedUnits: 2, profitCents: -20000, marginPercent: -20 }],
  }));
  assert.equal(v.profitText, '-KES 200');
  assert.equal(v.marginText, '-20%');
  assert.equal(v.rows[0].profitText, '-KES 200');
  assert.equal(v.rows[0].isLoss, true);
});

test('money and percent words', () => {
  assert.equal(signedKes(60000), 'KES 600');
  assert.equal(signedKes(-60000), '-KES 600');
  assert.equal(signedKes(0), 'KES 0');
  assert.equal(signedKes(123450), 'KES 1,234.50');
  assert.equal(signedKes(undefined), 'KES 0');
  assert.equal(percentText(40), '40%');
  assert.equal(percentText(0), '0%');
  assert.equal(percentText(null), '-');
  assert.equal(percentText(undefined), '-');
});

// REAL LIFE: a product name with odd characters must still link safely to the Products search.
test('a name with spaces or symbols is encoded in the link', () => {
  const v = profitCardView(answer({ topEarners: [{ name: 'Tom & Jerry set', sold: 1, countedUnits: 1, profitCents: 100, marginPercent: 10 }] }));
  assert.ok(!v.rows[0].href.includes(' '));
  assert.ok(!v.rows[0].href.includes('& '));
});
