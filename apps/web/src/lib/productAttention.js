// =============================================================================
// FILE: apps/web/src/lib/productAttention.js   (Week 30 Day 5, Products page revamp, batch A)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/src/lib/productAttention.md   its guide
//   apps/web/src/lib/productsView.js   rowView(): produces the `view` object this file reads (stock word and tone, visible word)
//   apps/web/src/components/owner/ProductAttentionStrip.js   draws the strip this file describes
//   apps/web/src/components/owner/ProductRow.js   calls attentionFor(view) for each product card
//   apps/web/src/components/owner/AttentionBox.js   the summary box at the top of the page (same four problems, counted)
//   apps/web/tests/productAttention.test.mjs   the tests of this file
//
// WHY THIS FILE EXISTS
//   The "Needs your attention" box at the top says "1 product is running low". The owner then has to hunt through the
//   list to find which one. This file lets each product card say it itself: a coloured strip across the top of the
//   card (sold out, running low, no stock count, hidden) with the one button that fixes it.
//
// WHY IMPORTANT
//   A sold-out or never-counted product loses sales silently. The strip makes the problem products impossible to miss
//   and puts the fix (Restock, Count stock, Show it) on the same card.
//
// DANGER
//   1. Never call a product that was never counted "Sold out": rowView already separates them (tone none vs out). This
//      file trusts rowView and must not re-derive stock from raw numbers.
//   2. An archived product gets NO strip: it was removed on purpose, a warning would nag the owner about nothing.
//   3. Only one strip per product, the most important one, so a card never looks like a Christmas tree.
//   4. The result must be computed from the LIVE view (after the owner flips the Visible switch), not from the stale
//      server row, or the strip would not disappear when the product is shown again.
//
// WHAT IT SOLVES
//   Real life: Kitenge dress has 2 left. Its card shows an orange strip "Running low: 2 in stock" with a Restock
//   button. Amina taps Restock, types 20, and the strip disappears.
//
// SYSTEM DESIGN
//   Layer: lib (pure function, no React, no network).
//   Flow:  product row -> rowView() -> attentionFor(view) -> ProductAttentionStrip draws it (ProductRow wires the button)
//   In:    the object returned by rowView() ({ stock: { word, tone, detail }, visible, visibleWord, ... }).
//   Out:   null (healthy product) or { kind, tone, text, button, action }.
//   Must never: fetch, flip a switch, or choose Tailwind classes (the component maps tone to colours).
//   Scale: runs once per visible card (20 per page), a few comparisons each.
//
// SYSTEM DESIGN PRINCIPLE
//   Functional core and imperative shell (pure decision here, clicks in the component), single source of truth (stock
//   words come from rowView), separation of concerns (what to say here, how it looks in the component).
//
// RULES
//   1. Priority: sold out, then running low, then no stock count, then hidden. First match wins.
//   2. tone is red for sold out, orange for low and not counted, grey for hidden.
//   3. action 'stock' opens the stock panel on the card; action 'visible' flips the Visible to buyers switch on.
//   4. Archived products and healthy products return null.
//
// WHY IT IS USED
//   ProductRow calls it for every card. Without it the four sentences, the four buttons and the priority would sit
//   inside JSX where no test can check them.
//
// PRACTICAL EXAMPLE
//   attentionFor({ stock: { tone: 'low', detail: '2 in stock' }, visible: true, visibleWord: 'Visible to buyers' })
//   -> { kind: 'low', tone: 'orange', text: 'Running low: 2 in stock', button: 'Restock', action: 'stock' }
//
// DECISIONS
//   - One strip per card, not a list: a card with three warnings is harder to act on than one clear next step.
//   - Hidden is the lowest priority and grey: hiding is often deliberate, so it is information, not an alarm.
//   - The button text is decided here (Restock / Count stock / Show it) so every screen uses the same words.
//
// WHERE USED
//   apps/web/src/components/owner/ProductRow.js.
//
// TRADEOFFS
//   + Owner sees the exact product and the fix on one card. - A shop with many problem products shows many strips;
//   the pills and the summary box still let the owner filter to just one kind.
//
// HOW TO USE
//   import { attentionFor } from '../../lib/productAttention.js';
//   const attention = attentionFor(rowView(product));   // null or { kind, tone, text, button, action }
//   if (attention) draw a strip with attention.text and a button labelled attention.button
//
// REUSE IN FUTURE PROJECTS
//   (a) A salon booking app: a booking card strip "Unconfirmed: client has not replied" with a Send reminder button.
//   (b) A school fee tracker: a pupil card strip "Overdue 30 days" with a Send WhatsApp reminder button.
//   Copy this file, replace the four cases and their sentences, keep the shape { kind, tone, text, button, action }.
//   Copy checklist: this file, its strip component, its test; first test: node --test tests/productAttention.test.mjs.
//   Specific to Rahisisha: stock tones and the Visible switch. General: the "one strip with one fix" pattern.
//
// WHEN SOMETHING GOES WRONG
//   - A sold-out product shows "Running low": rowView's stock.tone is wrong; check stock_label in the API row.
//   - A strip does not disappear after restocking: the card is reading the server row, not the refreshed one; check
//     that ProductRow calls router.refresh() after saving (useQuickStock onSaved).
//   - A hidden product has no strip: it may be archived (visibleWord 'Archived'), which is intentional.
// =============================================================================
//
// EXPLAINED PIECE BY PIECE (simple words, real life)
//   PIECE 1  attentionFor   looks at one product card's facts and returns the one warning it deserves, or nothing.

