# useQuickStock.js: the Update stock panel state

**FILE:** `apps/web/src/hooks/useQuickStock.js`   **Added in:** Week 30 Day 3, Products page, step 2a
**RELATED FILES:** [useQuickStock.md](useQuickStock.md) (its guide) · [quickStock.js](../../../src/lib/quickStock.js) (all the rules; imported here) · [sizesTable.js](../../../src/lib/sizesTable.js) (sizesFromApi and serverErrorsToSizes; imported here) · [api.js](../../../src/lib/api.js) (getVariants and saveVariants) · `apps/web/src/components/owner/StockPanel.js` (will draw it in 2b) (created in step 2b, so not a link yet) · [variants.controller.js](../../../../api/src/controllers/variants.controller.js) (the API behind the two calls)

## 1. WHY THIS FILE EXISTS
The "Update stock" panel in a product row needs state: open or closed, loading, the numbers in the boxes, the errors, and two
network calls (read the stock, save it). This hook holds that state. All decisions come from lib/quickStock.js.

## 2. WHY IMPORTANT
It is the only code that talks to the stock API from the Products list. A mistake could save an old number over a newer
one; the hook reads fresh each time the panel opens and the API refuses stale saves.

## 3. DANGER
1. Always read the product fresh on open (never reuse old numbers): another phone or a sale may have changed them.
2. Save sends the WHOLE table with only stock changed (quickStockBody): never build the body by hand here.
3. A refused save must stay open with the message and the error beside the right box; never close silently.

## 4. WHAT IT SOLVES
Real life: after selling 3 blouses the owner taps Update stock, presses minus three times, taps Save stock. The panel closes
and the row shows the new total.

## 5. SYSTEM DESIGN
Layer: hook (state and network). Flow: StockPanel -> useQuickStock -> api.getVariants -> sizesFromApi -> quickStockModel ...
-> validateQuickStock -> api.saveVariants(quickStockBody). In: { productId, onSaved }. Out: { open, phase, model, values,
errors, message, dirty, toggle, setValue, bump, save }. Must never: decide validity itself (lib does). Scale: one product's
sheet (max 30 rows). Two phones: the API's updatedAt check refuses the stale one, shown as the message.

## 6. SYSTEM DESIGN PRINCIPLE
Functional core, imperative shell: lib/quickStock.js decides, this hook only holds state and calls the API. DRY with the full form
through shared sizesTable helpers.

## 7. RULES
1. 'use client'. 2. Reload on every open. 3. Validate before sending. 4. Map server field errors to boxes. 5. Call onSaved so
the page refreshes its totals and counts.

## 8. WHY IT IS USED
ProductRow / StockPanel (2b).

## 9. PRACTICAL EXAMPLE
const q = useQuickStock({ productId: p.id, onSaved: () => router.refresh() });
<button onClick={q.toggle}>Update stock</button>  {q.open && q.model.items.map((i) => <input value={q.values[i.key]} onChange={(e) => q.setValue(i.key, e.target.value)} />)}

## 10. DECISIONS
- No new API endpoint: the existing PUT already replaces the table safely.
- phase is one word ('idle','loading','ready','saving','failed') instead of several booleans, so impossible combinations cannot happen.
- Errors are kept by box key, so each message sits next to its box.

## 11. WHERE USED
Step 2b ProductRow. Behaviour checked by a harness (see guide).

## 12. TRADEOFFS
+ Safe and simple. - One extra GET each time the panel opens (worth it for fresh numbers).

## 13. HOW TO USE
  const q = useQuickStock({ productId, onSaved: () => router.refresh() });
  q.toggle()                 open (loads) or close
  q.model.items              the boxes: [{ key, label, value }]
  q.values[key]              the text in a box;  q.setValue(key, text);  q.bump(key, +1 or -1)
  q.errors[key]              message beside a box;  q.message  general message
  q.dirty                    true when Save should be on;  q.save()  validate and save

## 14. REUSE IN FUTURE PROJECTS
(a) A pharmacy: quick restock panel per medicine batch. (b) A hotel: "rooms left" per room type. Copy the hook and
lib/quickStock.js; swap the two api calls. Snippet: useQuickStock({ productId, onSaved }). Checklist: copy both files and the
test file; first test: node --test tests/quickStock.test.mjs.

## 15. WHEN SOMETHING GOES WRONG
- Panel shows old numbers: the reload on open was removed.
- Save does nothing: validation failed silently (check q.errors) or phase is 'saving'.
- "Someone changed this product": two phones saved at once; reopen the panel and repeat.
- A box error appears on the wrong box: the server error path no longer maps through serverErrorsToSizes.

## 16. LINE BY LINE
```js
const [open, setOpen] = useState(false);
const [phase, setPhase] = useState('idle');
const [sizes, setSizes] = useState(null);
const [values, setValues] = useState({});
const [errors, setErrors] = useState({});
const [message, setMessage] = useState('');
```
`open` shows the panel; `phase` is one word for what is happening; `sizes` keeps the product's whole sheet as read from the server; `values` are the boxes (text by key); `errors` sit beside boxes; `message` is the general note.
```js
const model = useMemo(() => (sizes ? quickStockModel(sizes) : null), [sizes]);
const dirty = model ? isDirty(model, values) : false;
```
`model` says which boxes to draw (recomputed only when `sizes` changes); `dirty` is true once a number differs from the loaded one.
```js
const load = useCallback(async () => {
  setPhase('loading'); ...
  const res = await api.getVariants(productId);
  const next = sizesFromApi(res.data);
  setSizes(next); setValues(initialValues(quickStockModel(next))); setPhase('ready');
}, [productId]);
```
Reads the product's current stock, turns it into screen state, and fills the boxes. On failure `phase` is `'failed'` and `message` says why.
```js
const toggle = useCallback(() => { if (open) { setOpen(false); return; } setOpen(true); load(); }, [open, load]);
```
Closing just closes; opening always reloads, so numbers are never old.
```js
const setValue = ... cleanTyped(text) ... remove that key's error
const bump = ... bumpValue(v[key], delta)
```
Typing keeps digits only and clears that box's old error; the + and - buttons stay between 0 and 100000.
```js
const save = useCallback(async () => {
  const check = validateQuickStock(sizes, values);
  if (!check.ok) { setErrors(check.errors); return; }
  setPhase('saving');
  await api.saveVariants(productId, quickStockBody(sizes, values));
  setOpen(false); setPhase('idle'); if (onSaved) onSaved();
  ...catch: setPhase('ready'); map err.details to boxes via serverErrorsToSizes; setMessage(err.message)
```
Checks first (nothing is sent if a box is wrong), then sends the body where only stock changed, closes and tells the page. If the API refuses, the panel stays open with the sentence and any box errors.
Returns `{ open, phase, model, values, errors, message, dirty, toggle, setValue, bump, save }`.

## 17. IF YOU ONLY READ THIS PART
`useQuickStock` runs the Update stock panel: it reads the product fresh on open, keeps the numbers the owner types, checks them with the form's rule, and saves with only stock changed. If a number is wrong or the API refuses, the panel stays open and says why.
