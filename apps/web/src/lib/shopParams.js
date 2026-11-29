// ═══════════════════════════════════════════════════════════
// FILE: apps/web/src/lib/shopParams.js
// ═══════════════════════════════════════════════════════════
//
// WHY THIS FILE EXISTS
//   The vocabulary of a public shop address: which aisle (category) and where
//   in the list (cursor). It holds the two rules about it: how to READ an aisle
//   word safely, and how to WRITE the "?category=...&cursor=..." tail.
//
// WHY IMPORTANT
//   The page that reads the address, the link builder and the API call all
//   need the same rules. Before this file, the tail was built in two places.
//
// DANGER (what breaks without it)
//   One place accepts an aisle word the other would reject, or the tail is
//   written differently in a link than in the API call.
//
// WHAT IT SOLVES
//   parseCategory('shoes')        -> 'shoes'
//   parseCategory('Bad Word')     -> null  (shown as All)
//   shopQuery({ category: 'shoes', cursor: 'abc' }) -> '?category=shoes&cursor=abc'
//   shopQuery({})                 -> ''
//
// SYSTEM DESIGN PRINCIPLE
//   DRY and separation of concerns: pure functions, no React, no network.
//   Same slug rule as the API (lowercase words joined by dashes, up to 60).
//
// RULES
//   1. Never trust an aisle word from the address: always parseCategory it.
//   2. Never build "?category=" text by hand: use shopQuery.
//
// WHERE USED
//   lib/shopHref.js, lib/publicApi.js, app/shop/[slug]/page.js
//
// TRADEOFFS
//   + One place to change. - The slug rule also exists in the API and the
//     database (a different program, so it cannot be shared directly).
//
// HOW TO USE
//   import { parseCategory, shopQuery } from '../lib/shopParams';
//
// ADDED (Week 30 Day 3, Products page, step 2a)
//   RELATED FILES (new): lib/productsView.js (reads the filter words, builds the Products
//     page addresses and the API query), lib/productsHref.js (passes them through),
//     tests/productsView.test.mjs (proves the addresses). Guide: docs/src/lib/productsView.md.
//   shopQuery now also writes four OPTIONAL parts for the owner's Products page:
//     show, marketplace, stock, q  (written after limit, category and cursor).
//   Nothing removed: callers that do not pass them get exactly the same text as before.
//
// ═══════════════════════════════════════════════════════════
// EXPLAINED PIECE BY PIECE
// ═══════════════════════════════════════════════════════════
// CATEGORY_PATTERN = THE SHAPE OF AN AISLE CODE ON THE SIGN.
// parseCategory    = THE DOORKEEPER: only well-shaped words get in, others
//                    become null and the shopper simply sees All.
// shopQuery        = THE ENVELOPE WRITER: ? and & in the right places,
//                    special characters made safe, empty parts left out.
// ═══════════════════════════════════════════════════════════

// (Batch 4a-3) The reserved word the owner's Products page uses for "products with
// no category yet". It is also slug-shaped, so parseCategory lets it through.
export const NO_CATEGORY = 'none';

const CATEGORY_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;

// Read an aisle word from the address. Returns the word, or null if unusable.
export function parseCategory(raw) {
  return typeof raw === 'string' && raw.length <= 60 && CATEGORY_PATTERN.test(raw)
    ? raw
    : null;
}

// Write the tail of a shop address (or of the storefront API call).
// limit (Batch 4a-3) is how many rows the OWNER's Products page asks for per page.
export function shopQuery({
  category = null, cursor = null, limit = null,
  // (Products page, step 2a) the owner's filters; all optional, written only when given
  show = null, marketplace = null, stock = null, q = null,
} = {}) {
  const parts = new URLSearchParams();
  if (limit) parts.set('limit', String(limit));  // how many per page
  if (category) parts.set('category', category); // which aisle
  if (cursor) parts.set('cursor', cursor);       // where in the aisle
  if (show) parts.set('show', show);                 // visible or hidden (owner's list)
  if (marketplace) parts.set('marketplace', marketplace); // yes or no
  if (stock) parts.set('stock', stock);              // low, out or none
  if (q) parts.set('q', q);                          // the search words
  const text = parts.toString();
  return text ? `?${text}` : '';
}
