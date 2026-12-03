# productAttention.js: which warning a product card gets

**FILE:** `apps/web/src/lib/productAttention.js`   **Added in:** Week 30 Day 5, Products page revamp, batch A
**RELATED FILES:** [productAttention.js](../../../src/lib/productAttention.js) (the code) · [productsView.js](../../../src/lib/productsView.js) (rowView makes the `view` it reads) · [productsView.md](productsView.md) · [ProductAttentionStrip.js](../../../src/components/owner/ProductAttentionStrip.js) (draws the strip) · [ProductAttentionStrip.md](../components/owner/ProductAttentionStrip.md) · [ProductRow.js](../../../src/components/owner/ProductRow.js) (calls it) · [AttentionBox.js](../../../src/components/owner/AttentionBox.js) (the summary box for the same problems) · [productAttention.test.mjs](../../../tests/productAttention.test.mjs) · [productAttention.test.md](../../tests/productAttention.test.md)

## 1. WHY THIS FILE EXISTS
The "Needs your attention" box says "1 product is running low" but not which one. This file lets each product card say it itself: a coloured strip (sold out, running low, no stock count, hidden) with the one button that fixes it.

## 2. WHY IMPORTANT
A sold-out or never-counted product loses sales silently. The strip makes problem products impossible to miss and puts the fix on the same card.

## 3. DANGER
1. Never call a never-counted product "Sold out". `rowView` already separates them (tone `none` vs `out`); this file trusts it.
2. An archived product gets NO strip: it was put away on purpose.
3. Only ONE strip per product, the most important.
4. It must be computed from the LIVE view (after the owner flips Visible), not the stale server row.

## 4. WHAT IT SOLVES
Real life: Kitenge dress has 2 left. Its card shows an orange strip "Running low: 2 in stock [Restock]". Amina taps Restock, types 20, and the strip disappears.

## 5. SYSTEM DESIGN
Layer: lib (pure). Flow: `product row -> rowView() -> attentionFor(view) -> ProductAttentionStrip`. In: the object from `rowView()`. Out: `null` or `{ kind, tone, text, button, action }`. Must never: fetch, flip a switch, choose Tailwind classes. Scale: 20 cards per page, a few comparisons each.

## 6. SYSTEM DESIGN PRINCIPLE
Functional core and imperative shell, single source of truth (stock words come from `rowView`), separation of concerns (what to say here, how it looks in the component).

## 7. RULES
1. Priority: sold out, running low, no stock count, hidden. First match wins.
2. tone: red = sold out; orange = low and not counted; grey = hidden.
3. action `stock` opens the card's stock panel; action `visible` flips the Visible switch on.
4. Archived and healthy products return `null`.

## 8. WHY IT IS USED
`ProductRow` calls it for every card. Without it the sentences, buttons and priority would sit in JSX where no test can check them.

## 9. PRACTICAL EXAMPLE
```js
attentionFor({ stock: { tone: 'low', detail: '2 in stock' }, visible: true, visibleWord: 'Visible to buyers' })
// { kind: 'low', tone: 'orange', text: 'Running low: 2 in stock', button: 'Restock', action: 'stock' }
```

## 10. DECISIONS
- One strip per card, not a list: one clear next step beats three warnings.
- Hidden is lowest priority and grey: hiding is often deliberate, so it informs and does not alarm.
- Button words live here (Restock / Count stock / Show it) so every screen uses the same words.

## 11. WHERE USED
`components/owner/ProductRow.js`.

## 12. TRADEOFFS
+ The owner sees the exact product and the fix on one card. - A shop with many problem products shows many strips; pills and the summary box still filter to one kind.

## 13. HOW TO USE
```js
import { attentionFor } from '../../lib/productAttention.js';
const attention = attentionFor(rowView(product));   // null or { kind, tone, text, button, action }
if (attention) { /* draw a strip with attention.text and a button labelled attention.button */ }
```

## 14. REUSE IN FUTURE PROJECTS
(a) **Salon booking app:** a booking card strip "Unconfirmed: client has not replied [Send reminder]".
(b) **School fee tracker:** a pupil card strip "Overdue 30 days [Send WhatsApp]".
Copy the file, replace the four cases and sentences, keep the shape `{ kind, tone, text, button, action }`. Copy checklist: this file, the strip component, the test. First test: `node --test tests/productAttention.test.mjs`. Specific to Rahisisha: stock tones and the Visible switch.

## 15. WHEN SOMETHING GOES WRONG
- **A sold-out product shows "Running low":** `rowView`'s `stock.tone` is wrong; check `stock_label` in the API row.
- **A strip stays after restocking:** the card still reads the old row; check `ProductRow` calls `router.refresh()` after saving (`useQuickStock` `onSaved`).
- **A hidden product has no strip:** it may be archived (`visibleWord` is 'Archived'), which is intended.

## 16. LINE BY LINE
```js
if (!view || view.visibleWord === 'Archived') return null;
```
No view (a bug upstream) or an archived product: no strip, and no crash.
```js
if (view.stock.tone === 'out') {
  return { kind: 'out', tone: 'red', text: 'Sold out: buyers see "Sold out"', button: 'Restock', action: 'stock' };
}
```
Most urgent: nothing left. Red. The button opens the stock panel.
```js
if (view.stock.tone === 'low') {
  return { kind: 'low', tone: 'orange', text: `Running low: ${view.stock.detail}`, button: 'Restock', action: 'stock' };
}
```
`detail` is "2 in stock" (or "2 in stock in 3 choices"), so the owner sees the number on the strip.
```js
if (view.stock.tone === 'none') {
  return { kind: 'none', tone: 'orange', text: "No stock count yet: buyers can't tell if it's available", button: 'Count stock', action: 'stock' };
}
```
Never counted is not sold out. It asks the owner to count.
```js
if (!view.visible) {
  return { kind: 'hidden', tone: 'grey', text: 'Hidden from buyers', button: 'Show it', action: 'visible' };
}
return null;
```
Hidden is information, grey, and its button flips the Visible switch. Anything else is healthy: no strip.

## 17. IF YOU ONLY READ THIS PART
`attentionFor(view)` returns the one warning a card deserves (sold out, low, not counted, hidden) or nothing. Archived and healthy products get nothing.
