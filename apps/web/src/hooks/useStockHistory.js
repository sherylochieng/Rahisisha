'use client';

/**
 * FILE: apps/web/src/hooks/useStockHistory.js   (Week 30 Day 5, Batch C1: the Stock page)
 *
 * RELATED FILES
 *   - apps/web/docs/src/hooks/useStockHistory.md              (this file's guide)
 *   - apps/web/src/lib/stockView.js                            (historyView: turns an API line into words)
 *   - apps/web/src/lib/api.js                                  (api.getStockHistory: GET /v1/stock/products/:id/history)
 *   - apps/web/src/components/owner/StockHistory.js            (draws the lines from what this hook returns)
 *   - apps/web/src/components/owner/StockRow.js                (owns the hook)
 *   - API: apps/api/src/controllers/stock.controller.js (getHistory), stockMovements.service.js (readStockHistory)
 *
 * WHY THIS FILE EXISTS: the history is only needed when the owner opens it, so it is loaded on demand (not for every product
 *   on the page). This hook holds that load state: closed, loading, ready, failed.
 * WHY IMPORTANT / DANGER: reading only; it changes nothing. If it loaded every product's history up front, a 200-product page
 *   would make 200 requests. It must reload each time it opens, so the owner sees the newest lines after adding stock.
 * WHAT IT SOLVES: "Why does it say 3?" Amina taps History on Handbag and sees +10 Added by you, -1 Sold, ...
 * SYSTEM DESIGN: hook layer. StockHistory -> useStockHistory -> api.getStockHistory -> API -> Postgres. In: productId.
 *   Out: { open, phase, rows, message, toggle }. Never: write, or format words itself (historyView does).
 * SYSTEM DESIGN PRINCIPLE: lazy loading, single responsibility, functional core (historyView) / imperative shell (this).
 * RULES: open loads (every time); close hides; a failed load shows a calm message and opening again tries again.
 * HOW TO USE: const history = useStockHistory({ productId }); <button onClick={history.toggle}>History</button>
 * REUSE IN FUTURE PROJECTS: any "open a panel and load its list" need (an order's notes, a customer's visits): copy the file,
 *   change the api call and the view function.
 * WHEN SOMETHING GOES WRONG: always empty = the product has no lines yet (history starts from the day this feature went live);
 *   "Could not load" = network or the product was removed.
 */

import { useCallback, useState } from 'react';
import { api } from '../lib/api';
import { historyView } from '../lib/stockView';

// useStockHistory({ productId }): the on-demand history of one product.
// Real life: opening the stock book at one product's page.
export function useStockHistory({ productId }) {
  const [open, setOpen] = useState(false);
  const [phase, setPhase] = useState('idle'); // idle | loading | ready | failed
  const [rows, setRows] = useState([]);
  const [message, setMessage] = useState('');

  // load: ask the API and turn each line into words. Runs every time the panel opens.
  const load = useCallback(async () => {
    setPhase('loading');
    setMessage('');
    try {
      const res = await api.getStockHistory(productId);
      setRows((res.data?.items ?? []).map(historyView));
      setPhase('ready');
    } catch (err) {
      setPhase('failed');
      setMessage(err?.message || 'Could not load the history. Please try again.');
    }
  }, [productId]);

  // toggle: close if open, otherwise open and load.
  const toggle = useCallback(() => {
    if (open) {
      setOpen(false);
      return;
    }
    setOpen(true);
    load();
  }, [open, load]);

  return { open, phase, rows, message, toggle };
}
