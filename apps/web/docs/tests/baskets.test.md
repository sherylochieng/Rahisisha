**FILE: apps/web/tests/baskets.test.mjs**

## RELATED FILES

- [apps/web/docs/tests/baskets.test.md](baskets.test.md) (its guide, includes "how to use this when a test fails")
- [apps/web/src/lib/baskets.js](../../src/lib/baskets.js) (the file under test)
- [apps/web/src/lib/cart.js](../../src/lib/cart.js) (parseCart and the save/clear signal, also checked here)
- [apps/web/src/hooks/useAllBaskets.js](../../src/hooks/useAllBaskets.js) (the hook that uses these rules)

## WHY THIS FILE EXISTS

Pins the rules that find every shop's basket on the phone, add them up and remember shop names.

## WHY IMPORTANT

A wrong rule here means the header bag shows the wrong number, a basket is forgotten (a lost sale), or one broken basket
hides all the others.

## DANGER

Without these checks, a change to the storage key names in cart.js would silently make the bag show 0 for everyone.

## WHAT IT SOLVES

12 one-sentence checks: finding baskets, skipping empty and broken ones, ignoring other keys, names (saved and fallback),
sorting, the cap, the sums, saving a name, a real saveCart-to-listBaskets round trip with the change signal, and parseCart.

## SYSTEM DESIGN PRINCIPLE

Test the pure core with a plain fake storage (no browser).

## RULES

Imports end in .js. Each test has a REAL LIFE comment; each fixture a WHAT THIS IS comment.

## DECISIONS

A tiny fake store (length, key, getItem, setItem) instead of a browser library: it is all the rules need.

## WHERE USED

`npm test` in apps/web and CI.

## TRADEOFFS

Fast and exact, but the hook's listeners and the page drawing are checked by hand in the browser.

## HOW TO USE (worked example)

```js
cd apps/web && npm test
```

## REUSE IN FUTURE PROJECTS

Salon app or farm market: change the key names at the top and keep the tests. First one to run: "a broken basket is skipped
and the others still show".

## WHEN A TEST FAILS

Read the name as a sentence, find the REAL LIFE line, fix baskets.js (or cart.js for the last two) first.

## LINE BY LINE

- `fakeStore(data)` builds a phone's storage from a plain object (`length`, `key`, `getItem`, `setItem`, `removeItem`).
- `line(...)` and `cart(...)` make saved basket lines and the text a shop page would save.
- Found with their own totals: two shops, one with 2 dresses (KES 5,000).
- Empty baskets not listed: `[]` gives nothing.
- Broken basket skipped: `{{not json` does not hide the good one.
- Other keys ignored: the customer's name, a theme and a shop note are not baskets.
- Saved name used; fallback readable: `mama-njeri-shoes` becomes `Mama Njeri Shoes`, `''` becomes `Shop`, and a damaged note falls back to the readable word.
- Sorted by name: `apple` before `zebra`.
- Capped at 20 shops, and `null` store gives nothing.
- Sums: 2 shops, 3 items, KES 5,600; no argument gives zeros.
- Saving a name: trims, ignores blank names and a missing store.
- Round trip: with a fake `window`, the real `saveCart` writes a basket that `listBaskets` finds, `clearCart` removes it, and each sends the change signal once. This test fails if `cart.js` renames its storage key.
- `parseCart`: broken text gives nothing, odd lines are dropped, and a quantity of 99 is capped at 50.

## WHEN SOMETHING GOES WRONG, RECAP

See the WHEN SOMETHING GOES WRONG section above: read the symptom, check the cause, then the file named there.

## IF YOU ONLY READ THIS PART

Twelve checks protect the basket finder. If "a broken basket is skipped" or the round-trip test fails, fix those first: they are the ones that would make the bag show a wrong number or hide a basket.
