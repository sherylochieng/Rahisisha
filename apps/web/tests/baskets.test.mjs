// =============================================================================
// FILE: apps/web/tests/baskets.test.mjs   (Week 30 Day 3, marketplace baskets)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/tests/baskets.test.md  (its guide, includes "how to use this when a test fails")
//   apps/web/src/lib/baskets.js  (the file under test)
//   apps/web/src/lib/cart.js  (parseCart and the save/clear signal, also checked here)
//   apps/web/src/hooks/useAllBaskets.js  (the hook that uses these rules)
//
// WHY THIS FILE EXISTS
//   Pins the rules that find every shop's basket on the phone, add them up and remember shop names.
//
// WHY IMPORTANT
//   A wrong rule here means the header bag shows the wrong number, a basket is forgotten (a lost sale), or one broken basket
//   hides all the others.
//
// DANGER
//   Without these checks, a change to the storage key names in cart.js would silently make the bag show 0 for everyone.
//
// WHAT IT SOLVES
//   12 one-sentence checks: finding baskets, skipping empty and broken ones, ignoring other keys, names (saved and fallback),
//   sorting, the cap, the sums, saving a name, a real saveCart-to-listBaskets round trip with the change signal, and parseCart.
//
// SYSTEM DESIGN PRINCIPLE
//   Test the pure core with a plain fake storage (no browser).
//
// RULES
//   Imports end in .js. Each test has a REAL LIFE comment; each fixture a WHAT THIS IS comment.
//
// DECISIONS
//   A tiny fake store (length, key, getItem, setItem) instead of a browser library: it is all the rules need.
//
// WHERE USED
//   `npm test` in apps/web and CI.
//
// TRADEOFFS
//   Fast and exact, but the hook's listeners and the page drawing are checked by hand in the browser.
//
// EXPLAINED PIECE BY PIECE
//   fakeStore builds a phone's storage from an object; line makes a basket line; each test is one rule.
//
// HOW TO USE
//   cd apps/web && npm test
//
// REUSE IN FUTURE PROJECTS
//   Salon app or farm market: change the key names at the top and keep the tests. First one to run: "a broken basket is skipped
//   and the others still show".
//
// WHEN A TEST FAILS
//   Read the name as a sentence, find the REAL LIFE line, fix baskets.js (or cart.js for the last two) first.
// =============================================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { CART_PREFIX, META_PREFIX, MAX_BASKETS, listBaskets, readableShopName, saveShopName, summarizeBaskets } from '../src/lib/baskets.js';
import { BASKETS_CHANGED_EVENT, parseCart, saveCart, clearCart } from '../src/lib/cart.js';

// WHAT THIS IS: a phone's storage made from a plain object (the same shape as window.localStorage).
function fakeStore(data = {}) {
  const d = { ...data };
  return {
    get length() { return Object.keys(d).length; },
    key: (i) => Object.keys(d)[i] ?? null,
    getItem: (k) => (k in d ? d[k] : null),
    setItem: (k, v) => { d[k] = String(v); },
    removeItem: (k) => { delete d[k]; },
    dump: () => d,
  };
}
// WHAT THIS IS: one saved basket line, in the shape the shop pages save.
const line = (name, priceCents, quantity, extra = {}) => ({ productId: `p-${name}`, name, priceCents, quantity, ...extra });
const cart = (...lines) => JSON.stringify(lines);

// REAL LIFE: Amina has a dress at one shop and shoes at another; both must show, each with its own total.
test('every shop basket on the phone is found, with its own total', () => {
  const store = fakeStore({
    [`${CART_PREFIX}zawadi-fashions`]: cart(line('Dress', 250000, 2)),
    [`${CART_PREFIX}mama-njeri-shoes`]: cart(line('Sandals', 60000, 1)),
  });
  const baskets = listBaskets(store);
  assert.equal(baskets.length, 2);
  const zawadi = baskets.find((b) => b.slug === 'zawadi-fashions');
  assert.equal(zawadi.count, 2);
  assert.equal(zawadi.totalCents, 500000);
});

// REAL LIFE: after paying, a shop's basket is emptied; it must not keep showing in the bag.
test('empty baskets are not listed', () => {
  assert.equal(listBaskets(fakeStore({ [`${CART_PREFIX}old-shop`]: '[]' })).length, 0);
});

// REAL LIFE: one corrupted basket must not hide the shopper's good baskets.
test('a broken basket is skipped and the others still show', () => {
  const store = fakeStore({
    [`${CART_PREFIX}bad`]: '{{not json',
    [`${CART_PREFIX}good`]: cart(line('Bag', 100000, 1)),
  });
  assert.deepEqual(listBaskets(store).map((b) => b.slug), ['good']);
});

