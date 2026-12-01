**FILE: apps/web/src/hooks/usePulseOnIncrease.js**

## RELATED FILES

- [apps/web/src/hooks/usePulseOnIncrease.js](../../../src/lib/basketPanel.js) the code itself
- [apps/web/src/lib/basketPanel.js](../../../src/lib/basketPanel.js) the pure rule `shouldPulse`
- [apps/web/src/components/shop/BasketBar.js](../../../src/components/shop/BasketBar.js) the bar that flashes
- [apps/web/tests/basketFold.test.mjs](../../../tests/basketFold.test.mjs) tests the rule

## WHY THIS FILE EXISTS

It tells a component "the number just went up, flash for a moment". Real life: the till light that blinks once when an item is scanned.

## WHY IMPORTANT / DANGER

Without the "known earlier number" rule the bar would flash every time the page opens and the saved basket loads. The shopper would learn to ignore the flash, which defeats its purpose.

## SYSTEM DESIGN

Hook layer. Shopper taps Add -> CartProvider count changes -> this hook -> BasketBar adds `animate-pulse`. The decision lives in lib (`shouldPulse`, tested); the hook only does timing. It never touches storage or the network. 1 shop or 10,000 shops: it is per browser tab, so no scaling concern.

## HOW TO USE (worked example)

```js
const pulse = usePulseOnIncrease(count, ready);
// <button className={pulse ? 'animate-pulse bg-white/20' : ''}>
```

## REUSE IN FUTURE PROJECTS

Salon app: flash the "Bookings (3)" tab when a booking arrives. School fee tracker: flash the receipts total after a payment. Copy the hook and `shouldPulse`, rename the value. Copy checklist: the hook file, `shouldPulse` in your lib, first test to run: the pulse test. Ready snippet: `const flash = usePulseOnIncrease(unread, loaded);`.

## LINE BY LINE

```js
const [pulsing, setPulsing] = useState(false);
```
Whether the flash is on now. Real life: the light is on or off.
```js
const previous = useRef(null);
```
The number seen last time. `null` means "never seen a real one", which is what stops a flash on page load. A ref does not cause a redraw when it changes.
```js
if (!ready) return undefined;
```
While the saved basket is still loading, do nothing.
```js
const flash = shouldPulse(previous.current, value);
previous.current = value;
```
Ask the pure rule, then remember the new number. First time `previous.current` is null so the answer is false.
```js
const timer = setTimeout(() => setPulsing(false), PULSE_MS);
return () => clearTimeout(timer);
```
Switch the flash off after 900 ms; the cleanup cancels a late timer if the shopper leaves the page. Arguments: `value` (number), `ready` (boolean, default true). Returns true or false.

## WHEN SOMETHING GOES WRONG

| Symptom | Likely cause | Where to look | Fix |
|---|---|---|---|
| Bar flashes on page open | `ready` passed true before the basket loaded | BasketBar.js | pass `ready` from `useCart()` |
| Never flashes | value is not a number, or the component remounts on each change | BasketBar.js | keep one mounted bar |

## IF YOU ONLY READ THIS PART

Pass the count and `ready`; get back true for 900 ms after an increase. The rule is tested in basketFold.test.mjs.
