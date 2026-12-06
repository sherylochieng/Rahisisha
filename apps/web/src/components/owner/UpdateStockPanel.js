/**
 * FILE: apps/web/src/components/owner/UpdateStockPanel.js   (Week 30 Day 5, Batch C1c web: Update stock)
 *
 * RELATED FILES:
 *  - apps/web/docs/src/components/owner/UpdateStockPanel.md : the guide for this file.
 *  - apps/web/src/hooks/useUpdateStock.js : all the state and the save; this file only draws it.
 *  - apps/web/src/lib/stockAdjust.js : UPDATE_TABS, TAB_WORDS, REDUCE_REASONS (every word on screen).
 *  - apps/web/src/lib/theme.js : the text sizes and the blue panel look.
 *  - apps/web/src/components/owner/buttonStyles.js : buttonClass('primary' | 'dangerSolid' | 'neutral').
 *  - apps/web/src/components/owner/StockRow.js : shows this panel under a counted row when you tap Update stock.
 *  - apps/web/src/components/owner/CountStockPanel.js : the FIRST count of a Not counted item (a different job, kept as it is).
 *
 * (6 Dec, shared kit v1) ADDED: the frame (title, X, Esc, light orange) now comes from apps/web/src/components/shared/OpenPanel.js and the tabs use THEME.tabOn/tabOff; the behaviour is unchanged.
 *
 * WHY THIS FILE EXISTS: you asked for one place to Add, Reduce or Count stock, with a clear preview and a way out.
 * WHY IMPORTANT: this is where stock changes. Clear words and a preview before saving prevent a wrong number reaching the shop.
 * DANGER: if the action button and the tab disagreed (say a red "Reduce stock" that adds), stock would go the wrong way.
 *   The button words come from TAB_WORDS[tab], the same table the hook uses, so they cannot drift apart.
 * WHAT IT SOLVES: "What does 'how many arrived' mean? Where do I exit?" Now: three tabs, an X, Cancel and Esc.
 * SYSTEM DESIGN: layer = component (thin shell). Flow: StockRow -> [UpdateStockPanel] <- useUpdateStock <- stockAdjust.js.
 *   In: { update (the hook's object), productName }. Out: markup. It holds no state of its own and never calls the API.
 *   Scaling: renders only for the one open row.
 * SYSTEM DESIGN PRINCIPLE: presentational component over a hook; DRY (one TAB_WORDS table); accessibility (tablist, labels, role="alert", Esc to close).
 * RULES: three tabs in this order; the X (top right), Cancel and Esc all close and clear; the Reduce button is red;
 *   "Why?" shows only on Reduce; the size picker shows only when the product has several sizes; Count shows its hint;
 *   the preview reads "Total stock now: X" then "after adding / reducing / your count: Y".
 * DECISIONS: tabs and not three panels, so the size, number box and note stay in the same place.
 * WHERE USED: StockRow.js.
 * TRADEOFFS: closing with X, Cancel and Esc is three ways to one action; you asked for the exit to be obvious.
 * HOW TO USE: {update.open && <UpdateStockPanel update={update} productName={item.name} />}
 * REUSE IN FUTURE PROJECTS: a farm marketplace "Update harvest" panel or a school shop "Update books": copy this file with
 *   stockAdjust.js and useUpdateStock.js, change the words in TAB_WORDS. Rahisisha-specific: the brand colours. General: the layout.
 *   Copy checklist: this file, the hook, stockAdjust.js, theme.js, buttonStyles.js kinds used here.
 * WHEN SOMETHING GOES WRONG: the panel does not close on Esc -> focus is outside the panel; click inside it once.
 *   Tabs do nothing -> the hook's setTab is not passed; check StockRow passes the whole `update` object.
 *
 * EXPLAINED PIECE BY PIECE: each block below says what it draws and why.
 */

import { buttonClass } from './buttonStyles';
import OpenPanel from '../shared/OpenPanel'; // (6 Dec) the shared frame: blue panel, title, X and Esc
import { THEME } from '../../lib/theme';
import { UPDATE_TABS, TAB_WORDS, REDUCE_REASONS } from '../../lib/stockAdjust';

