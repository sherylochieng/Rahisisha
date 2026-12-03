# productAttention.test.mjs: tests of the product warning strip rules

**FILE:** `apps/web/tests/productAttention.test.mjs`   **Added in:** Week 30 Day 5, batch A
**RELATED FILES:** [productAttention.test.mjs](../../tests/productAttention.test.mjs) (the tests) · [productAttention.js](../../src/lib/productAttention.js) (under test) · [productAttention.md](../src/lib/productAttention.md) · [productsView.js](../../src/lib/productsView.js) (rowView builds the input) · [productsView.test.md](productsView.test.md)

## WHAT THIS IS
11 plain `node --test` tests for the warning strip each product card may wear. The input is built with the real `rowView()`, so if the stock words change, these tests notice.

## HOW TO RUN
```
cd apps/web
node --test tests/productAttention.test.mjs
```

## HOW TO USE THIS WHEN A TEST FAILS
Read the test name as a sentence, find its row, see who is hurt, fix `attentionFor` (or `rowView` if the stock word changed).

| Test (as a sentence) | Who is affected if it fails | Urgency | Where to look |
|---|---|---|---|
| a healthy product has no strip | owners see warnings on good products | medium | the final `return null` |
| sold out is red with a Restock button | a sold-out product is not noticed | high | the `out` case |
| running low is orange and shows how many are left | owner restocks too late | high | the `low` case |
| running low keeps the choices words | sizes products show a vague number | low | `view.stock.detail` |
| never counted is orange with Count stock, not red | an uncounted product is called sold out | high | the `none` case |
| hidden is grey with Show it that flips the switch | owner cannot show a hidden product in one tap | medium | the `hidden` case, `action: 'visible'` |
| an archived product has no strip | owner is nagged about products they put away | medium | the first line (`Archived`) |
| the stock problem wins over hidden | a hidden sold-out product hides its stock problem | medium | the order of the checks |
| priority is out, low, none, hidden | two strips or the wrong one wins | high | the order of the checks |
| flipping Visible on (live view) removes the hidden strip | strip stays after the owner fixed it | medium | `ProductRow` must pass the live view |
| no view means no strip, not a crash | the whole Products page crashes | high | the first line (`!view`) |

## WHEN SOMETHING GOES WRONG
- All stock tests fail: `rowView` changed its `stock.tone` words (`productsView.js`).
- Only the live-view test fails: the function started reading raw product fields instead of the view.

## REUSE IN FUTURE PROJECTS
Copy the `row()` helper idea: build the input through the real view function, then assert the decision. Useful for any "one warning per card" feature (a salon's unconfirmed bookings, a school's overdue pupils).

## LINE BY LINE
```js
import { attentionFor } from '../src/lib/productAttention.js';
import { rowView } from '../src/lib/productsView.js';
```
The function under test and the real `rowView`, so the input is exactly what a product card really produces.
```js
function row(over = {}) {
  return { status: 'active', list_in_marketplace: true, image_url: 'x', stock_total: 18, stock_label: 'in_stock', sizes_count: 1, ...over };
}
```
A helper that builds a product row as the API returns it: active, counted, 18 in stock. Each test changes only what it needs through `over`. Real life: the Poster product, which is healthy.
```js
test('a healthy product has no strip', () => { assert.equal(attentionFor(rowView(row())), null); });
```
A healthy product must wear nothing, or every card would look like a problem.
```js
test('sold out is red with a Restock button', ...);    // stock_total 0, stock_label 'sold_out'
test('running low is orange and shows how many are left', ...);   // 'Running low: 2 in stock'
test('running low keeps the choices words from rowView', ...);    // 'in 3 choices'
test('never counted is orange with a Count stock button, not red', ...);
```
The three stock warnings with their colour, words and button. The last one proves "never counted" is not treated as "sold out".
```js
test('hidden is grey with a Show it button that flips the switch', ...);   // action: 'visible'
test('an archived product has no strip', ...);
```
Hidden is information (grey, one-tap Show it). Archived is silent even when its stock is 0.
```js
test('the stock problem wins over hidden', ...);
test('priority is out, then low, then none, then hidden', ...);
```
Only one strip, the most important. The second test builds four products and checks their kinds in order.
```js
test('flipping Visible on (live view) removes the hidden strip', () => {
  const live = rowView({ ...row({ status: 'draft' }), status: 'active' });
  assert.equal(attentionFor(live), null);
});
```
`ProductRow` passes the optimistic switch value to `rowView`; this proves the strip follows the live view and vanishes when the owner shows the product.
```js
test('no view means no strip, not a crash', () => { assert.equal(attentionFor(null), null); assert.equal(attentionFor(undefined), null); });
```
A missing view from a bug upstream must not crash the whole Products page.

## IF YOU ONLY READ THIS PART
11 tests, no network. They prove each warning (colour, words, button, action), the priority order, that archived and healthy products get nothing, and that the strip follows the live switch.
