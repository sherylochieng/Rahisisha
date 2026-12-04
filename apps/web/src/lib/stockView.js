/**
 * FILE: apps/web/src/lib/stockView.js   (Week 30 Day 5, Batch C1: the Stock page)
 *
 * RELATED FILES
 *   - apps/web/docs/src/lib/stockView.md                             (this file's guide)
 *   - apps/web/tests/stockView.test.mjs                               (tests of every rule here)
 *   - apps/web/src/app/(authed)/stock/page.js                         (the page: pills, search, list)
 *   - apps/web/src/components/owner/StockRow.js                       (one product row; uses stockWords, sizesSummary)
 *   - apps/web/src/components/owner/AddStockPanel.js                  (the Add stock form; uses checkAddQuantity, afterAddText)
 *   - apps/web/src/components/owner/StockHistory.js                   (the history list; uses historyView)
 *   - apps/web/src/hooks/useAddStock.js and useStockHistory.js        (the hooks that call the API with these rules)
 *   - apps/web/src/lib/quickStock.js                                  (cleanTyped: the shared "digits only" rule)
 *   - apps/web/src/lib/format.js                                      (formatNairobiTime: the shared date words)
 *   - API: apps/api/src/controllers/stock.controller.js, apps/api/src/services/stockList.service.js, stockMovements.service.js
 *
 * WHY THIS FILE EXISTS: the Stock page needs words and small decisions (which pill is lit, what "Running low" means in words,
 *   whether "10" is a good number to add, how a history line reads). They live here once, as plain functions with no React,
 *   so the page and the panels only draw.
 * WHY IMPORTANT / DANGER: Add stock changes real stock. checkAddQuantity is the first gate (the API checks again): a wrong
 *   rule here lets a typo like 100000000 reach the server or blocks a good number. Words must match the API's labels
 *   (in_stock, low, sold_out) or a card shows the wrong colour.
 * WHAT IT SOLVES: Amina types "1o" by mistake: the box keeps only digits. She types 0: "Enter 1 or more". She types 10 on a
 *   handbag with 2: "Stock goes from 2 to 12."
 * SYSTEM DESIGN: lib layer (functional core: no React, no network, no clock). Flow:
 *   API answer -> page.js / hooks -> stockView (words, checks) -> components draw. In: plain values. Out: plain values.
 *   Never: fetch, read the clock, or change state. Scale: runs on one shop's answer; no cost difference between 1 and 10,000 shops.
 * SYSTEM DESIGN PRINCIPLE: functional core / imperative shell, DRY (one place for the words and the 100,000 limit), single source
 *   of truth (MAX_STOCK comes from sizesTable.js, the same limit the product form uses).
 * RULES
 *   1. The pills are All, Running low, Sold out, in that order; "All" has the short address /stock.
 *   2. A quantity is a whole number from 1 to MAX_STOCK (100,000). Only digits are kept while typing.
 *   3. History lines say "+10" or "-1" (a plus or minus), never a bare number.
 *   4. A missing or odd value never prints NaN or undefined; it falls back to calm words.
 * HOW TO USE
 *   import { stockHref, pillText, stockWords, sizesSummary, checkAddQuantity, afterAddText, historyView } from '../../lib/stockView';
 *   checkAddQuantity('10');            // { ok: true, quantity: 10 }
 *   afterAddText(2, 10);               // 'Stock goes from 2 to 12.'
 *   stockHref({ filter: 'low' });      // '/stock?filter=low'
 * REUSE IN FUTURE PROJECTS: a pharmacy "receive a delivery" form (same checkAddQuantity, new limit) or a farm marketplace
 *   "harvest brought in" form. Change the words and MAX_STOCK; keep the shape.
 * WHEN SOMETHING GOES WRONG: a pill does nothing = stockHref and STOCK_PILLS disagree; "Enter 1 or more" for a good number =
 *   cleanTyped changed; a history line without a sign = historyView lost its prefix. Run: node --test tests/stockView.test.mjs
 */

import { cleanTyped } from './quickStock.js';
import { MAX_STOCK } from './sizesTable.js';
import { formatNairobiTime } from './format.js';

// STOCK_PILLS: the three tabs, in order. value goes in the address and to the API; label is what the owner reads.
// Real life: the three tabs on a stock book.
export const STOCK_PILLS = [
  { value: 'all', label: 'All' },
  { value: 'low', label: 'Running low' },
  { value: 'out', label: 'Sold out' },
];

