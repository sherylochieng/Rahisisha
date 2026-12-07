/**
 * FILE: apps/web/src/lib/costsView.js   (Week 31 Day 2, "Add costs" quick list: the plain rules)
 *
 * RELATED FILES:
 *  - apps/web/docs/src/lib/costsView.md : the guide for this file.
 *  - apps/web/src/hooks/useAddCosts.js : the hook that holds what you type and calls these rules.
 *  - apps/web/src/components/owner/AddCostsForm.js : the form that shows the words made here.
 *  - apps/web/src/app/(authed)/costs/page.js : the server page (address words, API path, rows, page numbers).
 *  - apps/web/src/lib/costPrice.js : costTextToCents (blank = null, never 0), MAX_COST_CENTS.
 *  - apps/web/src/lib/salesView.js : kes (money words) and bestSellerHref (open Products searched by name).
 *  - apps/api/src/services/costsParams.js : the API twin of the limits (50 products per save, page size 20).
 *  - apps/web/tests/costsView.test.mjs : the checks.
 *
 * WHY THIS FILE EXISTS: every sentence and decision of the Add costs page lives here as plain functions, so the page, the hook and the
 *      form stay thin and every rule can be tested without a browser.
 * WHY IMPORTANT: this page writes money data. The rule "a blank box saves nothing" and "a bad number is never sent" must be provably true.
 * DANGER: if costTextToCents is replaced by Number(), a blank box becomes 0 and every profit looks like 100%. If draftsToItems sends a blank
 *      row, the API would store a cost of nothing. If the page size here drifts from the API (20), the page numbers would lie.
 * WHAT IT SOLVES: "Floral dress: 24 past sales will get a cost" and "Type a number like 900" come from here.
 *
 * SYSTEM DESIGN: layer = lib (pure functional core). Flow: costs page -> costsApiPath -> API -> costRows -> AddCostsForm -> useAddCosts ->
 *      draftsToItems -> api.saveCosts. In: API answers and what you typed. Out: plain objects and sentences. Never: React, fetch, clock.
 *      One shop or 10,000: a loop over at most 20 rows. Two taps at once: the hook blocks the second; these functions hold no state.
 * SYSTEM DESIGN PRINCIPLE: functional core / imperative shell, single source of truth for words, DRY (reuses kes, costTextToCents),
 *      validate at the edge (the page checks before the API does).
 * RULES: 1) blank = skipped, never 0. 2) a typed value must pass costTextToCents or the row is marked "Type a number like 900".
 *      3) the past-sales sentence uses the units sold (24 sold = "24 past sales"). 4) with the switch OFF the sentence says past sales stay as
 *      they are. 5) a product with no sizes is told to open the product after saving. 6) page words are whole numbers 1 to 1000, else 1.
 * DECISIONS: the sentence counts units, matching the list ("24 sold"), not order lines, so the numbers on the page agree.
 *      Each page saves its own rows (the API takes up to 50, a page shows 20).
 * WHERE USED: costs page, useAddCosts, AddCostsForm, salesProductsView (link), todayView (link). TRADEOFFS: strings here are English only.
 *
 * HOW TO USE (worked example):
 *   const rows = costRows([{ name: 'Floral dress', units: 24, priceCents: 260000, futureReady: true }]);
 *   const { items, errors } = draftsToItems(rows, { 'Floral dress': '1200' });   // items: [{ name, costCents: 120000 }]
 *   fillLines(rows, { 'Floral dress': '1200' }, true);   // ['Floral dress: 24 past sales will get a cost']
 * REUSE IN FUTURE PROJECTS: 1) Salon app "Add supply costs": rename units to bookings. 2) School fee tracker "Add fees": same draft-to-items
 *      rule. Checklist: copy this file and its test; change the nouns and the money formatter. Rahisisha-specific: KES, product names.
 * WHEN SOMETHING GOES WRONG: a box typed correctly is not sent -> costTextToCents returned null (more than 2 decimals or a letter).
 *      A product never leaves the list after saving -> its name on the orders differs from the product name (spelling).
 *
 * EXPLAINED PIECE BY PIECE: parseCostsPageParams, costsHref, costsApiPath (the address), costRows (list words), draftsToItems (what to send),
 *      fillLines (the "will get a cost" sentences), saveSummary (the green box after saving).
 */

import { costTextToCents } from './costPrice.js';
import { kes, bestSellerHref } from './salesView.js';

