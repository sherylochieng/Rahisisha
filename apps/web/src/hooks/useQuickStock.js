// =============================================================================
// FILE: apps/web/src/hooks/useQuickStock.js   (Week 30 Day 3, Products page, step 2a)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/src/hooks/useQuickStock.md  (its guide)
//   apps/web/src/lib/quickStock.js  (all the rules; imported here)
//   apps/web/src/lib/sizesTable.js  (sizesFromApi and serverErrorsToSizes; imported here)
//   apps/web/src/lib/api.js  (getVariants and saveVariants)
//   apps/web/src/components/owner/StockPanel.js  (will draw it in 2b)
//   apps/api/src/controllers/variants.controller.js  (the API behind the two calls)
//
// WHY THIS FILE EXISTS
//   The "Update stock" panel in a product row needs state: open or closed, loading, the numbers in the boxes, the errors, and two
//   network calls (read the stock, save it). This hook holds that state. All decisions come from lib/quickStock.js.
//
// WHY IMPORTANT
//   It is the only code that talks to the stock API from the Products list. A mistake could save an old number over a newer
//   one; the hook reads fresh each time the panel opens and the API refuses stale saves.
//
// DANGER
//   1. Always read the product fresh on open (never reuse old numbers): another phone or a sale may have changed them.
//   2. Save sends the WHOLE table with only stock changed (quickStockBody): never build the body by hand here.
//   3. A refused save must stay open with the message and the error beside the right box; never close silently.
//
// WHAT IT SOLVES
//   Real life: after selling 3 blouses the owner taps Update stock, presses minus three times, taps Save stock. The panel closes
//   and the row shows the new total.
//
// SYSTEM DESIGN
//   Layer: hook (state and network). Flow: StockPanel -> useQuickStock -> api.getVariants -> sizesFromApi -> quickStockModel ...
//   -> validateQuickStock -> api.saveVariants(quickStockBody). In: { productId, onSaved }. Out: { open, phase, model, values,
//   errors, message, dirty, toggle, setValue, bump, save }. Must never: decide validity itself (lib does). Scale: one product's
//   sheet (max 30 rows). Two phones: the API's updatedAt check refuses the stale one, shown as the message.
//
// SYSTEM DESIGN PRINCIPLE
//   Functional core, imperative shell: lib/quickStock.js decides, this hook only holds state and calls the API. DRY with the full form
//   through shared sizesTable helpers.
//
// RULES
//   1. 'use client'. 2. Reload on every open. 3. Validate before sending. 4. Map server field errors to boxes. 5. Call onSaved so
//   the page refreshes its totals and counts.
//
// WHY IT IS USED
//   ProductRow / StockPanel (2b).
//
// PRACTICAL EXAMPLE
//   const q = useQuickStock({ productId: p.id, onSaved: () => router.refresh() });
//   <button onClick={q.toggle}>Update stock</button>  {q.open && q.model.items.map((i) => <input value={q.values[i.key]} onChange={(e) => q.setValue(i.key, e.target.value)} />)}
//
// DECISIONS
//   - No new API endpoint: the existing PUT already replaces the table safely.
//   - phase is one word ('idle','loading','ready','saving','failed') instead of several booleans, so impossible combinations cannot happen.
//   - Errors are kept by box key, so each message sits next to its box.
//
// WHERE USED
//   Step 2b ProductRow. Behaviour checked by a harness (see guide).
//
// TRADEOFFS
//   + Safe and simple. - One extra GET each time the panel opens (worth it for fresh numbers).
//
// HOW TO USE
//     const q = useQuickStock({ productId, onSaved: () => router.refresh() });
//     q.toggle()                 open (loads) or close
//     q.model.items              the boxes: [{ key, label, value }]
//     q.values[key]              the text in a box;  q.setValue(key, text);  q.bump(key, +1 or -1)
//     q.errors[key]              message beside a box;  q.message  general message
//     q.dirty                    true when Save should be on;  q.save()  validate and save
//
// REUSE IN FUTURE PROJECTS
//   (a) A pharmacy: quick restock panel per medicine batch. (b) A hotel: "rooms left" per room type. Copy the hook and
//   lib/quickStock.js; swap the two api calls. Snippet: useQuickStock({ productId, onSaved }). Checklist: copy both files and the
//   test file; first test: node --test tests/quickStock.test.mjs.
//
// WHEN SOMETHING GOES WRONG
//   - Panel shows old numbers: the reload on open was removed.
//   - Save does nothing: validation failed silently (check q.errors) or phase is 'saving'.
//   - "Someone changed this product": two phones saved at once; reopen the panel and repeat.
//   - A box error appears on the wrong box: the server error path no longer maps through serverErrorsToSizes.
//
// =============================================================================
// EXPLAINED PIECE BY PIECE
//   open / phase = IS THE PANEL OPEN, and WHAT IS IT DOING.
//   sizes = THE SHEET AS THE SERVER HAS IT (kept so only stock changes).
//   values / errors / message = THE BOXES, THE MISTAKES BESIDE THEM, THE GENERAL NOTE.
//   load = READ THE STOCK FRESH.  toggle = OPEN/CLOSE.  setValue / bump = TYPING and +/-.
//   save = CHECK, SEND, CLOSE (or stay open with the reason).
// =============================================================================


