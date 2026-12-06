// =============================================================================
// FILE: apps/web/src/lib/costPrice.js   (Week 30 Day 7, Batch C2: cost price per size, web part)
// =============================================================================
//
// RELATED FILES
//   - apps/web/docs/src/lib/costPrice.md ......................... this file's guide (read it first when you come back)
//   - apps/web/tests/costPrice.test.mjs .......................... the tests that pin every rule below
//   - apps/web/src/lib/sizesTable.js ............................. imports isCostText / costTextToCents / rowCostText to read and save costs
//   - apps/web/src/lib/optionsBuilder.js ......................... setRowField marks a typed cost as "touched"
//   - apps/web/src/components/owner/CostPriceBox.js .............. the product form box that draws the profit line from profitInfo
//   - apps/web/src/components/owner/OptionsBuilder.js ............ the "Different cost" box in every size row
//   - apps/web/src/components/owner/SizesTable.js ................ the same box for older products that use the typed table
//   - apps/web/src/lib/kesToCents.js, centsToKes.js .............. the ONLY way money is turned into cents and back
//   - apps/api/src/services/variants.service.js .................. the API part (undefined keeps, null clears, number sets)
//
// WHY THIS FILE EXISTS
//   The shop can now store what each size COSTS it (API part, Batch C2). The screens need a few small rules about
//   that cost: is the typed text a real amount, which cost does a size use when its own box is empty, how much
//   profit is that, and can the cost even be saved for this product. Those rules live HERE, once, as pure functions,
//   so the product form, the sizes builder and the old sizes table all say the same thing (DRY).
//
// WHY IMPORTANT
//   Profit is only as good as the cost behind it. A cost typed as 0 by mistake, a comma turned into a decimal, or a
//   cost silently wiped by an unrelated save would all give wrong profit numbers without any error message.
//
// DANGER
//   - Money is ALWAYS cents (whole numbers). Never use floating point shillings here: 0.1 + 0.2 is not 0.3.
//   - An EMPTY cost means "not set", never 0. A cost of 0 means "this cost me nothing" and is allowed only if typed.
//   - The cost is private to the owner. Nothing in this file may ever be used on a page that buyers see.
//   - If you change how an empty box is read, old products could start showing fake profit, or lose their costs.
//
// WHAT IT SOLVES
//   Real life: you type 900 as the cost of a dress and 1500 as the price. This file says "Profit per item: KES 600
//   (40%)". Your XL costs 1,100: you type 1100 in that row only; every other size uses 900 without you typing it.
//
// SYSTEM DESIGN
//   Layer: lib (pure functions, no React, no network, no files).
//   Flow:  owner types -> CostPriceBox / OptionsBuilder row -> [costPrice.js rules] -> sizesTable.sizesToBody
//          -> api.saveVariants -> PUT /v1/products/:id/variants -> variants.service -> Postgres product_variants.cost_cents
//   In: typed text (shillings) and the sizes state.  Out: true/false, cents, small result objects, the next sizes state.
//   Must never: call the network, read the DOM, show anything to a buyer, or round money with floating point.
//   1 shop vs 10,000 shops: pure and stateless, so there is nothing to scale. Bad input returns a safe answer, never throws.
//   Depends on it: sizesTable.js, CostPriceBox.js, OptionsBuilder.js, SizesTable.js. Changing a returned shape affects them.
//
// SYSTEM DESIGN PRINCIPLE
//   Functional core, imperative shell (rules here, React shells elsewhere). DRY (one place for the cost rules).
//   Single source of truth (kesToCents is the only text-to-cents door). Least privilege (nothing here can reach buyers).
//
// RULES
//   1. Blank cost text = not set (the API gets null), never 0.
//   2. A typed cost must be a normal amount ("900", "900.50", "1,200"), whole cents, 0 or more, at most 2147483647 cents.
//   3. A size row with an empty cost box uses the product cost box (same idea as "Different price").
//   4. The cost is only SENT when the owner touched a cost box (costTouched). Otherwise the API keeps what it has.
//   5. A product whose stock is not counted has no size rows, so there is nowhere to store a cost: costCanBeSaved says so.
//
// WHY IT IS USED
//   Called by sizesTable.js (save and checks), CostPriceBox.js (profit line and the disabled hint) and the row cells.
//   Without it each screen would invent its own reading of an empty box.
//
// PRACTICAL EXAMPLE
//   profitInfo('1500', '900')  -> { kind: 'profit', profitCents: 60000, marginPercent: 40, text: 'Profit per item: KES 600 (40%)' }
//   profitInfo('800', '900')   -> { kind: 'loss', ... text: 'The cost is higher than the price: you lose KES 100 on each one.' }
//   profitInfo('1500', '')     -> null (nothing to say yet)
//
// DECISIONS
//   - Blank means "same as the product cost" in a row, copying the existing "Different price" pattern, so owners learn one habit.
//     Rejected: copying the product cost into every row box (rows would not follow later changes to the product box).
//   - A "touched" flag instead of always sending: a stock count from the Stock page must never rewrite costs it did not show.
//   - Margin is profit divided by PRICE (what shops call margin), shown as a whole percent.
//
// WHERE USED   see RELATED FILES.
//
// TRADEOFFS
//   Gain: one reading of "cost" everywhere. Cost: a size with no cost of its own takes the product cost when you press Save
//   on the product form after touching a cost box (that is the "fills all sizes" promise). Change this if owners want
//   some sizes to stay unset: add an explicit "no cost" choice per row.
//
// HOW TO USE
//   import { isCostText, costTextToCents, profitInfo, setProductCost } from '../lib/costPrice.js';
//   isCostText('1,200')                 // true
//   costTextToCents('900.50')           // 90050
//   setProductCost(sizes, '900')        // the next sizes state, marked touched
//
// REUSE IN FUTURE PROJECTS
//   1. Salon booking app: "cost of materials" per service. Copy this file, rename costTextToCents to materialsCostCents,
//      keep profitInfo (price minus cost). First test: copy costPrice.test.mjs and change the words.
//   2. Farm produce marketplace: cost per kg per crop. Same file; "size row" becomes "grade row".
//   Specific to Rahisisha: shillings text and kesToCents. General: blank = not set, touched flag, profit and margin maths.
//   Copy checklist: costPrice.js, kesToCents.js, centsToKes.js, costPrice.test.mjs.
//
// WHEN SOMETHING GOES WRONG
//   - Profit line shows nothing: price or cost is blank or not a number. Check the two boxes.
//   - A cost is not saved: the product has no counted stock (costCanBeSaved false) or the box was never touched.
//   - Test "blank is not zero" fails: someone made an empty box turn into 0. Fix costTextToCents, never the test.
//
// EXPLAINED PIECE BY PIECE
//   MAX_COST_CENTS   = the biggest number the database column can hold.
//   isCostText       = THE SHOP ASSISTANT: "is this a real amount, or blank?"
//   costTextToCents  = THE TILL: turns "900" into 90000 cents, or null when blank or wrong.
//   formatKes        = THE RECEIPT: 90000 -> "900", 123450 -> "1,234.50".
//   profitInfo       = THE QUICK SUM: price minus cost, and what share of the price is yours.
//   rowCostText      = WHICH COST A SIZE USES: its own box, else the product box.
//   modeCostText     = WHICH COST MOST SIZES ALREADY HAVE (used when an old product is opened).
//   setProductCost / setRowCost = TYPING IN A BOX, remembering that the owner touched costs.
//   costCanBeSaved   = IS THERE A SIZE ROW TO PUT THE COST ON?
// =============================================================================

