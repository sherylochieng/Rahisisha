// =============================================================================
// FILE: apps/web/src/lib/quickStock.js   (Week 30 Day 3, Products page, step 2a)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/src/lib/quickStock.md  (its guide)
//   apps/web/src/lib/sizesTable.js  (sizesFromApi, sizesToBody, validateSizes, rowStatus, MAX_STOCK; imported here)
//   apps/web/src/hooks/useQuickStock.js  (uses this file; does the two API calls)
//   apps/web/src/lib/api.js  (getVariants and saveVariants)
//   apps/web/src/components/owner/StockPanel.js  (will draw the boxes in 2b)
//   apps/web/tests/quickStock.test.mjs  (15 tests of this file)
//   apps/api/src/services/variants.service.js  (the API that saves the table)
//
// WHY THIS FILE EXISTS
//   After a sale or a delivery the owner only needs to correct a number. The "Update stock" panel inside a product row does
//   that without opening the whole form. This file holds the rules of that panel: what boxes to show, what is valid,
//   and exactly what to send, reusing the full form's own rules (lib/sizesTable.js).
//
// WHY IMPORTANT
//   The stock panel saves through the same PUT /products/:id/variants that replaces the WHOLE table. A mistake here could
//   wipe prices or choices while "just fixing a number". The rules here guarantee that only stock numbers change.
//
// DANGER
//   1. applyQuickStock must keep every other field (ids, updatedAt, names, prices). Losing an id makes the API treat a
//      row as new and drop the old one with its history (test 5 guards it).
//   2. Validation must use validateSizes (the form's rule), not a second copy: two screens must never disagree.
//   3. A blank number on a CHOICE must be refused (it would become "unknown"); a blank on a plain product is allowed
//      (it means "not counted").
//
// WHAT IT SOLVES
//   Real life: 3 red blouses sold. The owner opens Update stock on the Blouse row, presses minus three times on
//   "M, Red / Checked", presses Save. Only that stock number is sent; the price of 250 stays exactly as it was.
//
// SYSTEM DESIGN
//   Layer: lib (pure). Flow:
//     GET /products/:id/variants -> sizesFromApi -> quickStockModel -> boxes on screen -> applyQuickStock -> validateQuickStock
//       -> quickStockBody -> PUT /products/:id/variants      (the two API calls live in hooks/useQuickStock.js)
//   In: the screen state (sizesFromApi shape) and { key: text } values. Out: models, values, errors, the PUT body.
//   Must never: call the API or React. Depended on by: hooks/useQuickStock.js. Scale: at most 30 rows (API limit).
//   Bad input: errors beside the box, never a crash. Two phones at once: the API's updatedAt check refuses the stale save.
//
// SYSTEM DESIGN PRINCIPLE
//   Functional core, imperative shell (pure rules here, network in the hook). Single source of truth: validation and the
//   body come from sizesTable.js. Defence in depth: this file checks, then the API checks again.
//
// RULES
//   1. Only stock numbers change. 2. Digits only, 0 to 100000, whole numbers. 3. + and - never go below 0 or above the
//   limit; blank counts as 0 for the buttons. 4. Pure: never change the object passed in (return a new one).
//
// WHY IT IS USED
//   hooks/useQuickStock.js uses every function here; the StockPanel component (2b) draws the result.
//
// PRACTICAL EXAMPLE
//   quickStockModel(sizesFromApi(api)) -> { kind:'rows', items:[{ key:'row-1', label:'S, Red / Checked', value:'3' }, ...] }
//   applyQuickStock(sizes, { 'row-1': '1' }) -> the same sizes with row-1 stock '1'.
//   bumpValue('', 1) -> '1'.  cleanTyped('1,200 pcs') -> '1200'.
//
// DECISIONS
//   - The panel reads the product fresh every time it opens, then PUTs the whole table back with only stock changed. No new
//     API endpoint was added: the existing one already does exactly this safely (with updatedAt checks).
//   - A product with option names but no rows shows "needs choices" (add them on Edit) instead of inventing rows.
//   - Row labels are "S, Red / Checked": the same words the owner chose in the form.
//
// WHERE USED
//   hooks/useQuickStock.js. Tests: tests/quickStock.test.mjs.
//
// TRADEOFFS
//   + No new API, same safety as the form. - Sends the whole table for a one-number change; fine for at most 30 rows.
//
// HOW TO USE
//     const sizes = sizesFromApi(res.data);
//     const model = quickStockModel(sizes);                       // what boxes to draw
//     const values = initialValues(model);                        // { key: '3', ... }
//     const check = validateQuickStock(sizes, { ...values, [k]: '' });   // { ok:false, errors:{ [k]: 'Enter a whole number...' } }
//     const body = quickStockBody(sizes, values);                 // body for PUT /products/:id/variants
//
// REUSE IN FUTURE PROJECTS
//   (a) A pharmacy app: quick "restock" of batch quantities from a list. (b) A salon: quick "slots left" per class. Copy
//   quickStock.js, point it at your own table state and validator. Snippet: const body = quickStockBody(state, edits).
//   Copy checklist: this file, its test, and the table-state helpers it imports. Rahisisha-specific: stock words and the
//   100000 limit. General: "change one field, keep the rest, validate with the form's rule".
//
// WHEN SOMETHING GOES WRONG
//   - Prices or choices change after a stock save: applyQuickStock stopped spreading the row (test 5 fails).
//   - "Save stock" is lit with nothing changed: isDirty compares the wrong values.
//   - A box accepts letters: cleanTyped lost its digit filter.
//   - The API answers 409/400: someone changed the product meanwhile; the hook shows the message and keeps the panel open.
//
// =============================================================================
// EXPLAINED PIECE BY PIECE
//   PLAIN_KEY        = THE NAME OF THE ONE BOX for a product with no choices.
//   rowLabel         = HOW A CHOICE IS NAMED on screen, e.g. "S, Red / Checked".
//   quickStockModel  = WHAT BOXES THE PANEL SHOWS.
//   initialValues    = THE NUMBERS TYPED IN EACH BOX at the start.
//   applyQuickStock  = PUTS THE NEW NUMBERS ON THE SHEET, touching nothing else.
//   validateQuickStock = CHECKS THE NUMBERS with the form's own rule.
//   quickStockBody   = THE PAPER SENT TO THE STOCKROOM (PUT body).
//   isDirty          = DID ANYTHING CHANGE? (turns Save on).
//   bumpValue / cleanTyped = THE + AND - BUTTONS, and the digits-only filter.
//   choiceStatus     = THE "LOW" / "SOLD OUT" WORD beside a box.
// =============================================================================