// The rows on one page; must equal COSTS_PAGE_SIZE in apps/api/src/services/costsParams.js (a test proves it).
export const COSTS_PAGE_SIZE = 20;

// The one place the page lives.
export const COSTS_PATH = '/costs';

// The two sentences that explain the switch (shown under it). Real life: Mama Amina reads them before she taps Save.
export const BACKFILL_LABEL = 'Also fill in my past sales';
export const BACKFILL_EXPLAIN =
  'Sales profit shows straight away. Past sales use this cost, so profit is an estimate if your cost has changed. Sales that already have a cost are never touched.';

// parseCostsPageParams(raw): the address words -> safe values. A bad page becomes 1. Never throws.
// Real life: /costs?page=abc shows page 1.
export function parseCostsPageParams(raw = {}) {
  const value = Array.isArray(raw?.page) ? raw.page[0] : raw?.page;
  const n = Number(typeof value === 'string' ? value.trim() : '');
  return { page: Number.isInteger(n) && n >= 1 && n <= 1000 ? n : 1 };
}

// costsHref({ page }): the address of a page of the list. Page 1 has no ?page (the default is left out).
export function costsHref({ page = 1 } = {}) {
  return page > 1 ? `${COSTS_PATH}?page=${page}` : COSTS_PATH;
}

// costsApiPath({ page }): the API address the server page asks. Real life: serverGet(costsApiPath({ page: 2 })).
export function costsApiPath({ page = 1 } = {}) {
  return page > 1 ? `/costs?page=${page}` : '/costs';
}

// costRows(items): the API list -> what each row shows. Unknown or missing items give an empty list, never a crash.
// Real life: { name:'Floral dress', units:24, priceCents:260000 } -> detail "24 sold · last price KES 2,600".
export function costRows(items = []) {
  return (Array.isArray(items) ? items : []).map((i) => {
    const units = Number(i?.units) || 0;
    return {
      name: String(i?.name ?? ''),
      units,
      detail: `${units} sold · last price ${kes(Number(i?.priceCents) || 0)}`,
      futureReady: i?.futureReady === true,
    };
  });
}

// draftsToItems(rows, drafts): what you typed -> { items to send, errors by name }.
// Blank boxes are skipped (never 0). A box that is not a real amount is an error and nothing is sent for it.
// Real life: { 'Floral dress': '1200', 'Gamma bag': '' } -> items [{ name:'Floral dress', costCents:120000 }], errors {}.
export function draftsToItems(rows = [], drafts = {}) {
  const items = [];
  const errors = {};
  for (const row of rows) {
    const text = String(drafts?.[row.name] ?? '').trim();
    if (text === '') continue;
    const cents = costTextToCents(text);
    if (cents === null) errors[row.name] = 'Type a number like 900';
    else items.push({ name: row.name, costCents: cents });
  }
  return { items, errors };
}

// fillLines(rows, drafts, backfill): one sentence per product you have typed a good cost for.
// Real life: "Floral dress: 24 past sales will get a cost" (switch on) or "... past sales stay as they are" (switch off).
export function fillLines(rows = [], drafts = {}, backfill = true) {
  const { items } = draftsToItems(rows, drafts);
  const typed = new Set(items.map((i) => i.name));
  return rows
    .filter((r) => typed.has(r.name))
    .map((r) => {
      if (!backfill) return `${r.name}: past sales stay as they are`;
      return `${r.name}: ${r.units} past ${r.units === 1 ? 'sale' : 'sales'} will get a cost`;
    });
}

// saveSummary(results): the API answer after a save -> { headline, notes }. Notes tell you about products with no sizes.
// Real life: "Saved 2 products. 26 past sales now have a cost." plus "Gamma bag has no sizes yet..." with a link to open it.
export function saveSummary(results = []) {
  const list = Array.isArray(results) ? results : [];
  const products = list.length;
  const lines = list.reduce((sum, r) => sum + (Number(r?.linesFilled) || 0), 0);
  const headline =
    `Saved ${products} ${products === 1 ? 'product' : 'products'}.` +
    (lines > 0 ? ` ${lines} past ${lines === 1 ? 'sale now has' : 'sales now have'} a cost.` : '');
  const notes = list
    .filter((r) => r?.futureReady === false)
    .map((r) => ({
      text: `${r.name} has no sizes yet, so its cost cannot apply to new sales. Open the product and add its cost there.`,
      href: bestSellerHref(r.name),
      linkText: 'Open product',
    }));
  return { headline, notes };
}
