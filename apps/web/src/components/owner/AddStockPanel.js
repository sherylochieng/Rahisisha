/**
 * FILE: apps/web/src/components/owner/AddStockPanel.js   (Week 30 Day 5, Batch C1: the Stock page)
 *
 * RELATED FILES
 *   - apps/web/docs/src/components/owner/AddStockPanel.md      (this file's guide)
 *   - apps/web/src/hooks/useAddStock.js                         (the state and the API call; this file only draws)
 *   - apps/web/src/lib/stockView.js                             (the words under the box)
 *   - apps/web/src/components/owner/StockRow.js                 (shows this panel under a product row)
 *   - apps/web/src/components/owner/buttonStyles.js             (the shared button looks)
 *   - API: POST /v1/stock/variants/:variantId/add (apps/api/src/controllers/stock.controller.js)
 *
 * WHY THIS FILE EXISTS: "10 handbags arrived" is the thing the owner knows. This small form lets her say exactly that, instead
 *   of working out a new total.
 * WHY IMPORTANT / DANGER: it changes real stock (through the hook). It shows the result BEFORE saving ("Stock goes from 2 to 12")
 *   so a typo is caught. Nothing here decides what a good number is; the hook and stockView do.
 * WHAT IT SOLVES: Amina picks the size (only when there is more than one), types 10, adds a note, sees "Stock goes from 2 to 12",
 *   presses Save.
 * SYSTEM DESIGN: component layer (presentational, a thin shell). StockRow -> useAddStock -> this file draws.
 *   In: add (the hook's result), productName. Out: a form. Never: call the API or decide validity.
 * SYSTEM DESIGN PRINCIPLE: separation of concerns (hook = behaviour, component = looks), DRY (buttonClass shared).
 * RULES: the size box shows only when the product has more than one size; Save is only enabled when the number is good and
 *   nothing is saving; the note is optional; an error shows in red under the fields.
 * HOW TO USE: {add.open && <AddStockPanel add={add} productName={item.name} />}
 * REUSE IN FUTURE PROJECTS: any "receive N more" form (pharmacy delivery, farm harvest): swap the words, keep the structure.
 * WHEN SOMETHING GOES WRONG: Save stays grey = the number is not 1 to 100,000; error text from the server shows in red;
 *   the form closes but numbers look old = StockRow's refresh did not run.
 */

import { buttonClass } from './buttonStyles';

// AddStockPanel({ add, productName }): the Add stock form for one product.
// Real life: the receiving desk slip: which size, how many, a note.
export default function AddStockPanel({ add, productName }) {
  const canSave = add.chosen !== null && !add.saving && add.quantityText !== '';

  return (
    <div className="flex flex-col gap-3 border-t border-orange-200 bg-brand-cream p-4">
      <h3 className="font-display text-base font-bold text-brand-navy">Add stock: {productName}</h3>

      <div className="flex flex-wrap items-end gap-3">
        {/* Which size? Only when there is a real choice; a product with one stock number has nothing to pick. */}
        {add.choices.length > 1 && (
          <label className="flex flex-col gap-1 text-xs font-semibold text-gray-600">
            Which one?
            <select
              value={add.chosen?.id ?? ''}
              onChange={(e) => add.pickVariant(e.target.value)}
              className="h-9 rounded-lg border border-gray-300 bg-white px-2 text-sm font-normal text-brand-navy focus:border-brand-orange focus:outline-none"
            >
              {add.choices.map((c) => (
                <option key={c.id} value={c.id}>{c.text}</option>
              ))}
            </select>
          </label>
        )}

        {/* How many arrived? Digits only (the hook cleans what is typed). */}
        <label className="flex flex-col gap-1 text-xs font-semibold text-gray-600">
          How many arrived?
          <input
            inputMode="numeric"
            value={add.quantityText}
            onChange={(e) => add.setQuantity(e.target.value)}
            placeholder="10"
            maxLength={6}
            aria-invalid={add.error ? 'true' : undefined}
            className="h-9 w-24 rounded-lg border border-gray-300 bg-white px-3 text-center text-sm font-semibold text-brand-navy focus:border-brand-orange focus:outline-none"
          />
        </label>

        {/* An optional note, so the history can say where it came from. */}
        <label className="flex min-w-[180px] flex-1 flex-col gap-1 text-xs font-semibold text-gray-600">
          Note (optional)
          <input
            value={add.note}
            onChange={(e) => add.setNote(e.target.value)}
            placeholder="From Gikomba, Tuesday"
            maxLength={200}
            className="h-9 rounded-lg border border-gray-300 bg-white px-3 text-sm font-normal text-brand-navy focus:border-brand-orange focus:outline-none"
          />
        </label>
      </div>

      {/* The result BEFORE saving: "Stock goes from 2 to 12." Empty until the number is good. */}
      {add.after && <p className="text-xs text-gray-600">{add.after}</p>}

      {add.error && <p role="alert" className="text-sm text-red-600">{add.error}</p>}

      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={add.submit} disabled={!canSave} className={buttonClass('primary', canSave)}>
          {add.saving ? 'Saving...' : 'Add stock'}
        </button>
        <button type="button" onClick={add.toggle} className={buttonClass('neutral')}>Cancel</button>
      </div>
    </div>
  );
}
