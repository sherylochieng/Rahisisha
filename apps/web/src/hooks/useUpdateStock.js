'use client';

/**
 * FILE: apps/web/src/hooks/useUpdateStock.js   (Week 30 Day 5, Batch C1c web: Update stock)
 *
 * RELATED FILES:
 *  - apps/web/docs/src/hooks/useUpdateStock.md : the guide for this file.
 *  - apps/web/src/lib/stockAdjust.js : the rules (checkQuantityForTab, stockPreview, TAB_WORDS, REDUCE_REASONS).
 *  - apps/web/src/lib/stockView.js : variantChoices() builds the size list.
 *  - apps/web/src/lib/quickStock.js : cleanTyped() keeps digits only.
 *  - apps/web/src/lib/api.js : api.addStock, api.reduceStock, api.recountStock send the change.
 *  - apps/web/src/components/owner/UpdateStockPanel.js : the panel that shows this hook's state.
 *  - apps/web/src/components/owner/StockRow.js : opens the panel and refreshes the list after a save.
 *  - apps/web/src/hooks/useAddStock.js : the older Add-only hook; this hook replaces its use in StockRow (the file is kept, nothing removed).
 *  - apps/api/src/controllers/stock.controller.js : the three POST endpoints this hook calls.
 *
 * WHY THIS FILE EXISTS: Add, Reduce and Count are three tabs of ONE panel that share the size picker, the number box
 *   and the note. One hook holds that shared state and picks the right API call, so the panel is a thin shell.
 * WHY IMPORTANT: this is the screen where the owner changes real stock numbers. A wrong call here changes what buyers can order.
 * DANGER: if submit sent Reduce to the Add address, stock would go UP. The tab -> call table below is the one place that decides;
 *   a test in stockAdjust.test.mjs pins the tab words, and the API tests pin each endpoint. A double tap must not save twice.
 * WHAT IT SOLVES: "2 handbags broke": open the row, tap Update stock, Reduce stock, type 2, pick Damaged, Reduce stock.
 * SYSTEM DESIGN: layer = hook (imperative shell). Flow:
 *   Owner phone -> UpdateStockPanel -> [useUpdateStock] -> api.reduceStock -> POST /v1/stock/variants/:id/reduce -> controller -> service -> Postgres.
 *   In: { variants, onSaved }. Out: state and actions. It never touches the DOM or the router (StockRow passes onSaved).
 *   Scaling: one small request per tap. Two taps at once: ignored while saving; two phones at once: the API's atomic UPDATE decides.
 * SYSTEM DESIGN PRINCIPLE: functional core (stockAdjust.js) and imperative shell (this hook); DRY (one hook, not three); idempotent UI (a second tap while saving does nothing).
 * RULES: switching tab clears the number, reason and note (a "5" typed for Add must never be saved as a Reduce);
 *   the size you picked stays; the note is cut at 200 characters; Cancel/close clears everything.
 * DECISIONS: one hook with a tab value, instead of useAddStock + useReduceStock + useRecountStock, because they share four of five fields.
 *   No optimistic update: the list refreshes from the server, so the number you see is the number saved.
 * WHERE USED: StockRow.js.
 * TRADEOFFS: one slightly larger hook; in return the panel has one state object and tabs cannot disagree.
 * HOW TO USE:
 *   const update = useUpdateStock({ variants: item.variants, onSaved: () => router.refresh() });
 *   update.toggle();            // open or close the panel
 *   update.setTab('reduce');    // 'add' | 'reduce' | 'count'
 *   update.setQuantity('2'); update.setReason('damaged'); await update.submit();
 *   Read: update.open, update.tab, update.preview, update.error, update.saving, update.canSave, update.choices, update.chosen.
 * REUSE IN FUTURE PROJECTS: a farm produce marketplace ("Harvested / Spoiled / Count the crates"): copy this file and
 *   stockAdjust.js, change the three api calls and the reason list. A school shop: same, rename the words.
 *   Copy checklist: this file, stockAdjust.js, quickStock.cleanTyped, api.js calls, their tests.
 * WHEN SOMETHING GOES WRONG: the button stays grey -> the number is empty or fails the tab's rule (read preview.problem).
 *   Red "You only have N" -> the page was stale; close and reopen. "Could not save" -> network; tap again (nothing was saved).
 *
 * EXPLAINED PIECE BY PIECE: every state value and function below has a comment with a real example.
 */