export default function UpdateStockPanel({ update, productName }) {
  const words = TAB_WORDS[update.tab];
  const isReduce = update.tab === 'reduce';
  const { preview } = update;

  return (
    <OpenPanel title={`Update stock: ${productName}`} onClose={update.toggle}>
      {/* TABS: Add stock, Reduce stock, Count stock. The lit one is light orange with an orange outline, like a lit pill. */}
      <div role="tablist" aria-label="What do you want to do" className="flex flex-wrap gap-1.5">
        {UPDATE_TABS.map((t) => (
          <button
            key={t.value}
            type="button"
            role="tab"
            aria-selected={t.value === update.tab}
            onClick={() => update.setTab(t.value)}
            className={`${THEME.tab} ${t.value === update.tab ? THEME.tabOn : THEME.tabOff}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* The Count tab explains itself in one sentence. */}
      {words.hint && <p className={THEME.hint}>{words.hint}</p>}

      <div className="flex flex-wrap items-end gap-3">
        {/* Which size? Only when there is a real choice. */}
        {update.choices.length > 1 && (
          <label className={`flex flex-col gap-1 ${THEME.fieldLabel}`}>
            Which one?
            <select
              value={update.chosen?.id ?? ''}
              onChange={(e) => update.pickVariant(e.target.value)}
              className={`${THEME.field} px-2`}
            >
              {update.choices.map((c) => (
                <option key={c.id} value={c.id}>{c.text}</option>
              ))}
            </select>
          </label>
        )}

        {/* The number. The label changes with the tab. Digits only (the hook cleans what is typed). */}
        <label className={`flex flex-col gap-1 ${THEME.fieldLabel}`}>
          {words.quantityLabel}
          <input
            inputMode="numeric"
            value={update.quantityText}
            onChange={(e) => update.setQuantity(e.target.value)}
            placeholder={words.quantityPlaceholder}
            maxLength={6}
            aria-invalid={update.error || preview.problem ? 'true' : undefined}
            className={`${THEME.field} w-24 text-center font-semibold`}
          />
        </label>

        {/* Why? Only when reducing. */}
        {isReduce && (
          <label className={`flex flex-col gap-1 ${THEME.fieldLabel}`}>
            Why?
            <select value={update.reason} onChange={(e) => update.setReason(e.target.value)} className={`${THEME.field} px-2`}>
              {REDUCE_REASONS.map((r) => (
                <option key={r.value} value={r.value}>{r.label}</option>
              ))}
            </select>
          </label>
        )}

        {/* An optional note. */}
        <label className={`flex min-w-[180px] flex-1 flex-col gap-1 ${THEME.fieldLabel}`}>
          Note (optional)
          <input
            value={update.note}
            onChange={(e) => update.setNote(e.target.value)}
            placeholder={words.notePlaceholder}
            maxLength={200}
            className={`${THEME.field} font-normal`}
          />
        </label>
      </div>

      {/* PREVIEW BOX: not something you type in, just the result before you save. */}
      <div className="flex flex-wrap items-center gap-2 text-sm" aria-live="polite">
        <span className="inline-flex items-center rounded-xl border border-gray-200 bg-white px-3 py-1.5 font-semibold text-brand-navy">
          {preview.nowText}
        </span>
        {preview.valid && (
          <>
            <span aria-hidden="true" className="text-gray-400">&rarr;</span>
            <span className={`inline-flex items-center rounded-xl border px-3 py-1.5 font-semibold ${isReduce ? 'border-red-200 bg-red-50 text-red-700' : 'border-green-200 bg-green-50 text-green-700'}`}>
              {preview.afterText}
            </span>
          </>
        )}
      </div>

      {/* Problems: what the check says (live) or what the API answered. */}
      {(update.error || preview.problem) && (
        <p role="alert" className="text-sm text-red-600">{update.error || preview.problem}</p>
      )}

      {/* BUTTONS: Cancel, and the one action for this tab (red when it takes stock out). */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={update.submit}
          disabled={!update.canSave}
          className={buttonClass(isReduce ? 'dangerSolid' : 'primary', update.canSave)}
        >
          {update.saving ? 'Saving...' : words.actionLabel}
        </button>
        <button type="button" onClick={update.toggle} className={buttonClass('neutral')}>Cancel</button>
      </div>
    </OpenPanel>
  );
}
