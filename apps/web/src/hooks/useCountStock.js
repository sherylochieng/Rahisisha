'use client';

/**
 * FILE: apps/web/src/hooks/useCountStock.js   (Week 30 Day 5, Batch C1b: Stock list v2)
 *
 * RELATED FILES:
 *  - apps/web/docs/src/hooks/useCountStock.md : the guide for this file.
 *  - apps/web/src/lib/stockView.js : checkCountQuantity() decides if the typed number is good.
 *  - apps/web/src/lib/quickStock.js : cleanTyped() keeps digits only.
 *  - apps/web/src/lib/api.js : api.countStock() sends the number to the API.
 *  - apps/web/src/components/owner/CountStockPanel.js : the panel that shows this hook's state.
 *  - apps/web/src/components/owner/StockRow.js : opens the panel and refreshes the list after a save.
 *  - apps/api/src/services/stockMovements.service.js : countStock(), the API side of this save.
 *
 * WHY THIS FILE EXISTS: a product you never counted ("Not counted") needs a first number. This hook holds
 *   the typed number, the saving state and the error for that one job, so the panel stays a thin shell.
 * WHY IMPORTANT: without a first count the product never shows its stock on the shop and never appears as In stock.
 * DANGER: if the 409 "already counted" is not shown clearly, you could tap Save twice and think it failed.
 *   If digits are not cleaned, "12abc" could reach the API.
 * WHAT IT SOLVES: "I have 12 cooking oils but Stock says Not counted." Type 12, Save, the row turns In stock.
 * SYSTEM DESIGN: component -> useCountStock -> api.countStock -> POST /v1/stock/products/:id/count -> service -> Postgres.
 *   In: { productId, onCounted }. Out: state and actions for the panel. It never touches the DOM or the router.
 *   1 shop or 10,000: it only ever sends one small request per tap.
 * SYSTEM DESIGN PRINCIPLE: functional core (checkCountQuantity in lib) and imperative shell (this hook); single source of truth for the rule.
 * RULES: digits only; 0 is allowed (it means "I counted: none", the row reads Sold out); 100,000 is the top; a second tap while saving is ignored.
 * DECISIONS: a hook, not code inside the panel, because the same shape as useAddStock keeps the two panels easy to compare.
 * TRADEOFFS: no optimistic update; the list refreshes from the server so the number you see is the saved one.
 * HOW TO USE: const count = useCountStock({ productId: item.productId, onCounted: () => router.refresh() });
 *   then count.setQuantity('12'); await count.submit();  count.saving, count.error, count.quantityText, count.open, count.toggle.
 * REUSE IN FUTURE PROJECTS: a salon app "first stock of shampoo", a school shop "first count of exercise books":
 *   copy this file, change api.countStock to your call, keep checkCountQuantity.
 * WHEN SOMETHING GOES WRONG: Save does nothing -> the number is blank (error shows "Enter how many you have").
 *   "already counted" -> someone counted it in another tab; refresh and use Update stock instead.
 *
 * EXPLAINED PIECE BY PIECE: below, each state value and function has a comment saying what it holds and a real example.
 */

import { useCallback, useState } from 'react';
import { api } from '../lib/api';
import { cleanTyped } from '../lib/quickStock';
import { checkCountQuantity } from '../lib/stockView';

export function useCountStock({ productId, onCounted }) {
  // open: is the Count stock panel showing? Example: you tapped "Count stock" on a Not counted row.
  const [open, setOpen] = useState(false);
  // quantityText: what you typed, as text so "0" and "" are different. Example: "12".
  const [quantityText, setQuantityText] = useState('');
  // phase: 'idle' or 'saving'. While saving, a second tap is ignored.
  const [phase, setPhase] = useState('idle');
  // error: a plain sentence for the panel to show, '' when fine.
  const [error, setError] = useState('');

  // toggle: open or close the panel and always start clean, so an old number never shows up later.
  const toggle = useCallback(() => {
    setOpen((was) => !was);
    setQuantityText('');
    setError('');
    setPhase('idle');
  }, []);

  // setQuantity: keep only digits, and hide an old error as soon as you type again.
  const setQuantity = useCallback((text) => {
    setQuantityText(cleanTyped(text));
    setError('');
  }, []);

  // submit: check the number, send it, close the panel, tell the row to refresh.
  const submit = useCallback(async () => {
    if (phase === 'saving') return; // double tap
    const check = checkCountQuantity(quantityText);
    if (!check.ok) {
      setError(check.message);
      return;
    }
    setPhase('saving');
    setError('');
    try {
      await api.countStock(productId, { quantity: check.quantity });
      setOpen(false);
      setQuantityText('');
      setPhase('idle');
      if (onCounted) onCounted();
    } catch (err) {
      setPhase('idle');
      setError(err?.details?.quantity || err?.message || 'Could not save the count. Please try again.');
    }
  }, [phase, quantityText, productId, onCounted]);

  return { open, quantityText, error, saving: phase === 'saving', toggle, setQuantity, submit };
}
