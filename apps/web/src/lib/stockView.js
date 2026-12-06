/**
 * FILE: apps/web/src/lib/stockView.js   (Week 30 Day 5, Batch C1: the Stock page; list version 2 in Batch C1b)
 * (Week 30 Day 5, Batch C1c web) ADDED: historyView() now also returns tag = movementTag(item) (from apps/web/src/lib/stockAdjust.js) and hides the old 'First stock count' note because the First count tag says it.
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
import { movementTag } from './stockAdjust.js'; // (Batch C1c) the coloured tag on every history line

// STOCK_PILLS: the three tabs, in order. value goes in the address and to the API; label is what the owner reads.
// Real life: the three tabs on a stock book.
//   (Batch C1b) a fourth pill, Not counted: products that never got a stock number.
export const STOCK_PILLS = [
  { value: 'all', label: 'All' },
  { value: 'low', label: 'Running low' },
  { value: 'out', label: 'Sold out' },
  { value: 'uncounted', label: 'Not counted' },
];

// STOCK_SORTS: the choices in the sort box (Batch C1b). value goes in the address and to the API; label is what the owner reads.
// Real life: the order you want the stock book in.
export const STOCK_SORTS = [
  { value: 'lowest', label: 'Lowest stock first' },
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'name', label: 'Name A to Z' },
  { value: 'added', label: 'Recently restocked' },
];

// DEFAULT_SORT: what the list uses when the address says nothing. It is left out of addresses to keep them short.
export const DEFAULT_SORT = 'lowest';

// A category word in the address: 'none' or a slug such as womens-fashion. Same shape the API accepts.
const CATEGORY_WORD = /^(none|[a-z0-9]+(-[a-z0-9]+)*)$/;

// parseStockParams(raw): the address words (?filter=low&q=dress&category=womens-fashion&sort=name&page=2) -> a safe
//   { filter, q, category, sort, page }.
//   A filter or sort that is not in the list becomes the default ('all', 'lowest'). q is trimmed and cut at 100. A category
//   word that is not a slug becomes '' (all categories). A page that is not a whole number from 1 becomes 1.
// Real life: someone types ?filter=everything&page=-4 by hand and still sees the first page of the whole list.
export function parseStockParams(raw = {}) {
  const first = (value) => (Array.isArray(value) ? value[0] : value);
  const word = first(raw.filter);
  const filter = STOCK_PILLS.some((p) => p.value === word) ? word : 'all';
  const text = first(raw.q);
  const q = typeof text === 'string' ? text.trim().slice(0, 100) : '';
  const cat = first(raw.category);
  const category = typeof cat === 'string' && cat.length <= 60 && CATEGORY_WORD.test(cat) ? cat : '';
  const sortWord = first(raw.sort);
  const sort = STOCK_SORTS.some((c) => c.value === sortWord) ? sortWord : DEFAULT_SORT;
  const pageNumber = Number(first(raw.page));
  const page = Number.isInteger(pageNumber) && pageNumber >= 1 && pageNumber <= 100000 ? pageNumber : 1;
  return { filter, q, category, sort, page };
}

// stockHref({ filter, q, category, sort, page }): the address of a pill, a search, a category, a sort or a page.
//   Defaults are left out: 'all', the default sort and page 1 give the short /stock.
// Real life: the Running low pill links to /stock?filter=low; searching "dress" inside it keeps both.
export function stockHref({ filter = 'all', q = '', category = '', sort = DEFAULT_SORT, page = 1 } = {}) {
  const params = new URLSearchParams();
  if (filter && filter !== 'all') params.set('filter', filter);
  if (q) params.set('q', q);
  if (category) params.set('category', category);
  if (sort && sort !== DEFAULT_SORT) params.set('sort', sort);
  if (page && page > 1) params.set('page', String(page));
  const text = params.toString();
  return text ? `/stock?${text}` : '/stock';
}

// pillText(pill, counts): "Running low 3". A missing number is 0, never NaN.
// Real life: the pill reads "Sold out 1".
//   (Batch C1b) the API calls the fourth number notCounted, while the pill word is uncounted: COUNT_KEY joins them.
const COUNT_KEY = { uncounted: 'notCounted' };
export function pillText(pill, counts = {}) {
  const key = COUNT_KEY[pill.value] ?? pill.value;
  const n = Number.isFinite(counts?.[key]) ? counts[key] : 0;
  return `${pill.label} ${n}`;
}

// stockWords(label): the API's stock label -> words and a tone the row can colour.
//   in_stock = green, low = amber, sold_out = red. An unknown label reads as "In stock" (calm), never blank.
// Real life: the tag on a shelf: "Running low".
export function stockWords(label) {
  // (Batch C1b) a product nobody counted: grey, never "Sold out" (buyers would stop seeing it).
  if (label === 'not_counted') return { text: 'Not counted', tone: 'none' };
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
    // (Batch C1c) The coloured tag now says what kind of change it was ("Sold", "Reduced: Damaged", "Counted 9, had 12").
    tag: movementTag(item),
    // The note stays, except the old "First stock count" note, which the First count tag already says.
    detail: item.note === 'First stock count' ? '' : item.note || (item.type === 'sale' ? 'Paid order' : ''),
    sizeLabel: item.sizeLabel || '',
    when: item.createdAt ? formatNairobiTime(item.createdAt) : '',
  };
}

// inStockCount(counts): how many products are plainly in stock = all minus low, sold out and not counted (never below 0).
// Real life: the first summary card, "In stock 3".
export function inStockCount(counts = {}) {
  const n = (v) => (Number.isFinite(v) ? v : 0);
  return Math.max(0, n(counts.all) - n(counts.low) - n(counts.out) - n(counts.notCounted));
}

// stockNumberText(total): the number column. A product that was never counted shows a dash, never 0.
// Real life: "-" for the cooking oil, "12" for the handbags.
export function stockNumberText(total) {
  return Number.isFinite(total) ? String(total) : '-';
}

// lastAddedText(iso): "3 Dec" in Nairobi time, or "Never" when stock was never added by hand.
// Real life: the Last added column.
export function lastAddedText(iso) {
  if (!iso) return 'Never';
  return new Date(iso).toLocaleDateString('en-KE', { timeZone: 'Africa/Nairobi', day: 'numeric', month: 'short' });
}

// initialOf(name): the letter for a product with no photo ("Handbag" -> "H"). Empty names give "?".
// Real life: the grey tile at the start of a row.
export function initialOf(name) {
  const letter = String(name ?? '').trim().charAt(0);
  return letter ? letter.toUpperCase() : '?';
}

// recentView(item): one API recent-change line -> what the strip shows: the history words plus the product name.
//   { productName, quantityText, tone, title, detail, sizeLabel, when, id }.
// Real life: "Handbag  +10 Added  From Gikomba  3 Dec, 17:20".
export function recentView(item) {
  return { ...historyView(item), productName: item.productName || 'A product' };
}

// checkCountQuantity(text): is this a good number for a FIRST stock count? Digits only, 0 to MAX_STOCK (0 = "I counted: none").
//   Returns { ok: true, quantity } or { ok: false, message }. The API checks again.
// Real life: "" -> "Enter how many you have"; "0" -> ok (it will read Sold out); "12" -> ok.
export function checkCountQuantity(text) {
  const digits = cleanTyped(text);
  if (digits === '') return { ok: false, message: 'Enter how many you have' };
  const quantity = Number(digits);
  if (quantity > MAX_STOCK) return { ok: false, message: `The most you can count is ${MAX_STOCK.toLocaleString('en-KE')}` };
  return { ok: true, quantity };
}

// nairobiDay(date): the calendar day of a moment in Nairobi, as text like "2026-12-04". Used to compare "is this today?".
function nairobiDay(date) {
  return new Date(date).toLocaleDateString('en-CA', { timeZone: 'Africa/Nairobi' });
}

// recentSummary(items, now): what the closed Recent changes bar says. items are the API lines (newest first).
//   { todayCount, countText, lastText }.
//   countText: "4 today", "None today", or "20+ today" when every line fetched is from today (there may be more).
//   lastText: "+6 JEZI, 19:11" for the newest change, or "" when there are none.
// Real life: the bar reads "Recent changes  4 today  Last: +6 JEZI, 19:11"; tapping it opens the list.
export function recentSummary(items = [], now = new Date(), limit = 20) {
  const today = nairobiDay(now);
  const todayCount = items.filter((i) => nairobiDay(i.createdAt) === today).length;
  const countText = todayCount === 0 ? 'None today' : todayCount >= limit ? `${limit}+ today` : `${todayCount} today`;
  let lastText = '';
  if (items.length > 0) {
    const v = recentView(items[0]);
    lastText = `${v.quantityText} ${v.productName}, ${v.when.split(', ').pop()}`;
  }
  return { todayCount, countText, lastText };
}