// REAL LIFE: the phone also holds the customer's name, the shop notes and other sites' keys; none are baskets.
test('other keys in the storage are ignored', () => {
  const store = fakeStore({ 'rahisisha-customer': '{"name":"A"}', 'theme': 'dark', [`${META_PREFIX}x`]: '{"name":"X"}' });
  assert.equal(listBaskets(store).length, 0);
});

// REAL LIFE: the basket card says "Zawadi Fashions", the name the shop page saved.
test('the saved shop name is used', () => {
  const store = fakeStore({ [`${CART_PREFIX}zawadi`]: cart(line('Dress', 1000, 1)), [`${META_PREFIX}zawadi`]: JSON.stringify({ name: 'Zawadi Fashions' }) });
  assert.equal(listBaskets(store)[0].shopName, 'Zawadi Fashions');
});

// REAL LIFE: a shop that was never opened after this update still gets a readable name, not a code.
test('without a saved name the address word is made readable', () => {
  assert.equal(readableShopName('mama-njeri-shoes'), 'Mama Njeri Shoes');
  assert.equal(readableShopName(''), 'Shop');
  const store = fakeStore({ [`${CART_PREFIX}mama-njeri`]: cart(line('Shoes', 1000, 1)), [`${META_PREFIX}mama-njeri`]: '{{bad' });
  assert.equal(listBaskets(store)[0].shopName, 'Mama Njeri');
});

// REAL LIFE: the cards must not jump around between visits.
test('baskets are sorted by shop name', () => {
  const store = fakeStore({
    [`${CART_PREFIX}zebra`]: cart(line('A', 1, 1)),
    [`${CART_PREFIX}apple`]: cart(line('B', 1, 1)),
  });
  assert.deepEqual(listBaskets(store).map((b) => b.slug), ['apple', 'zebra']);
});

// REAL LIFE: a broken or hostile storage must not make a giant page.
test('at most 20 shops are listed', () => {
  const data = {};
  for (let i = 0; i < 30; i += 1) data[`${CART_PREFIX}shop-${String(i).padStart(2, '0')}`] = cart(line('X', 100, 1));
  assert.equal(listBaskets(fakeStore(data)).length, MAX_BASKETS);
  assert.equal(listBaskets(null).length, 0);
});

// REAL LIFE: the header number is items (not shops), and the page heading says shops, items and money.
test('the sums count shops, items and money', () => {
  const sums = summarizeBaskets([{ count: 2, totalCents: 500000 }, { count: 1, totalCents: 60000 }]);
  assert.deepEqual(sums, { shops: 2, count: 3, totalCents: 560000 });
  assert.deepEqual(summarizeBaskets(), { shops: 0, count: 0, totalCents: 0 });
});

// REAL LIFE: the shop page saves its name once, and a blocked or empty name does nothing.
test('saving a shop name writes a short note and ignores empty names', () => {
  const store = fakeStore();
  saveShopName(store, 'zawadi', '  Zawadi Fashions  ');
  assert.deepEqual(JSON.parse(store.dump()[`${META_PREFIX}zawadi`]), { name: 'Zawadi Fashions' });
  saveShopName(store, 'x', '   ');
  saveShopName(null, 'y', 'Y');
  assert.equal(Object.keys(store.dump()).length, 1);
});

// REAL LIFE: if cart.js ever renames its storage key, the bag would silently show 0 for everyone. This saves a basket with the
// real saveCart and finds it with listBaskets, and checks that saving and clearing tell this tab (the bag updates at once).
test('a basket saved by saveCart is found by listBaskets, and saving or clearing sends the change signal', () => {
  const store = fakeStore();
  const signals = [];
  globalThis.window = { localStorage: store, dispatchEvent: (e) => { signals.push(e.type); return true; } };
  try {
    saveCart('zawadi', [line('Dress', 250000, 2)]);
    assert.deepEqual(listBaskets(store).map((b) => [b.slug, b.count]), [['zawadi', 2]]);
    clearCart('zawadi');
    assert.equal(listBaskets(store).length, 0);
    assert.deepEqual(signals, [BASKETS_CHANGED_EVENT, BASKETS_CHANGED_EVENT]);
  } finally {
    delete globalThis.window;
  }
});

// REAL LIFE: parseCart is the one clean-up rule for every basket: broken text gives nothing, odd lines are dropped, big quantities are capped.
test('parseCart cleans saved baskets', () => {
  assert.deepEqual(parseCart(null), []);
  assert.deepEqual(parseCart('{{'), []);
  assert.deepEqual(parseCart(cart({ productId: 5, quantity: 1 }, line('Ok', 1000, 99))).map((l) => [l.name, l.quantity]), [['Ok', 50]]);
});
