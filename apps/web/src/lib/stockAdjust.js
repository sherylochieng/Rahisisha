/**
 * FILE: apps/web/src/lib/stockAdjust.js   (Week 30 Day 5, Batch C1c web: Update stock)
 *
 * RELATED FILES:
 *  - apps/web/docs/src/lib/stockAdjust.md : the guide for this file (line by line, with real-life examples).
 *  - apps/web/tests/stockAdjust.test.mjs : the tests that pin every rule below.
 *  - apps/web/src/lib/stockView.js : historyView() calls movementTag() so History and Recent changes show the coloured tag.
 *  - apps/web/src/lib/quickStock.js : cleanTyped() keeps digits only.
 *  - apps/web/src/lib/sizesTable.js : MAX_STOCK (100,000), the same top the API and the database use.
 *  - apps/web/src/hooks/useUpdateStock.js : the hook that holds the panel state and calls these rules.
 *  - apps/web/src/components/owner/UpdateStockPanel.js : the panel that shows the words and the preview.
 *  - apps/web/src/components/shared/TagPill.js : draws the { text, tone } that movementTag() returns.
 *  - apps/api/src/services/stockMovements.service.js : REDUCE_REASONS and MOVEMENT_REASONS on the server; the reason words here must match.
 *
 * WHY THIS FILE EXISTS: the Update stock panel has three jobs (Add, Reduce, Count). Their words, their number
 *   checks, the "Total stock now / after reducing" preview and the coloured tag on every history line are all
 *   plain rules. They live here, in one place, with no React, so a test can pin them and no component repeats them.
 * WHY IMPORTANT: this is the owner's safety net. It stops "reduce by 5" when only 3 are left before the API even
 *   hears about it, and it makes every change in History readable at a glance.
 * DANGER: if checkQuantityForTab lets a bad number through, the owner sees a red API error instead of a friendly
 *   sentence. If REDUCE_REASONS drifts from the API's list, picking a reason answers 400 and Reduce stock looks broken.
 *   If movementTag mislabels a line, the owner reads "Sold" for something she reduced by hand.
 * WHAT IT SOLVES: "I have 3 handbags and I typed 5." You read: "You only have 3, so you cannot reduce by 5."
 * SYSTEM DESIGN: this is the "functional core" of the stock panel. Layer: lib (pure).
 *   Flow: Owner phone -> UpdateStockPanel -> useUpdateStock -> [stockAdjust.js rules] -> api.reduceStock -> API -> Postgres.
 *   In: a tab name, the typed text, the current stock number, or one history line from the API.
 *   Out: plain objects ({ ok, quantity } / { valid, nowText, afterText } / { text, tone }). It never touches React, fetch or the DOM.
 *   Depends on it: useUpdateStock, stockView.historyView, the panel. A change of an output shape touches those three.
 *   Scaling: pure functions, no cost with 1 shop or 10,000 shops. Bad input: every function copes with empty, NaN and odd strings.
 *   Place in Rahisisha: the web twin of the API's stock rules; the API is still the final judge (defence in depth).
 * SYSTEM DESIGN PRINCIPLE: functional core / imperative shell; single source of truth for the words; DRY (one tab table, not three copies);
 *   defence in depth (the browser checks to be kind, the API checks to be safe).
 * RULES:
 *   - Add: 1 to 100,000 at a time, and the new total may not pass 100,000.
 *   - Reduce: 1 or more, never more than you have now (the API refuses it too: the database UPDATE only matches when stock >= n).
 *   - Count: 0 to 100,000. 0 is allowed: "I looked and there are none".
 *   - A silent preview while the box is empty (no shouting at someone who has not typed yet).
 * DECISIONS: one TAB_WORDS table instead of if/else in the component, so a new tab (say "Move to another size") is one new row.
 *   The tag is decided here, from the API's own type and reason, not from guessing the note text (except the one old
 *   "First stock count" line, which the migration could not backfill because row level security blocks it).
 * WHERE USED: useUpdateStock.js, UpdateStockPanel.js, stockView.js (historyView), tests.
 * TRADEOFFS: the reason list is copied from the API (REDUCE_REASONS) rather than fetched; a test and the guide say to change both together.
 * HOW TO USE:
 *   import { checkQuantityForTab, stockPreview, movementTag } from '../lib/stockAdjust';
 *   checkQuantityForTab('reduce', '5', 3)  -> { ok: false, message: 'You only have 3, so you cannot reduce by 5' }
 *   stockPreview('add', 12, '10')          -> { nowText: 'Total stock now: 12', afterText: 'after adding: 22', valid: true, ... }
 *   movementTag({ type: 'adjustment', reason: 'damaged', quantity: -2 }) -> { text: 'Reduced: Damaged', tone: 'red' }
 * REUSE IN FUTURE PROJECTS:
 *   1) A farm produce marketplace: copy this file, change REDUCE_REASONS to "Spoiled, Eaten by pests, Sold at the gate, Other",
 *      keep checkQuantityForTab and stockPreview as they are, run `node --test tests/stockAdjust.test.mjs`.
 *   2) A salon product shelf: same copy; rename 'Counted' words if you say "Stock take"; the tag tones need no change.
 *   Rahisisha-specific: the word "shelf", Nairobi time (in stockView), MAX_STOCK. General: all the checking and preview logic.
 *   Copy checklist: this file, its test, quickStock.cleanTyped, a MAX_STOCK constant. No env variables.
 * WHEN SOMETHING GOES WRONG:
 *   - Symptom: Reduce stock answers "That reason is not allowed" -> REDUCE_REASONS here and on the API differ. Fix both, run both reason tests.
 *   - Symptom: tag says "Stock corrected" for a Reduce line -> the API line has no reason (an old line) or a new reason word; add it to REDUCE_REASONS.
 *   - Symptom: preview shows nothing while a number is typed -> the number failed checkQuantityForTab; read its message.
 *
 * EXPLAINED PIECE BY PIECE: each constant and function below has its own comment: what it does, why, and a real example.
 */

