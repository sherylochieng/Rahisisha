// =============================================================================
// FILE: apps/web/src/components/owner/CostPriceBox.js   (Week 30 Day 7, Batch C2: cost price per size, web part)
// =============================================================================
//
// RELATED FILES
//   - apps/web/docs/src/components/owner/CostPriceBox.md ........ this file's guide
//   - apps/web/src/lib/costPrice.js ............................. every rule used here (profitInfo, setProductCost, costCanBeSaved)
//   - apps/web/src/components/owner/ProductForm.js .............. draws this box under the price, passes sizes, onChange and price
//   - apps/web/src/components/shared/formParts.js ............... inputClass and FieldError (the form's one look)
//   - apps/web/src/components/owner/OptionsBuilder.js ........... the per-size "Different cost" boxes that follow this one
//   - apps/web/tests/costPrice.test.mjs ......................... tests of the rules this box shows
//   - apps/web/tests/costPriceLayout.test.mjs ................... guards the text of this file and the row boxes
//
// WHY THIS FILE EXISTS
//   Owners need ONE place to say what an item cost them. This box is that place: one number that fills every size,
//   plus a live "profit per item" line so a wrong price or a missing zero shows up as you type.
//
// WHY IMPORTANT
//   It is the only part of the form that asks the owner for private business numbers. If it is confusing, nobody fills
//   it in, and the profit pages that come next would have nothing to show.
//
// DANGER
//   - It must stay OPTIONAL. Never make it required, or adding a product gets slower for everyone.
//   - It must never be drawn on a page buyers see. The cost is private.
//   - The box state lives in `sizes` (productCost, costTouched), not in its own useState, so the save and the
//     "did anything change" check see it. A second copy of the value would silently not be saved.
//
// WHAT IT SOLVES
//   Real life: you type 900 under the price 1500 and read "Profit per item: KES 600 (40%)". If you had typed 1500 as the
//   cost, it would say "no profit", and you would catch the mistake before saving.
//
// SYSTEM DESIGN
//   Layer: component (a thin shell; all rules are in lib/costPrice.js).
//   Flow:  owner types -> onChange(setProductCost(sizes, text)) -> ProductForm sizes state -> sizesToBody -> API.
//   In: sizes (state), onChange, price (text of the product price), disabled, error. Out: markup, and onChange calls.
//   Must never: save anything itself, call the network, or decide money rules.
//   1 shop vs 10,000: it is one text box; no cost grows with shops.
//
// SYSTEM DESIGN PRINCIPLE
//   Thin component, rules in a pure lib (functional core, imperative shell). Single source of truth: the box reads and
//   writes `sizes`, the same state the save reads.
//
// RULES
//   1. The box is optional and says so.
//   2. It is NEVER switched off for want of stock: owners type price, then cost, then stock. While no stock is counted the helper line
//      says the cost is saved together with the stock.
//   3. The profit line shows only when price and cost are both real amounts.
//   4. A loss is shown calmly in the warning colours, not as an error: selling at a loss can be on purpose.
//
// WHY IT IS USED   ProductForm draws it once, in the "About" card under the price.
//
// PRACTICAL EXAMPLE
//   <CostPriceBox sizes={sizes} onChange={setSizes} price={price} disabled={loading} error={sizeErrors.productCost} />
//
// DECISIONS
//   - Placed beside the price, not inside the stock card, because it is a money question and owners think of price and cost together.
//   - The profit line is plain words, not a chart: one number you read in a second.
//
// TRADEOFFS   Gain: one number fills every size. Cost: on a brand new product the cost is only stored once you say how many you
//   have (it waits in the form until then). Change this by letting a product save a cost without stock (needs a design for "no stock row").
//
// HOW TO USE
//   1. Keep `sizes` in the parent with useState(sizesFromApi(...)).
//   2. Render <CostPriceBox sizes={sizes} onChange={setSizes} price={price} disabled={saving} error={errors.productCost} />.
//
// REUSE IN FUTURE PROJECTS
//   1. Salon booking app: "Materials cost" under the service price. Copy this file, change the label words, keep profitInfo.
//   2. Farm produce marketplace: "Buying price per kg" under the selling price, same profit line.
//   Specific to Rahisisha: KES and sizes. General: optional private cost box with a live profit line.
//   Checklist: CostPriceBox.js, costPrice.js, formParts.js, tests.
//
// WHEN SOMETHING GOES WRONG
//   - The cost did not save: the product has no counted stock, so there was no size row to hold it. Count the stock, then save again.
//   - Typing does nothing: the parent did not pass setSizes as onChange.
//   - Profit line missing: the price box is empty or not an amount.
//
// EXPLAINED PIECE BY PIECE
//   usable   = CAN THE COST BE STORED YET? (is there a size row to hold it; only changes the helper line, never blocks typing)
//   profit   = THE QUICK SUM shown under the box
//   the JSX  = a label, the box, one helper line, then the profit sentence
// =============================================================================

import { inputClass, FieldError } from '../shared/formParts';
import { costCanBeSaved, profitInfo, setProductCost } from '../../lib/costPrice';

export default function CostPriceBox({ sizes, onChange, price = '', disabled = false, error = '' }) {
  // Is there a size row (or a stock number) to hold the cost? If not, the box waits.
  const usable = costCanBeSaved(sizes);

  // The live sum: price minus cost. null until both are real amounts.
  const profit = profitInfo(price, sizes.productCost);

  // The profit sentence's colour: calm green for profit, warning orange for zero or a loss.
  const profitClass = profit && profit.kind === 'profit' ? 'text-green-800' : 'text-orange-800';

  return (
    <div>
      <label htmlFor="cost-price" className="mb-1.5 block text-sm font-semibold text-gray-800">
        Cost price in shillings (KES) <span className="font-normal text-gray-600">(optional, only you see it)</span>
      </label>
      <input
        id="cost-price"
        name="cost-price"
        type="text"
        inputMode="decimal"
        value={sizes.productCost}
        onChange={(e) => onChange(setProductCost(sizes, e.target.value))}
        disabled={disabled}
        aria-invalid={error ? 'true' : 'false'}
        aria-describedby={error ? 'cost-price-error' : 'cost-price-help'}
        className={inputClass(error)}
        placeholder="What one item cost you, for example 900"
      />
      <FieldError id="cost-price-error" message={error} />
      <p id="cost-price-help" className="mt-1 text-sm text-gray-600">
        {usable
          ? 'We use it for every size. If one size cost more, type its cost in that size\'s row.'
          : 'Type it now. It is saved together with your stock, so say how many you have in the stock step below.'}
      </p>
      {profit && (
        <p className={`mt-1 text-sm font-semibold ${profitClass}`} role="status">{profit.text}</p>
      )}
    </div>
  );
}
