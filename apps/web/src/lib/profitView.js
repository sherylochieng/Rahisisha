// =============================================================================
// FILE: apps/web/src/lib/profitView.js   (Week 31 Day 1, Batch C3: profit and best earners, web part)
// =============================================================================
//
// RELATED FILES
//   - apps/web/docs/src/lib/profitView.md ................................ this file's guide
//   - apps/web/tests/profitView.test.mjs ................................. the tests of every rule below
//   - apps/web/src/components/owner/BestEarners.js ....................... the card that draws what this file decides
//   - apps/web/src/app/(authed)/dashboard/page.js ........................ the Overview: fetches with profitPath(), passes the answer on
//   - apps/web/src/lib/salesView.js ...................................... kes (money words) and bestSellerHref (where a row links)
//   - apps/api/src/services/profit.service.js ............................ makes the answer: profitCents, marginPercent, topEarners, missingCost
//   - apps/api/src/controllers/profit.controller.js ...................... GET /v1/sales/profit and its checks
//
// WHY THIS FILE EXISTS
//   The API sends numbers (cents, percents, lists). The card needs words and decisions: which of four situations is this
//   shop in, what does each row say, and is the orange "some products have no cost" note needed. Those decisions live here,
//   as pure functions, so the card stays a thin shell and every rule can be tested without a browser.
//
// WHY IMPORTANT
//   The owner decides what to restock from this card. A "KES 0 profit at 0%" shown for a shop that simply has no costs yet
//   would be a lie; showing a loss as a plain positive number would be worse.
//
// DANGER
//   - The profit is private. This file must only be used on owner pages, never on a page buyers see.
//   - A null margin means "nothing to say yet". Never turn it into 0%.
//   - If the API answer is missing or broken the card must degrade quietly (state "unavailable"), never crash the Overview.
//
// WHAT IT SOLVES (real life)
//   Amina opens Overview on the 7th: "Profit KES 42,300, margin 38%, 1. Floral dress KES 14,400 (40%) ..." and an orange
//   note "5 products sold this month have no cost yet, so some sales are left out. Add costs".
//
// SYSTEM DESIGN
//   Layer: lib (pure functions, no React, no network).
//   Flow: Owner phone -> dashboard/page.js -> serverGet(profitPath()) -> API GET /v1/sales/profit -> [profitView.profitCardView]
//         -> BestEarners.js draws it.
//   In: the API's data object (or null). Out: { state, profitText, marginText, rows[], note, message }.
//   Must never: fetch, read the DOM, or guess a number the API did not send.
//   1 shop vs 10,000 shops: stateless and tiny. Depends on it: BestEarners.js and the Overview page.
//
// SYSTEM DESIGN PRINCIPLE
//   Functional core, imperative shell. Single source of truth (the request address lives only in profitPath).
//   Graceful degradation (a failed card never takes the Overview down). DRY (kes and bestSellerHref are reused).
//
// RULES
//   1. The card always asks for this month and five products (PROFIT_PERIOD, PROFIT_LIMIT).
//   2. Four states: unavailable (no answer), empty (no sales yet), needsCost (sales but no costs), ready.
//   3. A loss shows as "-KES 600" (a minus in front), never as a plain positive number.
//   4. A null margin shows as "-" (a dash), never "0%".
//   5. The orange note shows whenever any sold product has units with no cost, with the right singular or plural words.
//
// WHY IT IS USED   BestEarners.js calls profitCardView once per render; the Overview page calls profitPath once.
//
// PRACTICAL EXAMPLE
//   profitCardView({ profitCents: 4230000, marginPercent: 38, topEarners: [{ name: 'Floral dress', sold: 16, profitCents: 1440000,
//     marginPercent: 40 }], missingCost: { products: 5, units: 12 } })
//   -> { state: 'ready', profitText: 'KES 42,300', marginText: '38%', rows: [{ name: 'Floral dress', profitText: 'KES 14,400', ... }],
//        note: { text: '5 products sold this month have no cost yet, so some sales are left out.', linkText: 'Add costs', href: '/products' } }
//
// DECISIONS
//   - The unavailable state exists because the Overview should still open if the profit request fails (for example while a new
//     API version is still deploying). Rejected: letting the error page appear because one small card failed.
//   - Rows link to the Products list searched by name, the same as Best sellers (bestSellerHref), so owners learn one habit.
//   - The note links to the Products list, where a cost is typed under the price when you edit a product.
//
// WHERE USED   see RELATED FILES.
//
// TRADEOFFS
//   Gain: one place for the words and rules. Cost: the card is fixed to "this month"; the Sales page table (next batch)
//   will let owners pick the period. Change when owners want a period switch on the Overview too.
//
// HOW TO USE
//   import { profitPath, profitCardView } from '../lib/profitView';
//   const profit = await serverGet(profitPath()).catch(() => null);   // in a server page
//   const view = profitCardView(profit);                              // in the card
//
// REUSE IN FUTURE PROJECTS
//   1. Salon booking app: "Top services by profit" card. Copy this file, rename topEarners to topServices, keep the four states.
//   2. Farm produce marketplace: "Top crops by profit". Same file; change the empty-state sentences.
//   Specific to Rahisisha: KES words, the /products link, "this month". General: four states, loss and null-margin rules, graceful failure.
//   Copy checklist: profitView.js, salesView.js (kes), the card component, profitView.test.mjs.
//
// WHEN SOMETHING GOES WRONG
//   - The card says "Profit is not available right now": the API request failed (the API may still be deploying, or you are signed out).
//   - "-" instead of a margin: no sold product has a cost yet. Add costs in Products and make a sale.
//   - A row shows a minus: that product sells below its cost. Check its price and cost.
//   - The card never shows: the Overview page is not rendering BestEarners; see bestEarnersLayout.test.mjs.
//
// EXPLAINED PIECE BY PIECE
//   PROFIT_PERIOD / PROFIT_LIMIT = WHAT THE CARD ASKS FOR (this month, five products).
//   profitPath       = THE ADDRESS: the one place the request address is written.
//   signedKes        = THE RECEIPT WORDS: KES 600, or -KES 600 for a loss.
//   percentText      = THE MARGIN WORDS: 40%, or a dash when there is nothing to say.
//   profitCardView   = THE DECIDER: which of the four situations, and every sentence the card shows.
// =============================================================================

