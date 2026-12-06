// =============================================================================
// FILE: apps/web/src/lib/sizesTable.js   (Week 30 Day 3, Batch 4c-3b)
// =============================================================================
//
// RELATED FILES (added Week 30 Day 3, Batch 4c-4: the tap screen sits on top of this file)
//   - apps/web/docs/src/lib/sizesTable.md ........................ this file's guide
//   - apps/web/src/lib/optionsBuilder.js ......................... builds the `sizes` state from taps (never replaces this file)
//   - apps/web/src/hooks/useOptionsBuilder.js .................... wires optionsBuilder.js to React
//   - apps/web/src/components/owner/SizesTable.js ................ the card; shows the tap screen or the old typed table
//   - apps/web/src/components/owner/OptionsBuilder.js ............ the tap screen
//   - apps/web/tests/sizesTable.test.mjs ......................... tests for this file
//   - apps/web/tests/optionsBuilder.test.mjs ..................... tests for the tap rules built on this file
//   Nothing in THIS file changed in Batch 4c-4: the tap screen produces the same state shape.
//
// WHY THIS FILE EXISTS
//   The owner's "Sizes, colours and stock" card is a small table the owner types into.
//   Everything that is NOT drawing lives here, as plain functions with no React:
//     - the shape of the table's state (what the form remembers),
//     - turning what the API sent into that state (edit screen),
//     - turning that state back into the exact body the API wants (save),
//     - checking the owner's typing BEFORE we call the server,
//     - mapping the server's complaints back onto the right row,
//     - the little summaries the screen needs (total, the words in the preview).
//
// WHY IMPORTANT
//   This is the glue between the screen and the API rules written in Batch 4c-1.
//   If this file builds a wrong body, saves fail or (worse) stock is saved wrongly.
//   Keeping it pure means we can test every rule in milliseconds with `node --test`
//   (apps/web/tests/sizesTable.test.mjs) without opening a browser.
//
// DANGER
//   1. The API is the AUTHORITY. These checks only give the owner fast, friendly
//      feedback. Never rely on them for safety: the server checks everything again.
//   2. Every row that already exists keeps its `id` and `updatedAt` (from the API).
//      The server uses them to update that row and to refuse a save made from an
//      out-of-date screen (the "stale" 409). Dropping them would turn every save
//      into "delete everything and re-create it" and lose the history of the row.
//   3. `key` is only for React (so a row keeps its focus while you type). It is NEVER
//      sent to the API.
//   4. Money: the owner types shillings ("2800"), the API wants whole cents (280000).
//      The conversion is done by kesToCents (never with decimals/floats).
//   5. This file imports with the ".js" ending on purpose so Node's test runner can
//      load it. Next.js is happy with that too.
//
// WHAT IT SOLVES
//   state  -> body:  sizesToBody(sizes)
//   api    -> state: sizesFromApi(set)
//   typing -> errors: validateSizes(sizes)
//   server -> errors: serverErrorsToSizes(details, sizes)
//   state  -> words:  previewStockNote(sizes), sizesTotal(sizes), rowStatus(row)
//
// SYSTEM DESIGN PRINCIPLE
//   "Functional core": all decisions here, all drawing in components/owner/SizesTable.js.
//   One state object, one conversion in, one conversion out. A new rule is added in one
//   place and applies to the form, the preview and the tests.
//
// RULES (mirror the API rules in controllers/variants.controller.js)
//   1. A product either HAS OPTIONS (names + rows) or is PLAIN (one stock number, or
//      nothing at all = "stock not tracked").
//   2. Option 1 name is required when options are on. Option 2 name is optional: leave it
//      empty and the second column is simply not used.
//   3. Every row needs a value for each named option; stock is a whole number 0 to 100000;
//      "price if different" is optional (empty = same as the product price).
//   4. No two rows may be the same choice (capitals do not matter).
//   5. At most 30 rows.
//   6. Plain stock: empty = not tracked (we send NO rows), a number = one row.
//
// PRACTICAL EXAMPLE
//   Owner switches options on, names them Size and Pattern, and types:
//       S   Floral    3     (blank)
//       S   Kitenge   0     3200
//   sizesToBody gives:
//       { option1Name:'Size', option2Name:'Pattern', variants:[
//           { option1Value:'S', option2Value:'Floral',  stock:3, priceCents:null },
//           { option1Value:'S', option2Value:'Kitenge', stock:0, priceCents:320000 } ] }
//
// DECISIONS (and what we rejected)
//   - Stock and price stay TEXT in the state (what the owner typed) and are converted only
//     when saving. Rejected: storing numbers in state, because "" and "12a" could not be
//     represented while the owner is still typing.
//   - Errors are keyed by the row's `key`, not by its position, so deleting a row does not
//     leave an error on the wrong line.
//   - The "plain row" (an existing single stock row of a product without options) is
//     remembered in `plainRow`, so saving updates it instead of delete + create.
//
// WHERE USED
//   components/owner/SizesTable.js (drawing), components/owner/ProductForm.js (saving,
//   validation, preview), components/owner/ProductPreview.js (the words).
//
// TRADEOFFS
//   + Fully testable, one place for every sizes rule.
//   - The rules are written once here and once in the API (different projects). The API
//     test suite and the web test suite each pin them, and the server always has the last say.
//
// HOW TO USE
//   const [sizes, setSizes] = useState(() => sizesFromApi(set));   // set = GET /variants answer
//   const check = validateSizes(sizes);                            // { ok, errors }
//   const body  = sizesToBody(sizes);                              // PUT /variants body
//
// =============================================================================
// PIECE BY PIECE (the functions in order)
//   newRow / newKey      = A BLANK LINE ON THE ORDER FORM.
//   emptySizes           = THE FORM BEFORE THE OWNER TOUCHES IT.
//   sizesFromApi         = READING THE SAVED FORM BACK INTO THE SCREEN.
//   sizesToBody          = COPYING THE SCREEN ONTO THE OFFICIAL FORM THE API ACCEPTS.
//   validateSizes        = THE SHOP ASSISTANT CHECKING YOUR FORM BEFORE IT GOES TO HEAD OFFICE.
//   serverErrorsToSizes  = HEAD OFFICE SAYING "LINE 3 IS WRONG" AND US MARKING LINE 3.
//   sizesTotal           = ADDING UP THE ROWS ("12 ITEMS IN TOTAL").
//   rowStatus            = THE WORD NEXT TO EACH ROW ("In stock", "Only 2 left", "Sold out").
//   previewStockNote     = THE ONE LINE UNDER THE PREVIEW CARD ("Only 2 left in L").
// =============================================================================