import { cleanTyped } from './quickStock.js';
import { MAX_STOCK } from './sizesTable.js';

// The most items a product can hold, written the Kenyan way for messages. Example: "100,000".
const MAX_TEXT = MAX_STOCK.toLocaleString('en-KE');

// UPDATE_TABS: the three tabs at the top of the Update stock panel, in order. "value" is what the code uses,
// "label" is what the owner reads. The minus sign is a real minus (U+2212) so it lines up with the plus.
export const UPDATE_TABS = [
  { value: 'add', label: '+ Add stock' },
  { value: 'reduce', label: '− Reduce stock' },
  { value: 'count', label: 'Count stock' },
];

// TAB_WORDS: every sentence that changes with the tab, in one table (DRY). Example: on the Reduce tab the box asks
// "How many items are you reducing?" and the big button says "Reduce stock".
export const TAB_WORDS = {
  add: {
    quantityLabel: 'How many items are you adding?',
    quantityPlaceholder: '10',
    notePlaceholder: 'From Gikomba, Tuesday',
    actionLabel: 'Add stock',
    afterLabel: 'after adding',
    emptyMessage: 'Enter how many you are adding',
    hint: '',
  },
  reduce: {
    quantityLabel: 'How many items are you reducing?',
    quantityPlaceholder: '2',
    notePlaceholder: 'Strap broke while packing',
    actionLabel: 'Reduce stock',
    afterLabel: 'after reducing',
    emptyMessage: 'Enter how many you are reducing',
    hint: '',
  },
  count: {
    quantityLabel: 'How many are on the shelf now?',
    quantityPlaceholder: '12',
    notePlaceholder: 'Counted the shelf on Saturday',
    actionLabel: 'Save count',
    afterLabel: 'after your count',
    emptyMessage: 'Enter how many are on the shelf now',
    hint: 'Use this when the number on this page does not match what you see on your shelf. Saving makes the total equal to what you counted.',
  },
};

// REDUCE_REASONS: the five reasons the owner can pick, in the order the "Why?" box shows them.
// MUST match REDUCE_REASONS in apps/api/src/services/stockMovements.service.js (the API refuses any other word).
export const REDUCE_REASONS = [
  { value: 'damaged', label: 'Damaged' },
  { value: 'lost', label: 'Lost' },
  { value: 'counted_again', label: 'Counted again' },
  { value: 'returned_to_supplier', label: 'Returned to supplier' },
  { value: 'other', label: 'Other' },
];

// The reason the box starts on. Damaged is the most common one for a small shop.
export const DEFAULT_REDUCE_REASON = 'damaged';

// reasonLabel: the owner's word for an API reason word, or '' when we do not know it.
// Example: reasonLabel('returned_to_supplier') -> 'Returned to supplier'.
export function reasonLabel(value) {
  const found = REDUCE_REASONS.find((r) => r.value === value);
  return found ? found.label : '';
}

// whole: turns anything into a safe whole number (NaN and undefined become 0), so the maths below never prints "NaN".
function whole(value) {
  return Number.isFinite(value) ? value : 0;
}

