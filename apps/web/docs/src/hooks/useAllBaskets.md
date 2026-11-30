**FILE: apps/web/src/hooks/useAllBaskets.js**

## RELATED FILES

- [apps/web/docs/src/hooks/useAllBaskets.md](useAllBaskets.md) (its guide, argument by argument)
- [apps/web/src/lib/baskets.js](../../../src/lib/baskets.js) (listBaskets and summarizeBaskets: the rules it calls)
- [apps/web/src/lib/cart.js](../../../src/lib/cart.js) (BASKETS_CHANGED_EVENT: the signal saveCart and clearCart send in this tab)
- [apps/web/tests/baskets.test.mjs](../../../tests/baskets.test.mjs) (tests the rules)
- [apps/web/src/components/market/BagButton.js](../../../src/components/market/BagButton.js) (uses it for the header number)
- [apps/web/src/components/market/BasketsView.js](../../../src/components/market/BasketsView.js) (uses it for the baskets page)
- [apps/web/src/components/shop/OtherBasketsNote.js](../../../src/components/shop/OtherBasketsNote.js) (uses it for "items from N other shops")

## WHY THIS FILE EXISTS

Three different screens need the same answer: "what baskets does this shopper have, across all shops?". They must also
stay up to date: add a dress in one tab and the bag in another tab changes; add in this tab and the bag changes at once.
One hook does the reading and the listening, so no screen repeats it (DRY).

## WHY IMPORTANT

The bag number is a promise: "you have things waiting". A stale number sends a shopper to checkout with the wrong idea
of what is in their baskets, or hides a basket they forgot.

## DANGER

Phone storage does not exist while the server builds the page, so this hook must read it only after the first paint
(inside useEffect). If it read it during the first render, the server page and the phone would disagree and React
would show a "hydration mismatch" error. That is why it starts with ready=false and nothing listed.

## WHAT IT SOLVES

Real life: Amina taps Add on a dress at one shop. Without leaving the page, the orange 1 on the header bag appears.
She opens another tab, removes the basket there, and the bag in the first tab goes back to empty.

## SYSTEM DESIGN

Architecture: custom hook (imperative shell) over the pure rules in lib/baskets.js. Layer: hook (client).
Flow: mount -> listBaskets(localStorage) -> state; storage event (another tab) or rahisisha:baskets-changed (this tab)
      -> read again -> state -> the screens redraw.
In: nothing. Out: { ready, baskets, shops, count, totalCents, refresh }.
Must never: write baskets, call the network, or read storage during the first render.
Scaling: a few reads of the shopper's own storage per change; nothing touches the server or the database.
Where it sits: client hooks, beside useCursorList and useLiveSearch.

## SYSTEM DESIGN PRINCIPLE

Single responsibility, functional core and imperative shell, event-driven updates (subscribe, do not poll),
clean-up of listeners on unmount so nothing leaks.

## RULES

1. ready stays false until the phone has been read once; screens draw nothing (or a skeleton) until then.
2. Listen to both signals: "storage" (other tabs) and our own event (this tab).
3. Always remove the listeners when the component goes away.

## DECISIONS

Alternative: React's useSyncExternalStore. Rejected for now: it needs a cached snapshot object and the extra care is
not worth it for a list this small. Alternative: poll every second. Rejected: needless work and a delay.
Alternative: one React context. Rejected: the header and the shop pages are in different layouts and cannot share a
provider; the storage itself is the shared place.

## WHERE USED

BagButton.js, BasketsView.js, OtherBasketsNote.js.

## TRADEOFFS

Gain: always-current numbers with no server cost. Cost: each user of the hook reads storage on its own (three small reads).

## HOW TO USE (worked example)

```js
const { ready, baskets, shops, count, totalCents } = useAllBaskets();
if (!ready) return null;                 // nothing before the phone has been read
return <span>{count} items from {shops} shops</span>;
```

## REUSE IN FUTURE PROJECTS

Example 1, a salon booking app: "bookings waiting to be paid" across salons, same hook with new prefixes in baskets.js.
Example 2, a farm produce market: baskets per farm. Copy the hook, baskets.js and the test.
Rahisisha specific: the storage names inside baskets.js. First test to run: "a broken basket is skipped and the others
still show". Snippet: const { count } = useAllBaskets(); // show <Badge>{count}</Badge> in any header

## WHEN SOMETHING GOES WRONG

Symptom: the bag never updates after Add. Cause: saveCart no longer sends BASKETS_CHANGED_EVENT. Symptom: a "hydration
failed" warning. Cause: storage was read during render. Symptom: the number is right in one tab and old in another.
Cause: the storage listener was removed.

## LINE BY LINE

```js
const [state, setState] = useState({ ready: false, baskets: [] });
```
Starts empty and not ready, so the server's page and the phone's first paint are identical. Phone storage does not exist on the server.

```js
const refresh = useCallback(() => {
  let store = null;
  try { store = window.localStorage; } catch { store = null; }
  setState({ ready: true, baskets: listBaskets(store) });
}, []);
```
Looks at the phone's storage again. Some browsers throw even when you only look at storage (blocked cookies); then there are simply no baskets and `ready` becomes true. `useCallback` keeps the same function between renders, so the listeners below are not added and removed every time.

```js
useEffect(() => {
  refresh();
  window.addEventListener('storage', refresh);
  window.addEventListener(BASKETS_CHANGED_EVENT, refresh);
  return () => { ...removeEventListener... };
}, [refresh]);
```
After the first paint: read once, then listen for two signals. `storage` is sent by the browser when ANOTHER tab changes a basket. `rahisisha:baskets-changed` is sent by `saveCart` and `clearCart` in THIS tab (the browser does not send `storage` to the tab that made the change). The returned function removes both listeners when the component goes away, so nothing keeps running for a screen that no longer exists.

```js
const sums = useMemo(() => summarizeBaskets(state.baskets), [state.baskets]);
return { ready: state.ready, baskets: state.baskets, ...sums, refresh };
```
The sums are worked out only when the list changes. The hook returns `ready`, `baskets`, `shops`, `count`, `totalCents` and `refresh`.

## WHEN SOMETHING GOES WRONG, RECAP

See the WHEN SOMETHING GOES WRONG section above: read the symptom, check the cause, then the file named there.

## IF YOU ONLY READ THIS PART

`useAllBaskets()` returns every basket on this phone with the sums, and keeps them current by listening to other tabs (`storage`) and to this tab (`rahisisha:baskets-changed`). It reads storage only after the first paint. Three screens use it: the header bag, the baskets page and the "other shops" line.
