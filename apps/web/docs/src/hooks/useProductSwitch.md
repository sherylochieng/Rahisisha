# useProductSwitch.js: an on/off switch that saves itself

**FILE:** `apps/web/src/hooks/useProductSwitch.js`   **Added in:** Week 30 Day 3, Products page, step 2a
**RELATED FILES:** [useProductSwitch.md](useProductSwitch.md) (its guide) · [productsView.js](../../../src/lib/productsView.js) (visibilityBody and marketplaceBody: what to save) · [api.js](../../../src/lib/api.js) (updateProduct: the save the caller passes) · `apps/web/src/components/owner/ProductRow.js` (will use it in 2b) (created in step 2b, so not a link yet) · [products.controller.js](../../../../api/src/controllers/products.controller.js) (PATCH /products/:id)

## 1. WHY THIS FILE EXISTS
The Products page has two on/off switches on every row ("Visible to buyers" and the marketplace). Each must move at once,
save itself, and go back with a sentence if the save fails. This hook is that behaviour for any switch.

## 2. WHY IMPORTANT
Two switches times many rows would otherwise be two copies of the same optimistic-update code per row. A bug (a switch
stuck in the wrong position, two requests racing) would show the owner a state that is not what buyers see.

## 3. DANGER
1. On failure the switch MUST go back; a switch that stays on while the server says off means the owner thinks a product
   is visible when buyers cannot see it.
2. A second tap while saving must be ignored (no two requests fighting).
3. After a refresh the switch must follow the server's value (the effect on initialOn).

## 4. WHAT IT SOLVES
Real life: the owner flips "Visible to buyers" off. It moves at once; the page refreshes its numbers. If her data
bundle drops, the switch jumps back and says "We couldn't reach the server...".

## 5. SYSTEM DESIGN
Layer: hook. Flow: component -> useProductSwitch -> save(next) (the caller supplies it: api.updateProduct with a
visibilityBody or marketplaceBody) -> onSaved (router.refresh). In: initialOn, save, onSaved. Out: { on, busy, error, toggle }.
Must never: know WHICH field it saves (the caller decides). Scale: one boolean and a flag per switch. Two taps: the second
is ignored while busy.

## 6. SYSTEM DESIGN PRINCIPLE
Separation of concerns (the hook knows switching, not products); optimistic UI with rollback; DRY across both switches.

## 7. RULES
1. 'use client'. 2. Always restore on error. 3. Ignore taps while busy. 4. Follow initialOn after refresh.

## 8. WHY IT IS USED
ProductRow (2b) uses it twice per row: once for visibility, once for the marketplace.

## 9. PRACTICAL EXAMPLE
const vis = useProductSwitch({ initialOn: view.visible, save: (on) => api.updateProduct(id, visibilityBody(on)), onSaved: () => router.refresh() });
<ToggleSwitch on={vis.on} busy={vis.busy} onToggle={vis.toggle} /> <p>{vis.error}</p>

## 10. DECISIONS
- Optimistic: the owner sees the change immediately (feels fast on slow data). Rejected: wait-for-server, which feels broken.
- The caller supplies save: keeps the hook reusable for any boolean (status, marketplace, a future "featured").

## 11. WHERE USED
Step 2b ProductRow. Behaviour checked by a harness (see guide).

## 12. TRADEOFFS
+ Fast-feeling and reusable. - Between the tap and the failure the screen shows the wrong state for a moment.

## 13. HOW TO USE
  const sw = useProductSwitch({ initialOn: product.list_in_marketplace, save: (on) => api.updateProduct(id, { listInMarketplace: on }), onSaved: () => router.refresh() });
  sw.on, sw.busy, sw.error, sw.toggle

## 14. REUSE IN FUTURE PROJECTS
(a) Salon app: "Accept online bookings" per service. (b) School app: "Show to parents" per notice. Copy the hook unchanged;
only your save function differs. Snippet: useProductSwitch({ initialOn, save: (on) => api.patch(id, { open: on }) }).

## 15. WHEN SOMETHING GOES WRONG
- Switch stays on after an error: the catch no longer restores it.
- Switch does not change after the page refreshes: the effect on initialOn was removed.
- Two requests at once: the busy guard was removed.

## 16. LINE BY LINE
```js
export function useProductSwitch({ initialOn, save, onSaved }) {
  const [on, setOn] = useState(Boolean(initialOn));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
```
`on` is what the owner sees; `busy` is true while saving; `error` is the failure sentence.
```js
useEffect(() => { setOn(Boolean(initialOn)); }, [initialOn]);
```
When the server's value changes (after the page refreshes) the switch follows it.
```js
const toggle = useCallback(async () => {
  if (busy) return;
  const next = !on; setOn(next); setBusy(true); setError('');
  try { await save(next); if (onSaved) onSaved(next); }
  catch (err) { setOn(!next); setError(err?.message || 'Could not save. Please try again.'); }
  finally { setBusy(false); }
}, [busy, on, save, onSaved]);
```
Ignores a tap while busy. Moves the switch at once, calls the caller's `save(next)`, tells the page on success (`onSaved`), and on failure puts the switch back and keeps the error words. `finally` always clears `busy`.
Returns `{ on, busy, error, toggle }`.

## 17. IF YOU ONLY READ THIS PART
`useProductSwitch` makes any on/off switch save itself: it moves at once, saves through the function you give it, refreshes the page on success and goes back with a sentence on failure. It does not know what it saves; the caller decides.
