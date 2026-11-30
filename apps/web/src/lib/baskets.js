// =============================================================================
// FILE: apps/web/src/lib/baskets.js   (Week 30 Day 3, marketplace baskets)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/src/lib/baskets.md  (its guide, line by line)
//   apps/web/tests/baskets.test.mjs  (tests every rule in this file)
//   apps/web/src/lib/cart.js  (one shop's basket: parseCart, saveCart, clearCart; the key names come from here)
//   apps/web/src/hooks/useAllBaskets.js  (the hook that reads these baskets in the browser)
//   apps/web/src/components/market/BagButton.js  (the header bag with the number)
//   apps/web/src/components/market/BasketsView.js  (the "Your baskets" page body)
//   apps/web/src/components/shop/OtherBasketsNote.js  (the "you also have items from N other shops" line)
//   apps/web/src/components/shop/CartProvider.js  (remembers each shop's name using saveShopName)
//
// WHY THIS FILE EXISTS
//   Each shop keeps its own basket on the shopper's phone, under its own name (rahisisha-cart:<shop>). That is right for
//   paying, because one M-Pesa payment goes to one shop. But a shopper who adds a dress from one shop and shoes from another
//   needs ONE place that shows both, so nothing is forgotten. These pure functions look through the phone's saved baskets
//   and describe them: which shops, how many items, how much.
//
// WHY IMPORTANT
//   The marketplace only works if a shopper can shop at several shops and pay each one. If a basket is forgotten, the seller
//   loses a sale and the shopper loses the dress they wanted.
//
// DANGER
//   Baskets live in the phone's storage, which anyone can edit and which can hold old or broken text. This file never trusts
//   it: every basket goes through parseCart (the same clean-up the shop pages use), empty baskets are dropped, and nothing here
//   is used as a price for payment (the server always prices the order again). If this file crashed on one broken basket, the
//   whole bag icon would disappear for that shopper.
//
// WHAT IT SOLVES
//   Real life: Amina adds a dress at Zawadi Fashions and shoes at Mama Njeri Shoes. The bag in the header says 2. She opens
//   it and sees two cards, one per shop, each with its own total and its own Pay button.
//
// SYSTEM DESIGN
//   Architecture: functional core over a storage-like object (anything with length, key(i) and getItem(k)), so it is tested
//   with a plain fake and works with the real window.localStorage.
//   Layer: lib.
//   Flow: phone storage -> listBaskets -> useAllBaskets (hook) -> BagButton / BasketsView / OtherBasketsNote
//   In: the storage object. Out: plain arrays and numbers. Must never: write to storage (except saveShopName) or touch React.
//   Who depends on it: the hook and, through it, three components. A change in the basket shape needs cart.js and this file.
//   Scaling: the work grows with the number of shops THIS shopper has baskets in (capped at MAX_BASKETS), never with the
//   number of shops on the platform. 1 shop or 10,000 shops: the same few reads on the shopper's own phone.
//   Bad input: broken JSON, empty baskets, other keys in the storage and missing shop names are all handled.
//   Where it sits in Rahisisha: marketplace web layer, beside cart.js (one basket) and the storefront pages.
//
// SYSTEM DESIGN PRINCIPLE
//   Functional core and imperative shell. DRY (basket parsing is cart.js's parseCart, the key prefix is defined once).
//   Client-side state for something that needs no account: a basket is a draft, only a payment becomes a record.
//
// RULES
//   1. One basket per shop, never merged: each shop is paid on its own.
//   2. Empty baskets are not listed.
//   3. A shop's name comes from the small note the shop page saved; if there is none, the shop's address word is made
//      readable (zawadi-fashions -> Zawadi Fashions).
//   4. At most MAX_BASKETS shops are listed (20), the rest are ignored.
//   5. Totals are for showing only. The server decides the real price at checkout.
//
// DECISIONS
//   Alternative: a single combined basket paid at once. Rejected: one M-Pesa payment goes to one seller's till, and the
//   money must reach the right shop. Alternative: store baskets in the database. Rejected for now: it needs login, and most
//   first-time shoppers will not log in; the phone's storage needs nothing. Later, "save my baskets" could sync them.
//
// WHERE USED
//   useAllBaskets.js, CartProvider.js (saveShopName), and the tests.
//
// TRADEOFFS
//   Gain: no login, no server cost, works at once. Cost: baskets live on one phone and one browser; clearing the browser's
//   data or switching phone loses them. Change it when: shoppers ask to continue on another device.
//
// HOW TO USE
//   const baskets = listBaskets(window.localStorage);   // [{ slug, shopName, items, count, totalCents }]
//   const sums = summarizeBaskets(baskets);              // { shops: 2, count: 3, totalCents: 560000 }
//   saveShopName('zawadi-fashions', 'Zawadi Fashions');  // called by the shop page, so the name shows later
//
// REUSE IN FUTURE PROJECTS
//   Example 1, a salon booking app: carts per salon instead of per shop; rename the prefixes.
//   Example 2, a farm produce market: baskets per farm. Same functions, new key names.
//   Rahisisha specific: the "rahisisha-cart:" and "rahisisha-shop-meta:" names, M-Pesa wording elsewhere.
//   General: everything else. Copy checklist: this file, baskets.test.mjs, cart.js (parseCart), useAllBaskets.js.
//   First test to run: "a broken basket is skipped and the others still show".
//   Snippet for another project: const carts = listBaskets(window.localStorage); // shows every salon's cart
//
// WHEN SOMETHING GOES WRONG
//   Symptom: the bag shows 0 but a shop shows items. Cause: the shop's basket key name changed in cart.js; PREFIX here must
//   match cartKey there. Symptom: a shop shows as "Zawadi Fashions" instead of its real name. Cause: the shop page never
//   passed shopName to CartProvider, so no name was saved; visit that shop once. Symptom: nothing listed in a private
//   window. Cause: the browser blocks storage; baskets then live only on that shop page until it is refreshed.
// =============================================================================