import { useCallback, useMemo, useState } from 'react';
import { api } from '../lib/api';
import { cleanTyped } from '../lib/quickStock';
import { variantChoices } from '../lib/stockView';
import { checkQuantityForTab, stockPreview, DEFAULT_REDUCE_REASON } from '../lib/stockAdjust';

export function useUpdateStock({ variants, onSaved }) {
  // choices: the sizes to pick from, e.g. "M (4)", "L (2)". One entry for a product with a single stock number.
  const choices = useMemo(() => variantChoices(variants), [variants]);

  // open: is the Update stock panel showing? Example: you tapped "Update stock".
  const [open, setOpen] = useState(false);
  // tab: which job: 'add' | 'reduce' | 'count'. The panel always opens on Add (the most common job).
  const [tab, setTabState] = useState('add');
  // variantId: the size you picked. null means "the first size", so a refreshed list never leaves a stale id.
  const [variantId, setVariantId] = useState(null);
  // quantityText: what you typed, as text so "" and "0" differ. Example: "2".
  const [quantityText, setQuantityText] = useState('');
  // reason: only used by Reduce. Example: 'damaged'.
  const [reason, setReasonState] = useState(DEFAULT_REDUCE_REASON);
  // note: the optional sentence for the history. Example: "Strap broke while packing".
  const [note, setNote] = useState('');
  // phase: 'idle' or 'saving'. While saving, a second tap is ignored.
  const [phase, setPhase] = useState('idle');
  // error: a plain sentence from the API (or the check), '' when fine.
  const [error, setError] = useState('');

  // chosen: the size object we act on. Example: { id, text: 'M (4)', stock: 4 }.
  const chosen = choices.find((c) => c.id === variantId) ?? choices[0] ?? null;
  const current = chosen ? chosen.stock : 0;

  // preview: "Total stock now: 12" and "after adding: 22" (or the red problem sentence). See stockAdjust.stockPreview.
  const preview = stockPreview(tab, current, quantityText);
  const canSave = chosen !== null && phase !== 'saving' && preview.valid;

  // clear: wipe the typed values (used when closing and when changing tab).
  const clear = useCallback(() => {
    setQuantityText('');
    setReasonState(DEFAULT_REDUCE_REASON);
    setNote('');
    setError('');
    setPhase('idle');
  }, []);

  // toggle: open or close the panel and always start clean on the Add tab.
  const toggle = useCallback(() => {
    setOpen((was) => !was);
    setTabState('add');
    clear();
  }, [clear]);

  // setTab: change job. Clears the number so a number typed for Add is never saved as Reduce.
  const setTab = useCallback(
    (next) => {
      setTabState(next);
      clear();
    },
    [clear],
  );

  // setQuantity: keep digits only and drop an old error as soon as you type again.
  const setQuantity = useCallback((text) => {
    setQuantityText(cleanTyped(text));
    setError('');
  }, []);

  const setReason = useCallback((value) => setReasonState(value), []);

  // submit: validate, then send the call that matches the tab. Never throws; the panel reads `error`.
  const submit = useCallback(async () => {
    if (phase === 'saving' || !chosen) return; // double tap, or no size to act on
    const check = checkQuantityForTab(tab, quantityText, chosen.stock);
    if (!check.ok) {
      setError(check.message);
      return;
    }
    setPhase('saving');
    setError('');
    try {
      const trimmed = note.trim();
      const withNote = trimmed ? { note: trimmed } : {};
      // The one place that decides which address a tab uses.
      if (tab === 'add') await api.addStock(chosen.id, { quantity: check.quantity, ...withNote });
      else if (tab === 'reduce') await api.reduceStock(chosen.id, { quantity: check.quantity, reason, ...withNote });
      else await api.recountStock(chosen.id, { quantity: check.quantity, ...withNote });
      setOpen(false);
      setTabState('add');
      clear();
      if (onSaved) onSaved();
    } catch (err) {
      setPhase('idle');
      setError(err?.details?.quantity || err?.message || 'Could not save the change. Please try again.');
    }
  }, [phase, chosen, tab, quantityText, note, reason, clear, onSaved]);

  return {
    open, tab, choices, chosen, quantityText, reason, note, preview, error, canSave,
    saving: phase === 'saving',
    toggle, setTab, setQuantity, setReason, submit,
    setNote: (text) => setNote(text.slice(0, 200)),
    pickVariant: (id) => {
      setVariantId(id);
      setError('');
    },
  };
}