import { kesToCents } from './kesToCents.js';
import { centsToKes } from './centsToKes.js';

// The biggest number of cents the database column (INTEGER) can hold. Same number the API uses.
// Real life: stops a typo like 99999999999 from reaching the server.
export const MAX_COST_CENTS = 2147483647;

// isCostText(text): true when the box is blank (not set) or holds a normal amount.
// Why: the form checks every cost box with this one question before saving.
// Example: isCostText('') true, isCostText('1,200') true, isCostText('12a') false, isCostText('-5') false.
export function isCostText(text) {
  const t = String(text ?? '').trim();
  if (t === '') return true;
  const cents = kesToCents(t);
  return cents !== null && cents <= MAX_COST_CENTS;
}

// costTextToCents(text): the cost in cents, or null when blank or not an amount.
// Why: null is how the API says "not set"; a blank box must never become 0.
// Example: costTextToCents('900') 90000, costTextToCents('0') 0, costTextToCents('') null.
export function costTextToCents(text) {
  const t = String(text ?? '').trim();
  if (t === '') return null;
  const cents = kesToCents(t);
  return cents !== null && cents <= MAX_COST_CENTS ? cents : null;
}

// formatKes(cents): cents -> text for the screen, with thousands commas, no "KES" in front.
// Whole shillings show no decimals; otherwise two. Whole-number maths only (no floating point money).
// Example: formatKes(90000) "900", formatKes(123450) "1,234.50".
export function formatKes(cents) {
  const sign = cents < 0 ? '-' : '';
  const abs = Math.abs(cents);
  const shillings = Math.floor(abs / 100);
  const rest = abs % 100;
  const whole = shillings.toLocaleString('en-KE');
  return rest === 0 ? `${sign}${whole}` : `${sign}${whole}.${String(rest).padStart(2, '0')}`;
}

