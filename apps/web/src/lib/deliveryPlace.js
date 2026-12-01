// FILE: apps/web/src/lib/deliveryPlace.js
// RELATED FILES:
// - apps/web/docs/src/lib/deliveryPlace.md : the guide for this file
// - apps/web/tests/deliveryPlace.test.mjs : tests for every rule
// - apps/web/src/components/market/DeliverySheet.js : offers "Use my last place" and remembers the place after saving
// - apps/web/src/components/shop/PaymentStatus.js : remembers the place when it is saved from the receipt
// - apps/web/src/lib/paidOrders.js : the other notebook on the phone (the paid ledger); this one is separate
// - apps/web/src/lib/checkoutApi.js : saveDeliveryNote, where the place finally goes
//
// =============================================================================
// WHY THIS FILE EXISTS
// =============================================================================
// A shopper who has had something delivered before should not retype the same place. This file remembers the LAST delivery place
// on this phone and says whether to offer it as a shortcut.
//
// WHY IMPORTANT
// =============================================================================
// It removes typing on repeat orders, which is when people give up. A first-time shopper simply never sees the shortcut.
//
// DANGER
// =============================================================================
// - Stays on the phone only (localStorage). No server copy, so no one else can read it.
// - Never trust stored text: it is cleaned and cut to 300 letters (the API limit) every time it is read or written.
// - Storage can be blocked (private mode). Every call must fail soft, never throw.
//
// WHAT IT SOLVES
// =============================================================================
// Real life: Wanjiru gave "Umoja, near the market, blue gate" last month. Her next order offers "Use my last place: Umoja".
//
// SYSTEM DESIGN
// =============================================================================
// Architecture: functional core with the storage passed in. Layer: lib.
// Flow: DeliverySheet -> [deliveryPlace.js] -> localStorage key rahisisha-last-delivery-place.
// In: a store (localStorage-like) and text. Out: cleaned text or an offer. Never touches the network.
// Scaling: one small string per phone.
//
// SYSTEM DESIGN PRINCIPLE
// =============================================================================
// Least data (one string), fail soft, dependency passing (store is an argument, so tests use a fake).
//
// RULES
// =============================================================================
// - Place text: spaces tidied, cut at 300 letters; empty is not saved.
// - The short name is the text before the first comma or new line, at most 30 letters.
// - The offer exists only when a place was saved before.
//
// DECISIONS
// =============================================================================
// Remember only the last place, not a list: simple, and the shopper can edit the text anyway.
//
// WHERE USED: DeliverySheet.js, PaymentStatus.js.
//
// TRADEOFFS
// =============================================================================
// + No server change. - Not shared between a shopper's phone and laptop.
//
// HOW TO USE
// =============================================================================
//   saveLastPlace(window.localStorage, 'Umoja, near the market');
//   lastPlaceOffer(window.localStorage);   // { place: 'Umoja, near the market', short: 'Umoja' } or null
//
// REUSE IN FUTURE PROJECTS
// =============================================================================
// 1. Salon app: remember the last stylist or branch.
// 2. Farm marketplace: remember the last pickup point.
// Checklist: copy file + test, change the key name, keep the fail-soft wrapping.
//
// WHEN SOMETHING GOES WRONG
// =============================================================================
// - Symptom: shortcut never appears. Cause: storage blocked or nothing saved yet. Expected on a first order.
// - Symptom: shortcut shows an old place. Cause: the newest place was not saved. Fix: check saveLastPlace is called after a successful save.
//
// EXPLAINED PIECE BY PIECE (simple words)
// - cleanPlace: tidy the text.
// - shortPlace: the word shown on the button.
// - saveLastPlace / loadLastPlace: write and read the notebook.
// - lastPlaceOffer: the shortcut, or nothing.

// The notebook page name on the phone.
export const LAST_PLACE_KEY = 'rahisisha-last-delivery-place';

// The API's limit for a delivery note.
export const PLACE_MAX = 300;

// cleanPlace(text) -> tidy text of at most 300 letters, or ''.
// Example: '  Umoja,   gate 3 ' -> 'Umoja, gate 3'.
export function cleanPlace(text) {
  if (typeof text !== 'string') return '';
  return text.replace(/\s+/g, ' ').trim().slice(0, PLACE_MAX);
}

// shortPlace(place) -> the first part before a comma, at most 30 letters.
// Example: 'Umoja, near the market' -> 'Umoja'.
export function shortPlace(place) {
  const first = cleanPlace(place).split(',')[0].trim();
  return first.length > 30 ? `${first.slice(0, 29).trim()}…` : first;
}

// saveLastPlace(store, text) -> true when saved. Empty text or a broken store saves nothing.
export function saveLastPlace(store, text) {
  const place = cleanPlace(text);
  if (!store || !place) return false;
  try {
    store.setItem(LAST_PLACE_KEY, place);
    return true;
  } catch {
    return false;
  }
}

// loadLastPlace(store) -> the remembered place, cleaned, or ''.
export function loadLastPlace(store) {
  if (!store) return '';
  try {
    return cleanPlace(store.getItem(LAST_PLACE_KEY) || '');
  } catch {
    return '';
  }
}

// lastPlaceOffer(store) -> { place, short } when there is a place to offer, else null.
export function lastPlaceOffer(store) {
  const place = loadLastPlace(store);
  return place ? { place, short: shortPlace(place) } : null;
}