// parseStockParams(raw): the address words (?filter=low&q=dress) -> a safe { filter, q }.
//   A filter that is not one of the three becomes 'all' (an odd address never gives an error page). q is trimmed and cut at 100.
// Real life: someone types ?filter=everything by hand and still sees the whole list.
export function parseStockParams(raw = {}) {
  const word = Array.isArray(raw.filter) ? raw.filter[0] : raw.filter;
  const filter = STOCK_PILLS.some((p) => p.value === word) ? word : 'all';
  const text = Array.isArray(raw.q) ? raw.q[0] : raw.q;
  const q = typeof text === 'string' ? text.trim().slice(0, 100) : '';
  return { filter, q };
}

// stockHref({ filter, q }): the address of a pill or a search. 'all' with no search is the short /stock.
// Real life: the Running low pill links to /stock?filter=low; searching "dress" inside it keeps both.
export function stockHref({ filter = 'all', q = '' } = {}) {
  const params = new URLSearchParams();
  if (filter && filter !== 'all') params.set('filter', filter);
  if (q) params.set('q', q);
  const text = params.toString();
  return text ? `/stock?${text}` : '/stock';
}

// pillText(pill, counts): "Running low 3". A missing number is 0, never NaN.
// Real life: the pill reads "Sold out 1".
export function pillText(pill, counts = {}) {
  const n = Number.isFinite(counts?.[pill.value]) ? counts[pill.value] : 0;
  return `${pill.label} ${n}`;
}

// stockWords(label): the API's stock label -> words and a tone the row can colour.
//   in_stock = green, low = amber, sold_out = red. An unknown label reads as "In stock" (calm), never blank.
// Real life: the tag on a shelf: "Running low".
export function stockWords(label) {
  if (label === 'sold_out') return { text: 'Sold out', tone: 'out' };
  if (label === 'low') return { text: 'Running low', tone: 'low' };
  return { text: 'In stock', tone: 'ok' };
}

// sizesSummary(variants): "M 3, L 5". A product with no sizes (one stock number) has no summary (''): the total says it all.
// Real life: the small grey line under the product name.
export function sizesSummary(variants = []) {
  const named = variants.filter((v) => v.label);
  if (named.length === 0) return '';
  return named.map((v) => `${v.label} ${v.stock}`).join(', ');
}

// variantChoices(variants): what the "which size?" box lists. A product with no sizes has one choice, "Stock".
// Real life: the dropdown "M (3), L (5)".
export function variantChoices(variants = []) {
  return variants.map((v) => ({ id: v.id, text: v.label ? `${v.label} (${v.stock})` : `Stock (${v.stock})`, stock: v.stock }));
}

// checkAddQuantity(text): is this a good number to add? Digits only, 1 to MAX_STOCK.
//   Returns { ok: true, quantity } or { ok: false, message }. The API checks again; this just spares a round trip.
// Real life: "" -> "Enter how many arrived"; "0" -> "Enter 1 or more"; "10" -> ok.
export function checkAddQuantity(text) {
  const digits = cleanTyped(text);
  if (digits === '') return { ok: false, message: 'Enter how many arrived' };
  const quantity = Number(digits);
  if (quantity < 1) return { ok: false, message: 'Enter 1 or more' };
  if (quantity > MAX_STOCK) return { ok: false, message: `The most you can add at once is ${MAX_STOCK.toLocaleString('en-KE')}` };
  return { ok: true, quantity };
}

// afterAddText(current, quantity): the sentence under the box. Warns instead of adding past the limit.
// Real life: "Stock goes from 2 to 12."
export function afterAddText(current, quantity) {
  const now = Number.isFinite(current) ? current : 0;
  const add = Number.isFinite(quantity) ? quantity : 0;
  if (now + add > MAX_STOCK) return `That would pass ${MAX_STOCK.toLocaleString('en-KE')} items.`;
  return `Stock goes from ${now} to ${now + add}.`;
}

// HISTORY_TITLES: the plain words for each kind of line (the API's type words).
const HISTORY_TITLES = {
  import: 'Added by you',
  sale: 'Sold',
  adjustment: 'Stock corrected',
  return: 'Returned',
  release: 'Released',
};

// historyView(item): one API history line -> what the row shows.
//   { id, quantityText: '+10', tone: 'up'|'down', title, detail, sizeLabel, when }.
//   detail = the note, or "Paid order" for a sale. when = day and time in Nairobi ("3 Dec, 17:20").
// Real life: "+10  Added by you  From Gikomba  3 Dec, 17:20".
export function historyView(item) {
  const quantity = Number.isFinite(item.quantity) ? item.quantity : 0;
  return {
    id: item.id,
    quantityText: quantity > 0 ? `+${quantity}` : String(quantity),
    tone: quantity >= 0 ? 'up' : 'down',
    title: HISTORY_TITLES[item.type] ?? 'Stock changed',
    detail: item.note || (item.type === 'sale' ? 'Paid order' : ''),
    sizeLabel: item.sizeLabel || '',
    when: item.createdAt ? formatNairobiTime(item.createdAt) : '',
  };
}