'use client';

import { useCallback, useMemo, useState } from 'react';
import { api } from '../lib/api';
import { sizesFromApi, serverErrorsToSizes } from '../lib/sizesTable';
import {
  PLAIN_KEY,
  quickStockModel,
  initialValues,
  applyQuickStock,
  validateQuickStock,
  quickStockBody,
  isDirty,
  bumpValue,
  cleanTyped,
} from '../lib/quickStock';

// useQuickStock({ productId, onSaved }): the little "Update stock" panel inside a product row.
//   Returns { open, phase, model, values, errors, message, dirty, toggle, setValue, bump, save }.
//   phase: 'idle' | 'loading' | 'ready' | 'saving' | 'failed'
// All the decisions (what to show, what is valid, what to send) live in lib/quickStock.js; this hook
// only holds the state and does the two network calls.
export function useQuickStock({ productId, onSaved }) {
  const [open, setOpen] = useState(false);
  const [phase, setPhase] = useState('idle');
  // The product's full sizes state as the server has it. Saving sends it back with only stock changed.
  const [sizes, setSizes] = useState(null);
  // The numbers in the boxes, as text, by key.
  const [values, setValues] = useState({});
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');

  const model = useMemo(() => (sizes ? quickStockModel(sizes) : null), [sizes]);
  const dirty = model ? isDirty(model, values) : false;

  // load(): read the product's current stock fresh every time the panel opens, so a number changed
  // from another phone or by a sale is never overwritten with an old one.
  const load = useCallback(async () => {
    setPhase('loading');
    setMessage('');
    setErrors({});
    try {
      const res = await api.getVariants(productId);
      const next = sizesFromApi(res.data);
      setSizes(next);
      setValues(initialValues(quickStockModel(next)));
      setPhase('ready');
    } catch (err) {
      setPhase('failed');
      setMessage(err?.message || 'Could not load the stock. Please try again.');
    }
  }, [productId]);

  const toggle = useCallback(() => {
    if (open) {
      setOpen(false);
      return;
    }
    setOpen(true);
    load();
  }, [open, load]);

  // setValue(key, text): typing in a box. Only digits are kept; that box's old error goes away.
  const setValue = useCallback((key, text) => {
    setValues((v) => ({ ...v, [key]: cleanTyped(text) }));
    setErrors((e) => {
      if (!e[key]) return e;
      const { [key]: _gone, ...rest } = e;
      return rest;
    });
  }, []);

  // bump(key, delta): the + and - buttons.
  const bump = useCallback((key, delta) => {
    setValues((v) => ({ ...v, [key]: bumpValue(v[key], delta) }));
  }, []);

  // save(): check, send, close. Mistakes stay on screen beside the right box.
  const save = useCallback(async () => {
    if (!sizes || phase === 'saving') return;
    const check = validateQuickStock(sizes, values);
    if (!check.ok) {
      setErrors(check.errors);
      return;
    }
    setPhase('saving');
    setMessage('');
    try {
      await api.saveVariants(productId, quickStockBody(sizes, values));
      setOpen(false);
      setPhase('idle');
      if (onSaved) onSaved();
    } catch (err) {
      setPhase('ready');
      // The server named the boxes that were wrong: show each beside its box.
      const mapped = err?.details ? serverErrorsToSizes(err.details, applyQuickStock(sizes, values)) : null;
      const byKey = {};
      if (mapped) {
        if (mapped.plainStock) byKey[PLAIN_KEY] = mapped.plainStock;
        for (const [key, e] of Object.entries(mapped.rows)) if (e.stock) byKey[key] = e.stock;
      }
      setErrors(byKey);
      setMessage(err?.message || 'Could not save the stock. Please try again.');
    }
  }, [sizes, phase, values, productId, onSaved]);

  return { open, phase, model, values, errors, message, dirty, toggle, setValue, bump, save };
}
