// FILE: apps/web/src/lib/orderFilters.js
// RELATED FILES:
// - apps/web/docs/src/lib/orderFilters.md : the guide for this file
// - apps/web/tests/orderFilters.test.mjs : tests for every rule
// - apps/web/src/lib/orderSteps.js : isAwaitingDelivery / isDelivered decide the delivery filters
// - apps/web/src/lib/orderProgress.js : groupOrderRows draws the All view; rows come from applyAnswers
// - apps/web/src/components/market/OrdersFilterBar.js : draws the chips from FILTERS and filterCounts
// - apps/web/src/components/market/MyOrdersView.js : applies filterRows to the rows
//
// =============================================================================
// WHY THIS FILE EXISTS
// =============================================================================
// The shopper's orders page has filter buttons: All, Payment pending, Details needed, Awaiting delivery, Delivered.
// This file is the one place that says which order belongs under which button and how many each button holds.
//
// WHY IMPORTANT
// =============================================================================
// The buttons are the shopper's to-do list. "Details needed" tells them what to do next; a wrong rule hides an order they must act on.
//
// DANGER
// =============================================================================
// - A paid order that needs delivery details must show under "Details needed" until the details are saved.
// - A delivered order must never show under "Awaiting delivery".
//
// WHAT IT SOLVES
// =============================================================================
// Real life: Wanjiru has 9 orders. She taps "Details needed (1)" and sees the one order she forgot to give a place for.
//
// SYSTEM DESIGN
// =============================================================================
// Architecture: functional core (pure lib). Layer: lib.
// Flow: rows (useMyOrders + useOrderProgress) -> [orderFilters.js] -> MyOrdersView / OrdersFilterBar.
// In: rows and a filter key. Out: rows or counts. Never fetches, stores or draws. Unknown filter key behaves as All.
// Scaling: a few dozen rows per phone, plain loops.
//
// SYSTEM DESIGN PRINCIPLE
// =============================================================================
// Single source of truth (one FILTERS list), DRY (counts and filtering share one test per filter), functional core.
//
// RULES
// =============================================================================
// - all: every row.
// - pending: payments waiting or failed (the shopper must act or wait).
// - need: paid, delivery details not yet saved, and not delivered.
// - await: paid and not yet delivered (paid, packed or sent).
// - done: paid and delivered.
//
// DECISIONS
// =============================================================================
// Filters can overlap (a paid order without details is in "Details needed" and "Awaiting delivery") because each button answers a different question.
//
// WHERE USED: MyOrdersView.js, OrdersFilterBar.js.
//
// TRADEOFFS
// =============================================================================
// + Simple, obvious counts. - Overlap means counts do not add up to All (by design).
//
// HOW TO USE
// =============================================================================
//   filterRows(rows, 'need');           // the orders still missing details
//   filterCounts(rows);                  // { all: 5, pending: 1, need: 1, await: 3, done: 1 }
//
// REUSE IN FUTURE PROJECTS
// =============================================================================
// 1. Salon app: All / Unpaid / Needs time / Upcoming / Done.
// 2. School fee tracker: All / Unpaid / Part paid / Paid.
// Checklist: copy file + test, rename keys and rules, keep the counts function.
//
// WHEN SOMETHING GOES WRONG
// =============================================================================
// - Symptom: an order is missing from every button except All. Cause: row.state not one of waiting/failed/paid. Fix: check buildOrderRows.
// - Symptom: delivered order under Awaiting. Cause: orderStatus not refreshed (shop unreachable). Expected until the next refresh.
//
// EXPLAINED PIECE BY PIECE (simple words)
// - FILTERS: the buttons, in order, each with its test.
// - filterRows: keep the rows that pass one button's test.
// - filterCounts: the number on each button.

import { isAwaitingDelivery, isDelivered } from './orderSteps.js';

// paid(row): a paid row's delivery status, defaulting to the stored "paid".
// Example: row without orderStatus -> 'paid'.
function statusOf(row) {
  return row && typeof row.orderStatus === 'string' ? row.orderStatus : 'paid';
}

// FILTERS: key, button words, and the test that decides membership.
export const FILTERS = [
  { key: 'all', label: 'All', test: () => true },
  { key: 'pending', label: 'Payment pending', test: (r) => r.state === 'waiting' || r.state === 'failed' },
  { key: 'need', label: 'Details needed', test: (r) => r.state === 'paid' && r.needsDelivery === true && !isDelivered(statusOf(r)) },
  { key: 'await', label: 'Awaiting delivery', test: (r) => r.state === 'paid' && isAwaitingDelivery(statusOf(r)) },
  { key: 'done', label: 'Delivered', test: (r) => r.state === 'paid' && isDelivered(statusOf(r)) },
];

// filterRows(rows, key) -> the rows under that button. Unknown key means All. Bad input gives [].
export function filterRows(rows, key) {
  if (!Array.isArray(rows)) return [];
  const f = FILTERS.find((x) => x.key === key) || FILTERS[0];
  return rows.filter((r) => r && f.test(r));
}

// filterCounts(rows) -> { all, pending, need, await, done }: the number on each button.
export function filterCounts(rows) {
  const out = {};
  for (const f of FILTERS) out[f.key] = filterRows(rows, f.key).length;
  return out;
}
