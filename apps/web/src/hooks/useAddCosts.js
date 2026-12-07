'use client';

/**
 * FILE: apps/web/src/hooks/useAddCosts.js   (Week 31 Day 2, "Add costs" quick list: what you type and the save)
 *
 * RELATED FILES:
 *  - apps/web/docs/src/hooks/useAddCosts.md : the guide for this file.
 *  - apps/web/src/components/owner/AddCostsForm.js : the only component that uses it.
 *  - apps/web/src/lib/costsView.js : draftsToItems, fillLines, saveSummary, BACKFILL_* (all the decisions).
 *  - apps/web/src/lib/api.js : api.saveCosts, the one call to the API.
 *  - apps/api/src/controllers/costs.controller.js : the endpoint it reaches (POST /v1/costs).
 *  - apps/web/src/hooks/useUpdateStock.js : the hook this one is modelled on.
 *
 * WHY THIS FILE EXISTS: the form needs memory (what you typed, the switch, saving, the result). That memory lives here so the form file
 *      only draws, and the rules stay in costsView.js (pure and tested).
 * WHY IMPORTANT: it is the place where "tap Save twice" is stopped and where a failed save keeps what you typed.
 * DANGER: if phase is not checked, a double tap sends two saves (harmless, the API only fills blanks, but confusing). If drafts were cleared
 *      on a failed save, you would retype every cost on a bad network. If onSaved is skipped, the list keeps products you already filled.
 * WHAT IT SOLVES: you type three costs, tap Save costs once, see "Saved 3 products. 41 past sales now have a cost."
 *
 * SYSTEM DESIGN: layer = hook (client state shell). Flow: AddCostsForm -> [useAddCosts] -> costsView rules -> api.saveCosts -> API -> Postgres.
 *      In: { rows, onSaved }. Out: values and actions for the form. Never: draws, or decides a rule (costsView does). One shop or 10,000:
 *      state for at most 20 rows. Two taps: the second is ignored while phase is 'saving'.
 * SYSTEM DESIGN PRINCIPLE: functional core / imperative shell; one job per hook; the optimistic-free approach (we show the API's answer, not a guess).
 * RULES: 1) the switch starts ON. 2) blank boxes are never sent. 3) a failed save keeps everything typed and shows the message.
 *      4) after a good save the boxes are cleared, the summary shows, and onSaved() refreshes the list.
 * DECISIONS: a hook (not state inside the component) because the logic is testable-by-reading and reusable by a future "Add costs" panel
 *      on the product page. TRADEOFFS: drafts are kept per page, so typing on page 1 then moving to page 2 loses them (save first).
 *
 * HOW TO USE (worked example):
 *   const c = useAddCosts({ rows, onSaved: () => router.refresh() });
 *   <input value={c.drafts[row.name] ?? ''} onChange={(e) => c.setCost(row.name, e.target.value)} />
 *   <button disabled={!c.canSave} onClick={c.save}>Save costs</button>
 * REUSE IN FUTURE PROJECTS: 1) Salon app: "service supply costs" bulk box list. 2) School fee tracker: "fee per class" bulk list.
 *      Snippet: const c = useAddCosts({ rows: classes, onSaved: reload }). Change the api call and the sentences in costsView.
 * WHEN SOMETHING GOES WRONG: Save stays grey -> a box has a bad number (the red words show) or nothing is typed. "Network" error text ->
 *      the API is off; your numbers are still there, tap again. 401 -> signed out; sign in again.
 *
 * EXPLAINED PIECE BY PIECE: state (drafts, backfill, phase, error, summary), parsed (what would be sent), setCost, save.
 */

import { useCallback, useMemo, useState } from 'react';
import { api } from '../lib/api';
import { draftsToItems, fillLines, saveSummary } from '../lib/costsView';

export function useAddCosts({ rows, onSaved }) {
  // drafts: what you typed, by product name, as text so "" and "0" differ. Example: { 'Floral dress': '1200' }.
  const [drafts, setDrafts] = useState({});
  // backfill: the switch "Also fill in my past sales". Starts ON (the owner chose this default).
  const [backfill, setBackfill] = useState(true);
  // phase: 'idle' or 'saving'. While saving, a second tap is ignored.
  const [phase, setPhase] = useState('idle');
  // error: a plain sentence from the API, '' when fine.
  const [error, setError] = useState('');
  // summary: the green box after a good save ({ headline, notes }), or null.
  const [summary, setSummary] = useState(null);

  // parsed: what would be sent right now ({ items, errors }). Recomputed only when the typing or the rows change.
  const parsed = useMemo(() => draftsToItems(rows, drafts), [rows, drafts]);
  // lines: the "will get a cost" sentences for the products you have typed.
  const lines = useMemo(() => fillLines(rows, drafts, backfill), [rows, drafts, backfill]);
  // canSave: something typed, nothing wrong, and not already saving.
  const canSave = parsed.items.length > 0 && Object.keys(parsed.errors).length === 0 && phase !== 'saving';

  // setCost: you typed in one box. Clears the old green box and any old error so the screen never shows stale news.
  const setCost = useCallback((name, text) => {
    setDrafts((was) => ({ ...was, [name]: text }));
    setSummary(null);
    setError('');
  }, []);

  // save: send the typed costs. Keeps your typing if it fails; clears it and refreshes the list if it works.
  const save = useCallback(async () => {
    if (!canSave) return;
    setPhase('saving');
    setError('');
    try {
      const answer = await api.saveCosts(parsed.items, backfill);
      setSummary(saveSummary(answer?.data?.results));
      setDrafts({});
      if (onSaved) onSaved();
    } catch (err) {
      setError(err?.message || 'Could not save. Please try again.');
    } finally {
      setPhase('idle');
    }
  }, [canSave, parsed.items, backfill, onSaved]);

  return { drafts, setCost, backfill, setBackfill, phase, error, summary, errors: parsed.errors, lines, canSave, save };
}
