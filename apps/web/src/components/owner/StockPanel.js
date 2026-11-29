// =============================================================================
// FILE: apps/web/src/components/owner/StockPanel.js   (Week 30 Day 3, Products page, step 2b)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/src/components/owner/StockPanel.md  (its guide)
//   apps/web/src/hooks/useQuickStock.js  (the state it draws)
//   apps/web/src/lib/quickStock.js  (choiceStatus and rules)
//   apps/web/src/lib/sizesTable.js  (MAX_STOCK)
//   apps/web/src/components/owner/buttonStyles.js  (button look)
//   apps/web/src/components/owner/ProductRow.js  (opens it)
//
// WHY THIS FILE EXISTS
//   The panel that opens under a product when you press Update stock (or Count stock): a − / number / + box for each choice, then Save stock and Cancel.
//
// WHY IMPORTANT
//   Restocking is the most common change an owner makes. This lets you do it in seconds without opening the whole Edit form.
//
// DANGER
//   1. It must show the server's refusal (someone changed the product) and box errors; never close silently.
//   2. It must not offer to create new sizes or prices (that is Edit): only stock numbers change.
//
// WHAT IT SOLVES
//   Real life: you sold 3 blouses, press Update stock, tap − three times next to "M, Red", press Save stock.
//
// SYSTEM DESIGN
//   Layer: component (drawing only). Flow: ProductRow -> useQuickStock -> StockPanel. In: product, quick (the hook's object), counted. Out: a panel.
//   Must never: call the API (the hook does). Scale: at most 30 boxes.
//
// SYSTEM DESIGN PRINCIPLE
//   Separation of concerns: rules in lib/quickStock.js, state in the hook, drawing here.
//
// RULES
//   1. Digits only (the hook cleans them). 2. − and + stop at 0 and 100000. 3. Save is off until something changed.
//
// WHY IT IS USED
//   Inside ProductRow when quick.open is true.
//
// PRACTICAL EXAMPLE
//   {quick.open && <StockPanel product={product} quick={quick} counted={counted} />}
//
// DECISIONS
//   - Failed load shows a sentence and Cancel; reopening tries again (no hidden retry loop).
//   - A choice with sold-out or low numbers shows a soft word under its box.
//
// WHERE USED
//   components/owner/ProductRow.js.
//
// TRADEOFFS
//   + Fast. - One extra read each time it opens (so numbers are never old).
//
// HOW TO USE
//     <StockPanel product={{ id, name }} quick={quick} counted />
//
// REUSE IN FUTURE PROJECTS
//   (a) A hotel: "rooms left" per room type. (b) A pharmacy: quick restock per medicine. Copy StockPanel with useQuickStock and lib/quickStock.
//
// WHEN SOMETHING GOES WRONG
//   - Save stock stays grey: nothing changed (dirty false) or it is saving.
//   - Red message under a box: that number is not allowed (whole numbers 0 to 100000).
//   - "Someone changed this product": reopen the panel and repeat.
//
// =============================================================================
// EXPLAINED PIECE BY PIECE
//   model.items map   = ONE BOX PER CHOICE.
//   bump / setValue   = THE + / - BUTTONS AND TYPING.
//   choiceStatus      = A SMALL WORD UNDER A LOW OR SOLD-OUT BOX.
//   Save / Cancel     = SEND, OR CLOSE.
// =============================================================================


import { choiceStatus } from '../../lib/quickStock';
import { MAX_STOCK } from '../../lib/sizesTable';
import { buttonClass } from './buttonStyles';

// StockPanel: the "Update stock" panel under a product row. It only DRAWS what useQuickStock
// holds; all rules live in lib/quickStock.js and the hook.
//   product  { id, name }
//   quick    the object returned by useQuickStock()
//   counted  false when the product was never counted (title says "Count stock")
export default function StockPanel({ product, quick, counted }) {
  const { phase, model, values, errors, message, dirty, toggle, setValue, bump, save } = quick;
  const saving = phase === 'saving';

  return (
    <div className="flex flex-col gap-3 border-t border-orange-200 bg-brand-cream p-4">
      <h3 className="font-display text-base font-bold text-brand-navy">
        {counted ? 'Update stock' : 'Count stock'}: {product.name}
      </h3>

      {phase === 'loading' && <p className="text-sm text-gray-600">Loading the current numbers...</p>}

      {/* A failed read: say so and let her close the panel; opening it again tries again. */}
      {phase === 'failed' && (
        <p role="alert" className="text-sm text-red-600">
          {message || 'Could not load the stock.'} Close this and open it again to try once more.
        </p>
      )}

      {/* Choices named but no rows listed: the panel cannot invent rows, Edit does that. */}
      {model && model.kind === 'needs-choices' && (
        <p className="text-sm text-gray-700">
          This product has choices (like sizes) but none are listed yet. Press Edit to add them, then count here.
        </p>
      )}

      {model && model.items.length > 0 && (
        <>
          <p className="text-xs text-gray-600">
            Change the numbers, then press Save stock. Only the stock numbers change.
          </p>
          <div className="flex flex-wrap gap-3">
            {model.items.map((item) => {
              // A small word under the box for sold out or low (nothing when the number is fine).
              const status = choiceStatus(values[item.key]);
              return (
                <div key={item.key} className="flex min-w-[150px] flex-col gap-1.5 rounded-xl border border-gray-100 bg-white px-3 py-2.5">
                  <span className="text-sm font-semibold text-brand-navy">{item.label}</span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => bump(item.key, -1)}
                      aria-label={`One less ${item.label}`}
                      className="h-9 w-9 rounded-lg border border-gray-200 bg-white text-lg font-semibold text-brand-navy hover:bg-gray-50"
                    >
                      &minus;
                    </button>
                    <input
                      inputMode="numeric"
                      value={values[item.key] ?? ''}
                      onChange={(e) => setValue(item.key, e.target.value)}
                      placeholder="0"
                      aria-label={`Stock for ${item.label}`}
                      aria-invalid={errors[item.key] ? 'true' : undefined}
                      maxLength={String(MAX_STOCK).length}
                      className="h-9 w-16 rounded-lg border border-gray-300 text-center text-sm font-semibold text-brand-navy focus:border-brand-orange focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => bump(item.key, 1)}
                      aria-label={`One more ${item.label}`}
                      className="h-9 w-9 rounded-lg border border-gray-200 bg-white text-lg font-semibold text-brand-navy hover:bg-gray-50"
                    >
                      +
                    </button>
                  </div>
                  {errors[item.key] && <span className="text-xs text-red-600">{errors[item.key]}</span>}
                  {!errors[item.key] && status && <span className="text-xs text-gray-500">{status.text}</span>}
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* The general note: a refused save (for example, someone changed this product) lands here. */}
      {phase !== 'failed' && message && <p role="alert" className="text-sm text-red-600">{message}</p>}

      <div className="flex flex-wrap items-center gap-2">
        {model && model.items.length > 0 && (
          <button type="button" onClick={save} disabled={!dirty || saving} className={buttonClass('primary', dirty && !saving)}>
            {saving ? 'Saving...' : 'Save stock'}
          </button>
        )}
        <button type="button" onClick={toggle} className={buttonClass('neutral')}>Cancel</button>
        <span className="text-xs text-gray-500">Need a new size or colour, or a different price? Press Edit.</span>
      </div>
    </div>
  );
}