// =============================================================================
// UPDATE (Week 30 Day 7, Batch C2: cost price per size): the sizes state now also carries the cost. New state fields: row.cost (a size's own
// cost text, "" = use the product cost), productCost (the product's single Cost price box) and costTouched (true once the owner typed in any
// cost box). sizesFromApi reads cost_cents back (the usual cost goes in the product box, only odd sizes show their own); sizesToBody sends
// costCents ONLY when costTouched (so a stock count never rewrites costs); validateSizes and serverErrorsToSizes cover the cost boxes.
// All rules for reading a cost box live in costPrice.js. Tests: tests/costPrice.test.mjs. Nothing above was removed.
// =============================================================================

import { kesToCents } from './kesToCents.js';
import { centsToKes } from './centsToKes.js';
import { labelForStock, ownerStockText, stockText } from './stockText.js';
// (Week 30 Day 7, Batch C2) the shared cost rules: one reading of a cost box everywhere (see costPrice.js).
import { isCostText, costTextToCents, modeCostText, rowCostText } from './costPrice.js';

// Limits (same numbers as the API's variants.controller.js).
export const MAX_ROWS = 30;
export const MAX_STOCK = 100000;
export const MAX_NAME_LENGTH = 30;
export const MAX_PRICE_CENTS = 2147483647;

// What the two column names say before the owner renames them.
// The SECOND name starts EMPTY on purpose. A shop that only sells sizes (the most common case)
// can then switch the table on, fill the Size column and save, with nothing to clear first.
// Typing a name there (the box shows "Colour or print" as a hint) adds the second column.
// Real life: a stock sheet that starts with one column, and you ruled a second one only if needed.
export const DEFAULT_OPTION1 = 'Size';
export const DEFAULT_OPTION2 = '';

// A counter for React keys. Module-level on purpose: every row ever created in this page
// session gets a different key, so React never mixes two rows up.
let keyCounter = 0;
export function newKey() {
  keyCounter += 1;
  return `row-${keyCounter}`;
}

// One blank row. `over` lets callers fill in some fields (used by sizesFromApi).
export function newRow(over = {}) {
  return {
    key: newKey(),
    id: null,            // the API's id, only for rows that already exist
    updatedAt: null,     // the API's updated_at, sent back to prove our screen is current
    option1Value: '',
    option2Value: '',
    stock: '',           // text the owner typed
    price: '',           // text the owner typed, in shillings ("" = same as the product price)
    cost: '',            // (Batch C2) text the owner typed, in shillings ("" = same cost as the product cost box)
    ...over,
  };
}