import {
  MAX_STOCK,
  validateSizes,
  sizesToBody,
  rowStatus,
} from './sizesTable.js';

// The key used for the single stock number of a product that has no choices.
export const PLAIN_KEY = 'plain';

// rowLabel(row): the words for one choice, e.g. "S, Red / Checked". Falls back to "Choice".
function rowLabel(row) {
  const words = [row.option1Value, row.option2Value].map((v) => String(v ?? '').trim()).filter(Boolean);
  return words.length > 0 ? words.join(', ') : 'Choice';
}

// quickStockModel(sizes): what the little stock panel should show for this product.
//   sizes = the screen state from sizesFromApi (the same shape the full form uses).
//   Returns { kind, items } where kind is:
//     'rows'          one box per choice (Size, Colour ...)
//     'plain'         one box for the whole product ("In total")
//     'needs-choices' the product has option names but no rows; add them on Edit
//   and items = [{ key, label, value }] with value = the number as text.
export function quickStockModel(sizes) {
  if (sizes.hasOptions) {
    if (sizes.rows.length === 0) return { kind: 'needs-choices', items: [] };
    return {
      kind: 'rows',
      items: sizes.rows.map((row) => ({ key: row.key, label: rowLabel(row), value: String(row.stock ?? '') })),
    };
  }
  return { kind: 'plain', items: [{ key: PLAIN_KEY, label: 'In total', value: String(sizes.plainStock ?? '') }] };
}

// initialValues(model): { key: text } for the boxes, straight from the model.
export function initialValues(model) {
  return Object.fromEntries(model.items.map((item) => [item.key, item.value]));
}

// applyQuickStock(sizes, values): a NEW sizes object with only the stock numbers replaced.
//   Everything else (names, prices, ids, updatedAt) is kept, so saving cannot change anything but stock.
//   A key missing from `values` keeps its old number.
export function applyQuickStock(sizes, values) {
  if (!sizes.hasOptions) {
    return { ...sizes, plainStock: Object.hasOwn(values, PLAIN_KEY) ? String(values[PLAIN_KEY]) : sizes.plainStock };
  }
  return {
    ...sizes,
    rows: sizes.rows.map((row) => (Object.hasOwn(values, row.key) ? { ...row, stock: String(values[row.key]) } : row)),
  };
}

// validateQuickStock(sizes, values): { ok, errors } where errors is { key: message } for stock boxes only.
//   Uses the full form's own rule (validateSizes), so the two screens can never disagree.
export function validateQuickStock(sizes, values) {
  const { errors } = validateSizes(applyQuickStock(sizes, values));
  const found = {};
  if (!sizes.hasOptions) {
    if (errors.plainStock) found[PLAIN_KEY] = errors.plainStock;
  } else {
    for (const row of sizes.rows) {
      const message = errors.rows[row.key]?.stock;
      if (message) found[row.key] = message;
    }
  }
  return { ok: Object.keys(found).length === 0, errors: found };
}

// quickStockBody(sizes, values): the body for PUT /products/:id/variants.
export function quickStockBody(sizes, values) {
  return sizesToBody(applyQuickStock(sizes, values));
}

// isDirty(model, values): did the owner change any number? Used to switch "Save stock" on.
export function isDirty(model, values) {
  return model.items.some((item) => String(values[item.key] ?? '') !== item.value);
}

// bumpValue(text, delta): the + and - buttons. Blank counts as 0; never below 0 or above MAX_STOCK.
export function bumpValue(text, delta) {
  const n = /^\d{1,6}$/.test(String(text).trim()) ? Number(text) : 0;
  return String(Math.min(MAX_STOCK, Math.max(0, n + delta)));
}

// cleanTyped(text): keep digits only while the owner types, max 6 of them.
export function cleanTyped(text) {
  return String(text).replace(/\D/g, '').slice(0, 6);
}

// choiceStatus(text): the small word beside a box ("Low", "Sold out"), or null when fine/blank.
//   Reuses rowStatus from the full form, so the words match.
export function choiceStatus(text) {
  const status = rowStatus({ stock: text });
  return status && status.tone !== 'ok' ? status : null;
}