// profitInfo(priceText, costText): what one item earns you, or null while price or cost cannot be worked out.
//   kind: 'profit' | 'zero' | 'loss'.  profitCents (can be negative).  marginPercent (whole number, of the price).
//   text: the sentence for the screen.
// Example: profitInfo('1500', '900') -> profit 60000, margin 40, "Profit per item: KES 600 (40%)".
export function profitInfo(priceText, costText) {
  const price = kesToCents(String(priceText ?? '').trim());
  const cost = costTextToCents(costText);
  if (price === null || cost === null || price <= 0) return null;

  const profitCents = price - cost;
  const marginPercent = Math.round((profitCents / price) * 100);

  if (profitCents < 0) {
    return {
      kind: 'loss', profitCents, marginPercent,
      text: `The cost is higher than the price: you lose KES ${formatKes(-profitCents)} on each one.`,
    };
  }
  if (profitCents === 0) {
    return { kind: 'zero', profitCents, marginPercent, text: 'The cost is the same as the price: no profit on each one.' };
  }
  return {
    kind: 'profit', profitCents, marginPercent,
    text: `Profit per item: KES ${formatKes(profitCents)} (${marginPercent}%)`,
  };
}

// rowCostText(sizes, row): the cost text one size really uses: its own box, else the product cost box.
// Example: row.cost '1100' -> '1100'; row.cost '' with productCost '900' -> '900'; both blank -> ''.
export function rowCostText(sizes, row) {
  const own = String(row?.cost ?? '').trim();
  return own !== '' ? own : String(sizes?.productCost ?? '').trim();
}

// modeCostText(costsInCents): the cost most sizes share, as text for the product box ('' when none is set).
// Ties go to the first one seen. Used when an existing product is opened, so the product box shows the usual cost.
// Example: [90000, 90000, 110000, null] -> '900'.
export function modeCostText(costsInCents) {
  const counts = new Map();
  for (const c of costsInCents) {
    if (Number.isInteger(c) && c >= 0) counts.set(c, (counts.get(c) ?? 0) + 1);
  }
  let best = null;
  let bestCount = 0;
  for (const [cents, n] of counts) {
    if (n > bestCount) { best = cents; bestCount = n; }
  }
  return best === null ? '' : centsToKes(best);
}

// setProductCost(sizes, text): typing in the product's single "Cost price" box. Marks costs as touched
// so the save sends them. Returns the next sizes state (never changes the old one).
export function setProductCost(sizes, text) {
  return { ...sizes, productCost: text, costTouched: true };
}

// setRowCost(sizes, key, text): typing in one size row's "Different cost" box (found by the row's key, not position).
export function setRowCost(sizes, key, text) {
  return {
    ...sizes,
    costTouched: true,
    rows: sizes.rows.map((r) => (r.key === key ? { ...r, cost: text } : r)),
  };
}

// costCanBeSaved(sizes): is there a size row to put the cost on?
//   choices on: needs at least one row.   one kind only: needs a stock number typed (that makes the one row).
// A product whose stock is not counted has no row, so a cost has nowhere to live yet.
export function costCanBeSaved(sizes) {
  if (sizes.hasOptions) return sizes.rows.length > 0;
  return String(sizes.plainStock ?? '').trim() !== '';
}