// The form before anything is typed: options off, nothing counted.
export function emptySizes() {
  return {
    hasOptions: false,
    option1Name: DEFAULT_OPTION1,
    option2Name: DEFAULT_OPTION2,
    rows: [],
    plainStock: '',      // the single stock number when options are off
    plainRow: null,      // { id, updatedAt } of an existing single stock row, if any
    productCost: '',     // (Batch C2) the product's single "Cost price" box, in shillings ("" = not set)
    costTouched: false,  // (Batch C2) true once the owner typed in ANY cost box. Only then are costs sent on save.
  };
}

// -----------------------------------------------------------------------------
// sizesFromApi(set): GET /v1/products/:id/variants answer -> screen state.
//   set = { option1_name, option2_name, variants:[{ id, option1_value, option2_value,
//           stock, price_cents, updated_at }] }   (or null when there is nothing)
// -----------------------------------------------------------------------------
export function sizesFromApi(set) {
  const base = emptySizes();
  if (!set) return base;
  const variants = set.variants ?? [];

  // A product with named options: show the table with its rows.
  if (set.option1_name) {
    // (Batch C2) The product cost box shows the cost most sizes share; a size whose cost is the same shows an empty
    // "Different cost" box, and a size with another cost shows its own number. A size with no cost shows empty too.
    const usual = modeCostText(variants.map((v) => v.cost_cents));
    return {
      ...base,
      productCost: usual,
      hasOptions: true,
      option1Name: set.option1_name,
      option2Name: set.option2_name ?? '',   // '' = no second option (column switched off)
      rows: variants.map((v) => newRow({
        id: v.id,
        updatedAt: v.updated_at,
        option1Value: v.option1_value ?? '',
        option2Value: v.option2_value ?? '',
        stock: String(v.stock),
        price: v.price_cents === null || v.price_cents === undefined ? '' : centsToKes(v.price_cents),
        cost: v.cost_cents === null || v.cost_cents === undefined || centsToKes(v.cost_cents) === usual
          ? '' : centsToKes(v.cost_cents),
      })),
    };
  }

  // No option names but a row: the plain "one stock number" product.
  if (variants.length > 0) {
    return {
      ...base,
      plainStock: String(variants[0].stock),
      productCost: variants[0].cost_cents === null || variants[0].cost_cents === undefined ? '' : centsToKes(variants[0].cost_cents),
      plainRow: { id: variants[0].id, updatedAt: variants[0].updated_at },
    };
  }

  // No rows at all: stock was never counted.
  return base;
}

// A small helper: the trimmed second name, or '' when the second column is off.
function name2Of(sizes) {
  return sizes.option2Name.trim();
}

// -----------------------------------------------------------------------------
// (Batch C2) costPart(sizes, text): the costCents piece of one body row.
//   Costs NOT touched -> {} (the key is left OUT, so the API keeps the stored cost; a stock count never rewrites costs).
//   Touched, box blank -> { costCents: null } (clears it).  Touched, a number -> { costCents: <cents> }.
// Real life: opening a product just to fix a stock number must not erase the costs you typed last week.
// -----------------------------------------------------------------------------
function costPart(sizes, text) {
  if (!sizes.costTouched) return {};
  return { costCents: costTextToCents(text) };
}

// -----------------------------------------------------------------------------
// sizesToBody(sizes): screen state -> the body for PUT /v1/products/:id/variants.
// Assumes validateSizes(sizes).ok is true (numbers are real numbers).
// -----------------------------------------------------------------------------
export function sizesToBody(sizes) {
  // Options ON: names plus one body row per table row.
  if (sizes.hasOptions) {
    const name1 = sizes.option1Name.trim();
    const name2 = name1 ? name2Of(sizes) : '';
    return {
      option1Name: name1 || null,
      option2Name: name2 || null,
      variants: sizes.rows.map((row) => ({
        // Existing rows go back with their id and updatedAt; new rows have neither.
        ...(row.id ? { id: row.id, updatedAt: row.updatedAt } : {}),
        option1Value: row.option1Value.trim() || null,
        // A second column that is switched off (no name) never sends a value.
        option2Value: name2 ? row.option2Value.trim() || null : null,
        stock: Number(row.stock),
        priceCents: row.price.trim() === '' ? null : kesToCents(row.price),
        ...costPart(sizes, rowCostText(sizes, row)),
      })),
    };
  }

  // Options OFF, and nothing typed: stock is not tracked, so send NO rows. If the product
  // had rows before, the server removes them (that is how the owner "turns counting off").
  const text = sizes.plainStock.trim();
  if (text === '') return { option1Name: null, option2Name: null, variants: [] };

  // Options OFF with a number: exactly one row with no choices.
  return {
    option1Name: null,
    option2Name: null,
    variants: [{
      ...(sizes.plainRow ? { id: sizes.plainRow.id, updatedAt: sizes.plainRow.updatedAt } : {}),
      option1Value: null,
      option2Value: null,
      stock: Number(text),
      priceCents: null,
      ...costPart(sizes, sizes.productCost),
    }],
  };
}