// PIECE 1: attentionFor(view)
//   `view` is what rowView(product) returns. We read only: view.stock.tone ('out' | 'low' | 'none' | 'ok'),
//   view.stock.detail (the words "2 in stock"), view.visible (true/false) and view.visibleWord ('Archived' / 'Hidden').
//   Order of the checks is the priority. The first one that matches is returned, so only one strip ever shows.
export function attentionFor(view) {
  // An archived product was put away on purpose: no nagging.
  // GOES WRONG: without this, every archived product with 0 stock would wear a red 'Sold out' band. Also guards a missing
  // view so one bad row cannot crash the whole page. Real life: Amina archived last season's dress; it must stay quiet.
  if (!view || view.visibleWord === 'Archived') return null;

  // 1. Sold out: red, the most urgent (buyers already see "Sold out").
  // GOES WRONG: if this check came after 'low', a sold-out product could show the milder orange band.
  // Real life: 0 left of the Kitenge dress; the band is red and says Restock.
  if (view.stock.tone === 'out') {
    return { kind: 'out', tone: 'red', text: 'Sold out: buyers see "Sold out"', button: 'Restock', action: 'stock' };
  }

  // GOES WRONG: if detail were dropped, the owner would see 'Running low' with no number and have to open the card.
  // Real life: 'Running low: 2 in stock in 3 choices' tells Amina it is the sizes that are thin.
  // 2. Running low: orange. detail is "2 in stock" (or "2 in stock in 3 choices"), so the owner sees the number.
  if (view.stock.tone === 'low') {
    return { kind: 'low', tone: 'orange', text: `Running low: ${view.stock.detail}`, button: 'Restock', action: 'stock' };
  }

  // GOES WRONG: calling a never-counted product 'Sold out' would be a false alarm (and buyers would stop seeing it).
  // Real life: a new scarf was added without a count; the band asks Amina to count it.
  // 3. Never counted: orange. Without a count buyers cannot be told Sold out, and the owner cannot see low stock.
  if (view.stock.tone === 'none') {
    return {
      kind: 'none',
      tone: 'orange',
      text: "No stock count yet: buyers can't tell if it's available",
      button: 'Count stock',
      action: 'stock',
    };
  }

  // GOES WRONG: if hidden outranked the stock checks, a hidden sold-out product would hide its real problem.
  // Real life: Amina hid the Wrap dress for a photo shoot; a grey band offers Show it when she is ready.
  // 4. Hidden: grey, lowest priority. Often deliberate, so we inform and offer a one-tap "Show it".
  if (!view.visible) {
    return { kind: 'hidden', tone: 'grey', text: 'Hidden from buyers', button: 'Show it', action: 'visible' };
  }

  // Healthy: no strip.
  return null;
}