// checkQuantityForTab: is the typed number good for THIS tab? Returns { ok: true, quantity } or { ok: false, message }.
// Real life: you are on Reduce, you have 3 handbags and you type 5 -> "You only have 3, so you cannot reduce by 5".
// The API checks again (atomic UPDATE ... WHERE stock >= n), so two phones at once still cannot push stock below zero.
export function checkQuantityForTab(tab, text, current) {
  const words = TAB_WORDS[tab];
  if (!words) return { ok: false, message: 'Choose Add, Reduce or Count first' };

  // Keep digits only: "12abc" becomes "12", so letters never reach the API.
  const digits = cleanTyped(text);
  if (digits === '') return { ok: false, message: words.emptyMessage };
  const quantity = Number(digits);
  const now = whole(current);

  if (tab === 'count') {
    // 0 is a real answer here: "I looked and the shelf is empty".
    if (quantity > MAX_STOCK) return { ok: false, message: `The most you can count is ${MAX_TEXT}` };
    return { ok: true, quantity };
  }

  // Add and Reduce both need at least 1.
  if (quantity < 1) return { ok: false, message: 'Enter 1 or more' };

  if (tab === 'add') {
    if (quantity > MAX_STOCK) return { ok: false, message: `The most you can add at once is ${MAX_TEXT}` };
    if (now + quantity > MAX_STOCK) return { ok: false, message: `That would pass ${MAX_TEXT} items` };
    return { ok: true, quantity };
  }

  // Reduce: never more than you have. This sentence is the same one the API sends back, so the owner reads one voice.
  if (quantity > now) return { ok: false, message: `You only have ${now}, so you cannot reduce by ${quantity}` };
  return { ok: true, quantity };
}

// stockPreview: what the grey box under the number shows BEFORE you save.
// Returns { valid, nowText, afterLabel, after, afterText, problem }.
//   nowText   "Total stock now: 12"      always there
//   afterText "after adding: 22"         only when the number is good
//   problem   the red sentence           only when you typed something and it is not good
// Real life: you type 10 on Add with 12 in stock -> "Total stock now: 12" and "after adding: 22".
export function stockPreview(tab, current, text) {
  const words = TAB_WORDS[tab] ?? TAB_WORDS.add;
  const now = whole(current);
  const base = { nowText: `Total stock now: ${now}`, afterLabel: words.afterLabel };

  // Nothing typed yet: stay quiet (no red words at someone who has not started).
  if (cleanTyped(text) === '') return { ...base, valid: false, after: null, afterText: '', problem: '' };

  const check = checkQuantityForTab(tab, text, now);
  if (!check.ok) return { ...base, valid: false, after: null, afterText: '', problem: check.message };

  // The number after the change: add goes up, reduce goes down, count IS the typed number.
  const after = tab === 'add' ? now + check.quantity : tab === 'reduce' ? now - check.quantity : check.quantity;
  return { ...base, valid: true, after, afterText: `${words.afterLabel}: ${after}`, problem: '' };
}

// isFirstCount: is this history line the very first count of a product? Three ways it can look:
//   1) new lines carry reason 'first_count';
//   2) lines written before migration 042 have no reason but the note "First stock count"
//      (the migration could not backfill them: row level security forbids updating shop rows from a migration).
function isFirstCount(item) {
  if (item.reason === 'first_count') return true;
  return item.type === 'adjustment' && !item.reason && item.note === 'First stock count';
}

// movementTag: the small coloured pill on every History / Recent changes line.
// Returns { text, tone } where tone is green | indigo | red | blue | amber | gray (TagPill turns tone into colours).
// Real life: "Reduced: Damaged" in red, "Counted 9, had 12" in blue, "Sold" in indigo.
export function movementTag(item = {}) {
  const quantity = whole(item.quantity);
  switch (item.type) {
    case 'import':
      return { text: 'Added by you', tone: 'green' };
    case 'sale':
      return { text: 'Sold', tone: 'indigo' };
    case 'return':
      return { text: 'Returned by buyer', tone: 'amber' };
    case 'release':
      return { text: 'Released', tone: 'gray' };
    case 'adjustment': {
      if (isFirstCount(item)) return { text: 'First count', tone: 'gray' };
      if (item.reason === 'stock_count') {
        // "Counted 9, had 12": stock_after is the total after the count, so before = after - change.
        if (!Number.isFinite(item.stockAfter)) return { text: 'Counted', tone: 'blue' };
        return { text: `Counted ${item.stockAfter}, had ${item.stockAfter - quantity}`, tone: 'blue' };
      }
      const why = reasonLabel(item.reason);
      if (why) return { text: `Reduced: ${why}`, tone: 'red' };
      return { text: 'Stock corrected', tone: 'gray' };
    }
    default:
      return { text: 'Stock changed', tone: 'gray' };
  }
}