// -----------------------------------------------------------------------------
// Number checks. Digits only, so "12a", "-3", "1.5" and "1e3" are all refused.
// -----------------------------------------------------------------------------
function isWholeStock(text) {
  const t = String(text).trim();
  return /^\d{1,6}$/.test(t) && Number(t) <= MAX_STOCK;
}

const STOCK_MESSAGE = `Enter a whole number from 0 to ${MAX_STOCK.toLocaleString('en-KE')}.`;
// (Batch C2) The one sentence for a cost box that holds something that is not an amount.
const COST_MESSAGE = 'Enter a cost like 900 or 900.50, or leave it empty.';

// -----------------------------------------------------------------------------
// validateSizes(sizes) -> { ok, errors }
//   errors = { option1Name?, option2Name?, general?, plainStock?, rows: { [key]: { option1Value?,
//              option2Value?, stock?, price? } } }
// -----------------------------------------------------------------------------
export function validateSizes(sizes) {
  const errors = { rows: {} };

  if (!sizes.hasOptions) {
    // Plain: blank is fine (not tracked); a number must be a real one.
    const t = sizes.plainStock.trim();
    if (t !== '' && !isWholeStock(t)) errors.plainStock = STOCK_MESSAGE;
    if (!isCostText(sizes.productCost)) errors.productCost = COST_MESSAGE;   // (Batch C2)
    return { ok: !errors.plainStock && !errors.productCost, errors };
  }

  const name1 = sizes.option1Name.trim();
  const name2 = name2Of(sizes);
  if (!name1) errors.option1Name = 'Give the first choice a name, for example Size.';
  else if (name1.length > MAX_NAME_LENGTH) errors.option1Name = `Use ${MAX_NAME_LENGTH} letters or fewer.`;
  if (name2.length > MAX_NAME_LENGTH) errors.option2Name = `Use ${MAX_NAME_LENGTH} letters or fewer.`;
  if (!isCostText(sizes.productCost)) errors.productCost = COST_MESSAGE;   // (Batch C2) the product's own cost box

  if (sizes.rows.length === 0) {
    errors.general = 'Add at least one row, or switch this off.';
  }
  if (sizes.rows.length > MAX_ROWS) {
    errors.general = `You can add up to ${MAX_ROWS} rows.`;
  }

  const seen = new Map();   // "s|floral" -> true, to catch the same choice twice
  for (const row of sizes.rows) {
    const e = {};
    const v1 = row.option1Value.trim();
    const v2 = row.option2Value.trim();

    if (!v1) e.option1Value = `Enter the ${name1 || 'choice'}.`;
    else if (v1.length > MAX_NAME_LENGTH) e.option1Value = `Use ${MAX_NAME_LENGTH} letters or fewer.`;

    if (name2) {
      if (!v2) e.option2Value = `Enter the ${name2}.`;
      else if (v2.length > MAX_NAME_LENGTH) e.option2Value = `Use ${MAX_NAME_LENGTH} letters or fewer.`;
    }

    if (!isWholeStock(row.stock)) e.stock = STOCK_MESSAGE;

    if (row.price.trim() !== '') {
      const cents = kesToCents(row.price);
      if (cents === null || cents > MAX_PRICE_CENTS) e.price = 'Enter a price like 350 or 350.50, or leave it empty.';
    }

    // (Batch C2) A size's own cost box: blank is fine (it uses the product cost), a typed one must be an amount.
    if (!isCostText(row.cost)) e.cost = COST_MESSAGE;

    // Duplicate choice (capitals do not matter). Mark the LATER row.
    if (!e.option1Value && !e.option2Value) {
      const id = `${v1.toLowerCase()}|${name2 ? v2.toLowerCase() : ''}`;
      if (seen.has(id)) e.option1Value = 'This choice is already in the list.';
      seen.set(id, true);
    }

    if (Object.keys(e).length > 0) errors.rows[row.key] = e;
  }

  const ok = !errors.option1Name && !errors.option2Name && !errors.general && !errors.productCost
    && Object.keys(errors.rows).length === 0;
  return { ok, errors };
}