import { kes, bestSellerHref } from './salesView.js';

// What the Overview card asks the API for: this month, the best five.
export const PROFIT_PERIOD = 'month';
export const PROFIT_LIMIT = 5;

// profitPath(): the request address, relative to the API root (serverGet adds the API address in front).
// Real life: '/sales/profit?period=month&limit=5'.
export function profitPath() {
  return `/sales/profit?period=${PROFIT_PERIOD}&limit=${PROFIT_LIMIT}`;
}

// signedKes(cents): money words for a profit, with a minus in front for a loss.
// Example: signedKes(60000) 'KES 600', signedKes(-60000) '-KES 600', signedKes(0) 'KES 0'.
export function signedKes(cents) {
  const n = Number.isFinite(cents) ? cents : 0;
  return (n < 0 ? '-' : '') + kes(Math.abs(n));
}

// percentText(percent): '40%', or '-' when the API had nothing to say (null).
// Example: percentText(40) '40%', percentText(null) '-', percentText(-20) '-20%'.
export function percentText(percent) {
  return Number.isFinite(percent) ? `${percent}%` : '-';
}

// profitCardView(profit): everything the card needs, decided in one place.
//   profit: the API's data object, or null/undefined when the request failed.
//   Returns { state, profitText, marginText, rows, note, message }.
export function profitCardView(profit) {
  // State 1: no usable answer (the request failed or the shape is wrong). The card says so quietly.
  if (!profit || typeof profit !== 'object' || !Array.isArray(profit.topEarners)) {
    return {
      state: 'unavailable', profitText: '', marginText: '', rows: [], note: null,
      message: 'Profit is not available right now. Try again in a moment.',
    };
  }

  // Each row: rank is the position, the link goes to the Products list searched for the name (same as Best sellers).
  const rows = profit.topEarners.map((p, index) => ({
    rank: index + 1,
    name: p.name,
    profitText: signedKes(p.profitCents),
    marginText: percentText(p.marginPercent),
    isLoss: p.profitCents < 0,
    href: bestSellerHref(p.name),
  }));

  // The orange note: only when some sold product has units with no cost.
  const missing = profit.missingCost?.products ?? 0;
  const note = missing > 0
    ? {
        text: `${missing} ${missing === 1 ? 'product' : 'products'} sold this month ${missing === 1 ? 'has' : 'have'} no cost yet, so some sales are left out.`,
        linkText: 'Add costs',
        href: '/products',
      }
    : null;

  const base = {
    profitText: signedKes(profit.profitCents),
    marginText: percentText(profit.marginPercent),
    rows, note, message: '',
  };

  // State 2: nothing costed and nothing missing = no sales this month yet.
  if (rows.length === 0 && missing === 0) {
    return { ...base, state: 'empty', message: 'Your best earners appear here after your first paid order.' };
  }

  // State 3: sales exist but none has a cost yet.
  if (rows.length === 0) {
    return { ...base, state: 'needsCost', message: 'Add your cost prices to see which products earn you the most.' };
  }

  // State 4: normal.
  return { ...base, state: 'ready' };
}
