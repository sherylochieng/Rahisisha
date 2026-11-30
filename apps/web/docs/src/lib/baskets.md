**FILE: apps/web/src/lib/baskets.js**

## RELATED FILES

- [apps/web/docs/src/lib/baskets.md](baskets.md) (its guide, line by line)
- [apps/web/tests/baskets.test.mjs](../../../tests/baskets.test.mjs) (tests every rule in this file)
- [apps/web/src/lib/cart.js](../../../src/lib/cart.js) (one shop's basket: parseCart, saveCart, clearCart; the key names come from here)
- [apps/web/src/hooks/useAllBaskets.js](../../../src/hooks/useAllBaskets.js) (the hook that reads these baskets in the browser)
- [apps/web/src/components/market/BagButton.js](../../../src/components/market/BagButton.js) (the header bag with the number)
- [apps/web/src/components/market/BasketsView.js](../../../src/components/market/BasketsView.js) (the "Your baskets" page body)
- [apps/web/src/components/shop/OtherBasketsNote.js](../../../src/components/shop/OtherBasketsNote.js) (the "you also have items from N other shops" line)
- [apps/web/src/components/shop/CartProvider.js](../../../src/components/shop/CartProvider.js) (remembers each shop's name using saveShopName)

## WHY THIS FILE EXISTS

Each shop keeps its own basket on the shopper's phone, under its own name (rahisisha-cart:<shop>). That is right for
paying, because one M-Pesa payment goes to one shop. But a shopper who adds a dress from one shop and shoes from another
needs ONE place that shows both, so nothing is forgotten. These pure functions look through the phone's saved baskets
and describe them: which shops, how many items, how much.

## WHY IMPORTANT

The marketplace only works if a shopper can shop at several shops and pay each one. If a basket is forgotten, the seller
loses a sale and the shopper loses the dress they wanted.

## DANGER

Baskets live in the phone's storage, which anyone can edit and which can hold old or broken text. This file never trusts
it: every basket goes through parseCart (the same clean-up the shop pages use), empty baskets are dropped, and nothing here
is used as a price for payment (the server always prices the order again). If this file crashed on one broken basket, the
whole bag icon would disappear for that shopper.

## WHAT IT SOLVES

Real life: Amina adds a dress at Zawadi Fashions and shoes at Mama Njeri Shoes. The bag in the header says 2. She opens
it and sees two cards, one per shop, each with its own total and its own Pay button.

## SYSTEM DESIGN

Architecture: functional core over a storage-like object (anything with length, key(i) and getItem(k)), so it is tested
with a plain fake and works with the real window.localStorage.
Layer: lib.
Flow: phone storage -> listBaskets -> useAllBaskets (hook) -> BagButton / BasketsView / OtherBasketsNote
In: the storage object. Out: plain arrays and numbers. Must never: write to storage (except saveShopName) or touch React.
Who depends on it: the hook and, through it, three components. A change in the basket shape needs cart.js and this file.
Scaling: the work grows with the number of shops THIS shopper has baskets in (capped at MAX_BASKETS), never with the
number of shops on the platform. 1 shop or 10,000 shops: the same few reads on the shopper's own phone.
Bad input: broken JSON, empty baskets, other keys in the storage and missing shop names are all handled.
Where it sits in Rahisisha: marketplace web layer, beside cart.js (one basket) and the storefront pages.

## SYSTEM DESIGN PRINCIPLE

Functional core and imperative shell. DRY (basket parsing is cart.js's parseCart, the key prefix is defined once).
Client-side state for something that needs no account: a basket is a draft, only a payment becomes a record.

## RULES

1. One basket per shop, never merged: each shop is paid on its own.
2. Empty baskets are not listed.
3. A shop's name comes from the small note the shop page saved; if there is none, the shop's address word is made
   readable (zawadi-fashions -> Zawadi Fashions).
4. At most MAX_BASKETS shops are listed (20), the rest are ignored.
5. Totals are for showing only. The server decides the real price at checkout.

## DECISIONS

Alternative: a single combined basket paid at once. Rejected: one M-Pesa payment goes to one seller's till, and the
money must reach the right shop. Alternative: store baskets in the database. Rejected for now: it needs login, and most
first-time shoppers will not log in; the phone's storage needs nothing. Later, "save my baskets" could sync them.

## WHERE USED

useAllBaskets.js, CartProvider.js (saveShopName), and the tests.

## TRADEOFFS

Gain: no login, no server cost, works at once. Cost: baskets live on one phone and one browser; clearing the browser's
data or switching phone loses them. Change it when: shoppers ask to continue on another device.

## HOW TO USE (worked example)

```js
const baskets = listBaskets(window.localStorage);   // [{ slug, shopName, items, count, totalCents }]
const sums = summarizeBaskets(baskets);              // { shops: 2, count: 3, totalCents: 560000 }
saveShopName('zawadi-fashions', 'Zawadi Fashions');  // called by the shop page, so the name shows later
```

## REUSE IN FUTURE PROJECTS

Example 1, a salon booking app: carts per salon instead of per shop; rename the prefixes.
Example 2, a farm produce market: baskets per farm. Same functions, new key names.
Rahisisha specific: the "rahisisha-cart:" and "rahisisha-shop-meta:" names, M-Pesa wording elsewhere.
General: everything else. Copy checklist: this file, baskets.test.mjs, cart.js (parseCart), useAllBaskets.js.
First test to run: "a broken basket is skipped and the others still show".
Snippet for another project: const carts = listBaskets(window.localStorage); // shows every salon's cart

## WHEN SOMETHING GOES WRONG

Symptom: the bag shows 0 but a shop shows items. Cause: the shop's basket key name changed in cart.js; PREFIX here must
match cartKey there. Symptom: a shop shows as "Zawadi Fashions" instead of its real name. Cause: the shop page never
passed shopName to CartProvider, so no name was saved; visit that shop once. Symptom: nothing listed in a private
window. Cause: the browser blocks storage; baskets then live only on that shop page until it is refreshed.

## LINE BY LINE

```js
export const CART_PREFIX = 'rahisisha-cart:';
export const META_PREFIX = 'rahisisha-shop-meta:';
export const MAX_BASKETS = 20;
```
The two names the phone files things under, and the most shops listed. `CART_PREFIX` must be the same as `cartKey()` in `cart.js`; a test saves with the real `saveCart` and finds it with `listBaskets`, so a rename cannot slip by.

```js
export function readableShopName(slug) { ... }
```
Splits the address word on `-`, drops empty pieces and capitalises each word: `mama-njeri-shoes` becomes `Mama Njeri Shoes`. An empty or missing word gives `Shop`. Used only when the shop's real name was never saved.

```js
function readShopName(store, slug) { ... }
```
Reads the small note `rahisisha-shop-meta:<slug>`, parses it and returns the trimmed name (cut at 80 letters). Anything broken returns `''` and never throws, so a damaged note only costs the nice name.

```js
export function listBaskets(store) { ... }
```
- `store` is anything with `length`, `key(i)` and `getItem(k)` (the real `localStorage`, or a plain fake in tests). `null` gives `[]`.
- Loops over every key. Keys that do not start with `rahisisha-cart:` are skipped (the customer's name, other sites, the shop notes). An empty shop word after the prefix is skipped.
- `parseCart(...)` is the same clean-up the shop pages use, so a basket is read the same way everywhere. A basket with no lines is skipped: an emptied basket is not a basket.
- Each kept basket gets `slug`, `shopName` (saved name or readable fallback), `items`, `count` (all quantities added) and `totalCents`.
- The outer `try/catch` means storage that fails halfway still shows what was found.
- The list is sorted by shop name (then slug) so the order never jumps, and cut to 20.
- Real life: `cart:zawadi` (2 items), `cart:njeri` (1 item) and an emptied `cart:old` give two baskets, Njeri first.

```js
export function summarizeBaskets(baskets = []) { return baskets.reduce(...) }
```
Adds up shops, items and money for the bag number and the page heading. Starts from `{ shops: 0, count: 0, totalCents: 0 }`, so an empty list gives zeros.

```js
export function saveShopName(store, slug, name) { ... }
```
Does nothing when the store, slug or name is missing or blank. Otherwise writes `{ "name": "<trimmed name, 80 letters>" }`. Storage full or blocked is swallowed: a missing name must never crash a shop page.

## WHEN SOMETHING GOES WRONG, RECAP

See the WHEN SOMETHING GOES WRONG section above: read the symptom, check the cause, then the file named there.

## IF YOU ONLY READ THIS PART

This file finds every shop's basket in the phone's storage (`listBaskets`), adds them up (`summarizeBaskets`) and remembers shop names (`saveShopName`). One basket per shop, never merged, because each shop is paid on its own. Prices here are for showing only: the server prices the order again at checkout. Run `cd apps/web && npm test` after touching it; the first test to look at is "a broken basket is skipped and the others still show".

## UPDATED (Week 30 Day 3, paid orders): shopNameFor(store, slug)

New small function: the saved name for one shop, or its readable address word. The paid-orders list ([paidOrders.md](paidOrders.md)) uses it so a receipt says "Zawadi Fashions" and not "zawadi-fashions". `readShopName` and `readableShopName` are unchanged. Tested in `paidOrders.test.mjs` ("the shop name for a receipt is the saved one or a readable fallback").