// =============================================================================
// EXPLAINED PIECE BY PIECE (simple words)
//   CART_PREFIX / META_PREFIX: the names the phone files things under.
//   listBaskets: look at everything saved, keep the shop baskets that have items.
//   summarizeBaskets: add them up for the bag number.
//   saveShopName / readableShopName: remember or work out each shop's name.
// =============================================================================
import { cartCount, cartTotalCents, parseCart } from './cart.js';

// The names the phone files things under. CART_PREFIX must be the same as cartKey() in cart.js.
export const CART_PREFIX = 'rahisisha-cart:';
export const META_PREFIX = 'rahisisha-shop-meta:';

// The most shops we list for one shopper. A real shopper has a handful; this stops a broken storage from making a huge page.
export const MAX_BASKETS = 20;

// readableShopName(slug) -> 'Zawadi Fashions'
// What: a shop's address word made readable, for when the shop's real name was never saved.
// Example: 'zawadi-fashions' -> 'Zawadi Fashions'. An empty word gives 'Shop'.
export function readableShopName(slug) {
  const words = String(slug ?? '').split('-').filter(Boolean);
  if (words.length === 0) return 'Shop';
  return words.map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
}

// Read one shop's saved name from the little note (never throws). Returns '' when there is none.
function readShopName(store, slug) {
  try {
    const raw = store.getItem(`${META_PREFIX}${slug}`);
    if (!raw) return '';
    const meta = JSON.parse(raw);
    return meta && typeof meta.name === 'string' ? meta.name.trim().slice(0, 80) : '';
  } catch {
    return '';
  }
}

// shopNameFor(store, slug) -> 'Zawadi Fashions'
// What: the saved name for one shop, or its readable address word. Used by the paid-orders ledger so a receipt names the shop.
export function shopNameFor(store, slug) {
  return (store ? readShopName(store, slug) : '') || readableShopName(slug);
}

// listBaskets(store) -> [{ slug, shopName, items, count, totalCents }]
// What: every shop basket on this phone that has at least one item, sorted by shop name (A to Z) so the order is steady.
//   store = anything with length, key(i), getItem(k) (window.localStorage, or a fake in a test). null gives [].
// Why: one place that knows how to find all baskets; the screens only draw what it returns.
// Example: a phone holding cart:zawadi (2 items), cart:njeri (1 item) and an emptied cart:old -> two baskets, sorted by name:
//   "Mama Njeri Shoes" then "Zawadi Fashions".
export function listBaskets(store) {
  if (!store) return [];
  const found = [];
  try {
    for (let i = 0; i < store.length; i += 1) {
      const key = store.key(i);
      if (typeof key !== 'string' || !key.startsWith(CART_PREFIX)) continue;
      const slug = key.slice(CART_PREFIX.length);
      if (!slug) continue;
      const items = parseCart(store.getItem(key));
      if (items.length === 0) continue; // an emptied basket is not a basket
      found.push({
        slug,
        shopName: readShopName(store, slug) || readableShopName(slug),
        items,
        count: cartCount(items),
        totalCents: cartTotalCents(items),
      });
    }
  } catch {
    // Storage blocked halfway: show what we already found.
  }
  return found
    .sort((a, b) => a.shopName.localeCompare(b.shopName) || a.slug.localeCompare(b.slug))
    .slice(0, MAX_BASKETS);
}

// summarizeBaskets(baskets) -> { shops, count, totalCents }
// What: the numbers for the bag and the top of the page. shops = how many shops, count = items in all, totalCents = money in all.
// Example: [{count:2,totalCents:500000},{count:1,totalCents:60000}] -> { shops: 2, count: 3, totalCents: 560000 }
export function summarizeBaskets(baskets = []) {
  return baskets.reduce(
    (sum, b) => ({ shops: sum.shops + 1, count: sum.count + b.count, totalCents: sum.totalCents + b.totalCents }),
    { shops: 0, count: 0, totalCents: 0 },
  );
}

// saveShopName(store, slug, name)
// What: remember a shop's real name next to its basket, so the baskets page can say "Zawadi Fashions" and not "zawadi-fashions".
// Safe: storage blocked or full does nothing. Only a short name is kept.
export function saveShopName(store, slug, name) {
  if (!store || !slug || typeof name !== 'string' || !name.trim()) return;
  try {
    store.setItem(`${META_PREFIX}${slug}`, JSON.stringify({ name: name.trim().slice(0, 80) }));
  } catch {
    // Not worth crashing a shop page for a name.
  }
}
