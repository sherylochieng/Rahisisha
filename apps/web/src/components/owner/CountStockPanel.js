/**
 * FILE: apps/web/src/components/owner/CountStockPanel.js   (Week 30 Day 5, Batch C1b)
 *
 * RELATED FILES:
 *  - apps/web/docs/src/components/owner/CountStockPanel.md : guide.
 *  - apps/web/src/hooks/useCountStock.js : holds the state this panel draws.
 *  - apps/web/src/components/owner/AddStockPanel.js : the sister panel for products that already have a count.
 *  - apps/web/src/components/owner/StockRow.js : shows it inside a Not counted row.
 *
 * (6 Dec) ADDED: the panel now shows the same three tabs as Update stock (+ Add stock, - Reduce stock greyed out, Count stock lit) with a note that Add and Reduce
 *   unlock after the first count (a Not counted product has no size rows yet, so there is nothing to add to or reduce), the label "How many are on the shelf now?",
 *   and the "Total stock now -> after your count" preview box. The first-count behaviour (one API call, 0 allowed) is unchanged.
 *   Related: apps/web/src/lib/stockAdjust.js (UPDATE_TABS, TAB_WORDS), apps/web/src/lib/theme.js (THEME.tab, tabOn, tabDisabled).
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
import OpenPanel from '../shared/OpenPanel'; // (6 Dec) the shared frame: blue panel, title, X and Esc
import { THEME } from '../../lib/theme';
import { UPDATE_TABS, TAB_WORDS } from '../../lib/stockAdjust';
import { checkCountQuantity } from '../../lib/stockView';

export default function CountStockPanel({ count, productName }) {
  const canSave = count.quantityText !== '' && !count.saving;
  const words = TAB_WORDS.count;
  // The preview: a Not counted item has no number yet, so "Total stock now" says so; the second box shows what your count will make it.
  const check = checkCountQuantity(count.quantityText);
  return (
    <OpenPanel title={`Count stock: ${productName}`} onClose={count.toggle}>
      {/* The same three tabs as Update stock. Add and Reduce are greyed: there is nothing to add to until the first count exists. */}
      <div role="tablist" aria-label="What do you want to do" className="flex flex-wrap items-center gap-1.5">
        {UPDATE_TABS.map((t) =>
          t.value === 'count' ? (
            <span key={t.value} role="tab" aria-selected="true" className={`${THEME.tab} ${THEME.tabOn}`}>{t.label}</span>
          ) : (
            <button
              key={t.value}
              type="button"
              role="tab"
              disabled
              aria-selected="false"
              title="Available after your first count"
              className={`${THEME.tab} ${THEME.tabDisabled}`}
            >
              {t.label}
            </button>
          ),
        )}
        <span className={`ml-1 ${THEME.hint}`}>Add and Reduce unlock after your first count.</span>
      </div>
      <p className={THEME.hint}>You have not counted this item yet. Count what is on your shelf now.</p>
      <label className={`flex flex-col gap-1 ${THEME.fieldLabel}`}>
        {words.quantityLabel}
        <input
          inputMode="numeric"
          value={count.quantityText}
          onChange={(e) => count.setQuantity(e.target.value)}
          placeholder={words.quantityPlaceholder}
          maxLength={6}
          aria-invalid={count.error ? 'true' : undefined}
          className={`${THEME.field} w-24 text-center font-semibold`}
        />
      </label>
      {/* PREVIEW BOX: not something you type in, just the result before you save. */}
      <div className="flex flex-wrap items-center gap-2 text-sm" aria-live="polite">
        <span className="inline-flex items-center rounded-xl border border-gray-200 bg-white px-3 py-1.5 font-semibold text-brand-navy">Total stock now: not counted</span>
        {check.ok && (
          <>
            <span aria-hidden="true" className="text-gray-400">&rarr;</span>
            <span className="inline-flex items-center rounded-xl border border-green-200 bg-green-50 px-3 py-1.5 font-semibold text-green-700">{words.afterLabel}: {check.quantity}</span>
          </>
        )}
      </div>
      {count.error && <p role="alert" className="text-sm text-red-600">{count.error}</p>}
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={count.submit} disabled={!canSave} className={buttonClass('primary', canSave)}>
          {count.saving ? 'Saving...' : words.actionLabel}
        </button>
        <button type="button" onClick={count.toggle} className={buttonClass('neutral')}>Cancel</button>
      </div>
    </OpenPanel>
  );
}