// -----------------------------------------------------------------------------
// serverErrorsToSizes(details, sizes): the API answered 400 with details such as
//   { 'variants.2.stock': 'Number must be less than ...', option1Name: '...' }.
// We put each message on the right row (by position -> key) and field.
// -----------------------------------------------------------------------------
export function serverErrorsToSizes(details, sizes) {
  const errors = { rows: {} };
  if (!details) return errors;

  for (const [path, message] of Object.entries(details)) {
    if (path === 'option1Name') { errors.option1Name = message; continue; }
    if (path === 'option2Name') { errors.option2Name = message; continue; }
    if (path === 'variants') { errors.general = message; continue; }

    // 'variants.2.stock' -> index 2, field 'stock'
    const m = /^variants\.(\d+)\.(\w+)$/.exec(path);
    if (!m) continue;
    const index = Number(m[1]);
    const field = m[2];

    if (!sizes.hasOptions) {
      // Plain mode has one hidden row: its only visible field is the stock number.
      if (field === 'costCents') errors.productCost = COST_MESSAGE;   // (Batch C2)
      else errors.plainStock = field === 'stock' ? STOCK_MESSAGE : message;
      continue;
    }
    const row = sizes.rows[index];
    if (!row) continue;
    const column = field === 'priceCents' ? 'price' : field === 'costCents' ? 'cost' : field;   // API name -> screen name
    errors.rows[row.key] = {
      ...errors.rows[row.key],
      [column]: column === 'stock' ? STOCK_MESSAGE : column === 'cost' ? COST_MESSAGE : message,
    };
  }
  return errors;
}

// True when serverErrorsToSizes found anything to show.
export function hasSizeErrors(errors) {
  return Boolean(errors.option1Name || errors.option2Name || errors.general || errors.plainStock || errors.productCost
    || Object.keys(errors.rows).length > 0);
}

// -----------------------------------------------------------------------------
// sizesTotal(sizes): the sum of every row whose stock is a real number ("12 items").
// Plain mode: the one number (or 0 when blank).
// -----------------------------------------------------------------------------
export function sizesTotal(sizes) {
  if (!sizes.hasOptions) return isWholeStock(sizes.plainStock) ? Number(sizes.plainStock) : 0;
  return sizes.rows.reduce((sum, r) => sum + (isWholeStock(r.stock) ? Number(r.stock) : 0), 0);
}

// -----------------------------------------------------------------------------
// rowStatus(row): what BUYERS will see for this row, or null while the stock is still
// blank or not a number (we do not guess).
// -----------------------------------------------------------------------------
export function rowStatus(row) {
  if (!isWholeStock(row.stock)) return null;
  const n = Number(row.stock);
  return ownerStockText(labelForStock(n), n);
}

// -----------------------------------------------------------------------------
// previewStockNote(sizes): the one line under the preview card, or null for "nothing to say".
//   all gone               -> "Sold out"
//   some size is low       -> "Only 2 left in L"
//   plain product, low     -> "Only 2 left"
//   otherwise / not counted -> null
// -----------------------------------------------------------------------------
export function previewStockNote(sizes) {
  if (!sizes.hasOptions) {
    if (!isWholeStock(sizes.plainStock)) return null;   // blank = not counted
    const label = labelForStock(Number(sizes.plainStock));
    if (label === 'in_stock') return null;
    return stockText(label, Number(sizes.plainStock)).text;
  }

  const counted = sizes.rows.filter((r) => isWholeStock(r.stock));
  if (counted.length === 0) return null;
  if (counted.every((r) => Number(r.stock) === 0)) return 'Sold out';

  const low = counted.find((r) => labelForStock(Number(r.stock)) === 'low');
  if (!low) return null;
  const name2 = name2Of(sizes);
  const choice = [low.option1Value.trim(), name2 ? low.option2Value.trim() : ''].filter(Boolean).join(' ');
  const words = stockText('low', Number(low.stock)).text;   // "Only 2 left"
  return choice ? `${words} in ${choice}` : words;
}

// -----------------------------------------------------------------------------
// sameSizes(a, b): did the owner change anything? Used to skip a pointless save.
// We compare the BODIES that would be sent, so rows that only differ by React key or by
// harmless spaces count as equal.
// -----------------------------------------------------------------------------
export function sameSizes(a, b) {
  return JSON.stringify(sizesToBody(a)) === JSON.stringify(sizesToBody(b));
}
