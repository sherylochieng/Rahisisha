'use client';

/**
 * FILE: apps/web/src/hooks/useAddStock.js   (Week 30 Day 5, Batch C1: the Stock page)
 *
 * RELATED FILES
 *   - apps/web/docs/src/hooks/useAddStock.md                  (this file's guide)
 *   - apps/web/src/lib/stockView.js                            (checkAddQuantity, afterAddText, variantChoices: the rules this hook uses)
 *   - apps/web/src/lib/api.js                                  (api.addStock: POST /v1/stock/variants/:id/add)
 *   - apps/web/src/lib/quickStock.js                           (cleanTyped: digits only)
 *   - apps/web/src/components/owner/AddStockPanel.js           (draws the form from what this hook returns)
 *   - apps/web/src/components/owner/StockRow.js                (owns the hook, refreshes the page after a save)
 *   - apps/web/tests/stockView.test.mjs                        (tests of the rules; the hook is a thin shell)
 *   - API: apps/api/src/controllers/stock.controller.js        (postAddStock) and stockMovements.service.js (addStock)
 *
 * WHY THIS FILE EXISTS: the Add stock form has state (open, which size, how many, note, saving, error). That state and the
 *   call to the API live here, so the component only draws and the rules stay in stockView.js (tested without React).
 * WHY IMPORTANT / DANGER: this sends a request that changes real stock. It must never send an unchecked quantity, and must not
 *   fire twice (a second tap while saving is ignored). After a save the page must refresh, or the old number stays on screen.
 * WHAT IT SOLVES: Amina taps Add stock on Handbag, types 10, presses Save. The number goes from 2 to 12 and the form closes.
 * SYSTEM DESIGN: hook layer (imperative shell). Flow:
 *   AddStockPanel -> useAddStock -> checkAddQuantity (pure) -> api.addStock -> API -> Postgres, then onAdded() -> router.refresh().
 *   In: variants [{ id, label, stock }], onAdded. Out: state and actions. Never: draw anything, or decide what a good number is.
 * SYSTEM DESIGN PRINCIPLE: functional core / imperative shell, single responsibility (one hook, one form), idempotent guard
 *   (ignore a second submit while saving).
 * RULES: digits only while typing; the size defaults to the first one; a note is optional (up to 200 characters); on a server
 *   refusal the message shows in the form and the form stays open with what she typed.
 * HOW TO USE
 *   const add = useAddStock({ variants: item.variants, onAdded: () => router.refresh() });
 *   <button onClick={add.toggle}>Add stock</button>  ...  <input value={add.quantityText} onChange={(e) => add.setQuantity(e.target.value)} />
 * REUSE IN FUTURE PROJECTS: a pharmacy "receive delivery" form, a farm marketplace "harvest in" form: pass your own variants and
 *   api call. Copy checklist: this file, stockView.js (the rules), the API method, a test for the rules.
 * WHEN SOMETHING GOES WRONG: numbers look old after a save = onAdded did not refresh; "Enter 1 or more" for a good number =
 *   check cleanTyped; a message like "stale" or "not found" = the product changed or was removed; reopen the page.
 */

import { useCallback, useMemo, useState } from 'react';
import { api } from '../lib/api';
import { cleanTyped } from '../lib/quickStock';
import { variantChoices, checkAddQuantity, afterAddText } from '../lib/stockView';

// useAddStock({ variants, onAdded }): everything the Add stock form needs.
// Real life: the storekeeper's receiving desk for one product.
export function useAddStock({ variants, onAdded }) {
  // The size choices ("M (3)", "L (5)"). Recomputed only when the sizes change.
  const choices = useMemo(() => variantChoices(variants), [variants]);

  const [open, setOpen] = useState(false);
  const [variantId, setVariantId] = useState(null); // null = "the first size", so a refreshed list never leaves a stale id
  const [quantityText, setQuantityText] = useState('');
  const [note, setNote] = useState('');
  const [phase, setPhase] = useState('idle'); // idle | saving
  const [error, setError] = useState('');

  // The size now chosen: the picked one if it still exists, otherwise the first.
  const chosen = choices.find((c) => c.id === variantId) ?? choices[0] ?? null;

  // The check of the typed number (pure) and the sentence under the box.
  const check = checkAddQuantity(quantityText);
  const after = check.ok && chosen ? afterAddText(chosen.stock, check.quantity) : '';

  // toggle: open or close the form. Closing clears what was typed, so reopening starts fresh.
  const toggle = useCallback(() => {
    setOpen((was) => !was);
    setQuantityText('');
    setNote('');
    setError('');
    setPhase('idle');
  }, []);

  // setQuantity: keep digits only; typing clears an old error.
  const setQuantity = useCallback((text) => {
    setQuantityText(cleanTyped(text));
    setError('');
  }, []);

  // submit: check, then send. A second tap while saving is ignored.
  const submit = useCallback(async () => {
    if (phase === 'saving' || !chosen) return;
    if (!check.ok) {
      setError(check.message);
      return;
    }
    setPhase('saving');
    setError('');
    try {
      const trimmed = note.trim();
      await api.addStock(chosen.id, trimmed ? { quantity: check.quantity, note: trimmed } : { quantity: check.quantity });
      setOpen(false);
      setQuantityText('');
      setNote('');
      setPhase('idle');
      if (onAdded) onAdded();
    } catch (err) {
      setPhase('idle');
      // The API's own words (for example "That would take this size above 100,000 items"), or the network message.
      setError(err?.details?.quantity || err?.message || 'Could not add the stock. Please try again.');
    }
  }, [phase, chosen, check, note, onAdded]);

  return {
    open, choices, chosen, quantityText, note, after, error,
    saving: phase === 'saving',
    toggle, submit, setQuantity,
    setNote: (text) => setNote(text.slice(0, 200)),
    pickVariant: setVariantId,
  };
}
