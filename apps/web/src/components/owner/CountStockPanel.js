/**
 * FILE: apps/web/src/components/owner/CountStockPanel.js   (Week 30 Day 5, Batch C1b)
 *
 * RELATED FILES:
 *  - apps/web/docs/src/components/owner/CountStockPanel.md : guide.
 *  - apps/web/src/hooks/useCountStock.js : holds the state this panel draws.
 *  - apps/web/src/components/owner/AddStockPanel.js : the sister panel for products that already have a count.
 *  - apps/web/src/components/owner/StockRow.js : shows it inside a Not counted row.
 *
 * WHY THIS FILE EXISTS: a Not counted product has no number to add to; it needs its first count.
 * WHY IMPORTANT: this is how products without sizes get onto the Stock list properly.
 * DANGER: wording "Add stock" here would confuse; the words are "How many do you have?".
 * WHAT IT SOLVES: you type 12, Save, the row becomes In stock with 12.
 * SYSTEM DESIGN: presentational shell over useCountStock. Row -> panel -> hook -> API.
 * SYSTEM DESIGN PRINCIPLE: thin component, logic in hook and lib.
 * RULES: digits only; 0 allowed; shows the error in red; Save disabled while empty or saving.
 * DECISIONS: same look as AddStockPanel so the two feel like one family.
 * TRADEOFFS: no note field (a first count needs none; the history says "First stock count").
 * HOW TO USE: {count.open && <CountStockPanel count={count} productName={item.name} />}
 * REUSE IN FUTURE PROJECTS: any "set the first value" form.
 * WHEN SOMETHING GOES WRONG: Save stays grey -> the box is empty.
 */

import { buttonClass } from './buttonStyles';

export default function CountStockPanel({ count, productName }) {
  const canSave = count.quantityText !== '' && !count.saving;
  return (
    <div className="flex flex-col gap-3 border-t-2 border-blue-600 bg-blue-50 p-4">
      <h3 className="font-display text-base font-bold text-brand-navy">Count stock: {productName}</h3>
      <p className="text-xs text-gray-600">You have not counted this item yet. Count what is on your shelf now.</p>
      <label className="flex flex-col gap-1 text-xs font-semibold text-gray-600">
        How many do you have?
        <input
          inputMode="numeric"
          value={count.quantityText}
          onChange={(e) => count.setQuantity(e.target.value)}
          placeholder="12"
          maxLength={6}
          aria-invalid={count.error ? 'true' : undefined}
          className="h-9 w-24 rounded-lg border border-gray-300 bg-white px-3 text-center text-sm font-semibold text-brand-navy focus:border-brand-orange focus:outline-none"
        />
      </label>
      {count.error && <p role="alert" className="text-sm text-red-600">{count.error}</p>}
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={count.submit} disabled={!canSave} className={buttonClass('primary', canSave)}>
          {count.saving ? 'Saving...' : 'Save count'}
        </button>
        <button type="button" onClick={count.toggle} className={buttonClass('neutral')}>Cancel</button>
      </div>
    </div>
  );
}
