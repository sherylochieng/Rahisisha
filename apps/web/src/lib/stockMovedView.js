/**
 * FILE: apps/web/src/lib/stockMovedView.js   (Week 31 Day 2, Stock report tab B "What moved": the plain rules)
 *
 * RELATED FILES:
 *  - apps/web/docs/src/lib/stockMovedView.md : the guide for this file.
 *  - apps/web/src/app/(authed)/reports/stock/moved/page.js : the server page that uses every rule here.
 *  - apps/web/src/components/owner/StockMovedToolbar.js : search, category and sort row (uses STOCK_MOVED_SORTS, stockMovedHref).
 *  - apps/web/src/components/owner/StockMovedRow.js : one table row (uses STOCK_MOVED_GRID).
 *  - apps/web/src/lib/stockReportView.js : the tab list and the shared page size idea (STOCK_REPORT_TABS).
 *  - apps/web/src/lib/stockAdjust.js : reasonLabel (Damaged, Lost, Returned to supplier, Other).
 *  - apps/web/src/lib/stockView.js : stockHref (a row opens the Stock list searched by name).
 *  - apps/api/src/services/stockMovedParams.js : the API twin of the periods, sorts and page size (a test keeps them equal).
 *  - apps/api/src/services/stockMoved.service.js : produces the numbers these rules turn into words.
 *  - apps/web/tests/stockMovedView.test.mjs : the checks.
 *
 * WHY THIS FILE EXISTS: every sentence and decision of the What moved tab is a plain function here, so the page and components stay thin and
 *      each rule is testable without a browser.
 * WHY IMPORTANT: it answers "where did my stock go?". Losses must be told plainly, and a shelf count that went DOWN must never show a plus.
 * DANGER: if the period or sort words drift from the API allow-lists, a pill silently shows 30 days. If defaults are put in the page address,
 *      links get long and the tabs stop matching. If "Count changes" lost its sign, a missing item would look like an extra one.
 * WHAT IT SOLVES: "Floral dress: added 24, sold 31, lost 1, count 0"; "Where the 6 went: Damaged 4, Lost 2".
 *
 * SYSTEM DESIGN: layer = lib (pure functional core). Flow: moved page -> stockMovedApiPath -> API -> tiles, reasons and rows -> components.
 *      In: API answers and address words. Out: plain objects and sentences. Never React, fetch or clock. 10,000 shops: a loop over 20 rows.
 * SYSTEM DESIGN PRINCIPLE: functional core / imperative shell, single source of truth for words (reasonLabel, stockHref, kes-free counts),
 *      DRY, defaults left out of addresses.
 * RULES: 1) bad period or sort words become 30 days and Most moved, a bad page becomes 1. 2) the default period, sort and page are left out of
 *      the page address. 3) Count changes shows a sign (+3, -2, 0). 4) Lost shows as a plain positive number. 5) the tiles are the whole shop.
 *      6) a search that hides everything says "No matches"; a quiet period says nothing moved.
 * DECISIONS: counts are plain numbers (no money) because this tab is about items. Reasons reuse reasonLabel so wording matches the Stock page.
 * WHERE USED: the page, the toolbar, the row. TRADEOFFS: English only; sizes are merged per product (the Stock history shows each size).
 *
 * HOW TO USE (worked example):
 *   const params = parseStockMovedParams(await searchParams);
 *   const data = await serverGet(stockMovedApiPath(params));
 *   const tiles = stockMovedTiles(data.totals, params.period);  const rows = stockMovedRows(data.items);
 * REUSE IN FUTURE PROJECTS: 1) Salon app: "supplies in and used". 2) Farm marketplace: "crops in, sold and spoiled". Checklist: this file and
 *      its test; change the labels, reasons and the API path. Rahisisha-specific: the stock book words and the Stock page link.
 * WHEN SOMETHING GOES WRONG: a pill does nothing -> a period word is in one list and not the other (test 7). A row opens an empty Stock list
 *      -> the product was renamed since it moved.
 *
 * EXPLAINED PIECE BY PIECE: constants, parseStockMovedParams, stockMovedHref and stockMovedApiPath, stockMovedPills, signed, stockMovedTiles,
 *      stockMovedReasons, stockMovedRows, stockMovedEmpty.
 */

import { reasonLabel } from './stockAdjust.js';
import { stockHref } from './stockView.js';

// Rows per page; must equal STOCK_MOVED_PAGE_SIZE in apps/api/src/services/stockMovedParams.js (a test proves it).
export const STOCK_MOVED_PAGE_SIZE = 20;

// The period pills. value goes in the address and to the API. Must equal STOCK_MOVED_PERIODS in the API (a test proves it).
export const STOCK_MOVED_PERIODS = [
  { value: '7d', label: '7 days' },
  { value: '30d', label: '30 days' },
  { value: 'month', label: 'This month' },
];
export const DEFAULT_MOVED_PERIOD = '30d';

// What the sort box offers. First = default. Must equal STOCK_MOVED_SORTS in the API.
export const STOCK_MOVED_SORTS = [
  { value: 'moved', label: 'Most moved' },
  { value: 'sold', label: 'Most sold' },
  { value: 'added', label: 'Most added' },
  { value: 'name', label: 'Name A to Z' },
];
export const DEFAULT_MOVED_SORT = STOCK_MOVED_SORTS[0].value;

// The table: five columns on a wide screen. The grey bar and every row share STOCK_MOVED_GRID so the columns line up.
export const STOCK_MOVED_COLUMNS = [
  { key: 'product', label: 'Product' },
  { key: 'added', label: 'Added', align: 'right' },
  { key: 'sold', label: 'Sold', align: 'right' },
  { key: 'lost', label: 'Lost', align: 'right' },
  { key: 'count', label: 'Count', align: 'right' },
];
export const STOCK_MOVED_GRID = 'sm:grid sm:grid-cols-[minmax(0,1fr)_4.5rem_4.5rem_4.5rem_4.5rem] sm:items-center sm:gap-3';

// first/text: Next.js gives an array when a word repeats; take the first. A number counts as text.
const first = (value) => (Array.isArray(value) ? value[0] : value);
const text = (value) => {
  const v = first(value);
  return typeof v === 'string' ? v.trim() : typeof v === 'number' ? String(v) : '';
};

// parseStockMovedParams(raw): address words -> safe values. Never throws.
// Real life: { period: 'forever', sort: 'zzz', page: 'abc' } -> { period:'30d', q:'', sort:'moved', category:'', page:1 }.
export function parseStockMovedParams(raw = {}) {
  const r = raw ?? {};
  const period = text(r.period);
  const sort = text(r.sort);
  const n = Number(text(r.page));
  return {
    period: STOCK_MOVED_PERIODS.some((p) => p.value === period) ? period : DEFAULT_MOVED_PERIOD,
    q: text(r.q).slice(0, 60),
    sort: STOCK_MOVED_SORTS.some((s) => s.value === sort) ? sort : DEFAULT_MOVED_SORT,
    category: text(r.category).slice(0, 80),
    page: Number.isInteger(n) && n >= 1 && n <= 1000 ? n : 1,
  };
}

// query(params, withDefaults): the ?a=b words. The page address leaves defaults out; the API address always sends period, sort and page.
function query(params, withDefaults) {
  const p = parseStockMovedParams(params);
  const out = new URLSearchParams();
  if (withDefaults || p.period !== DEFAULT_MOVED_PERIOD) out.set('period', p.period);
  if (p.q) out.set('q', p.q);
  if (withDefaults || p.sort !== DEFAULT_MOVED_SORT) out.set('sort', p.sort);
  if (p.category) out.set('category', p.category);
  if (withDefaults || p.page > 1) out.set('page', String(p.page));
  return out.toString();
}

// stockMovedHref(params): the address of the PAGE. Real life: { period:'7d', page:2 } -> '/reports/stock/moved?period=7d&page=2'.
export function stockMovedHref(params = {}) {
  const q = query(params, false);
  return q ? `/reports/stock/moved?${q}` : '/reports/stock/moved';
}

// stockMovedApiPath(params): the API address (serverGet adds /v1).
export function stockMovedApiPath(params = {}) {
  return `/reports/stock/moved?${query(params, true)}`;
}

// stockMovedPills(params): the period pills for FilterPills. A pill keeps your search, category and sort but goes back to page 1.
export function stockMovedPills(params = {}) {
  const p = parseStockMovedParams(params);
  return STOCK_MOVED_PERIODS.map((x) => ({ key: x.value, label: x.label, href: stockMovedHref({ ...p, period: x.value, page: 1 }) }));
}

// signed(n): a count with its sign. Real life: 3 -> '+3', -2 -> '-2', 0 -> '0'. A shelf count that went down must never look like a gain.
export function signed(n) {
  const v = Number(n) || 0;
  return v > 0 ? `+${v}` : String(v);
}

// periodWords(period): the label of a period, for hints and sentences. Real life: '7d' -> '7 days'.
export function periodWords(period) {
  return (STOCK_MOVED_PERIODS.find((p) => p.value === period) ?? STOCK_MOVED_PERIODS[1]).label;
}

// stockMovedTiles(totals): the four number tiles for the whole shop.
// Real life: { added: 64, sold: 55, lost: 2, counted: -3 } -> '64', '55', '2', '-3'.
export function stockMovedTiles(totals = {}) {
  const t = totals ?? {};
  const n = (v) => Number(v) || 0;
  return [
    { key: 'added', label: 'Added', value: String(n(t.added)), hint: 'Restocks and returns' },
    { key: 'sold', label: 'Sold', value: String(n(t.sold)), hint: 'Taken by orders' },
    { key: 'lost', label: 'Lost or damaged', value: String(n(t.lost)), hint: 'Hand reductions' },
    { key: 'count', label: 'Count changes', value: signed(t.counted), hint: 'After counting the shelf' },
  ];
}

// stockMovedReasons(reasons, lostTotal): the "Where the N went" card. Bars are relative to the biggest reason.
// Real life: [{reason:'damaged',units:4},{reason:'lost',units:2}] -> title 'Where the 6 went', rows Damaged (100%), Lost (50%).
export function stockMovedReasons(reasons = [], lostTotal = 0) {
  const list = (Array.isArray(reasons) ? reasons : []).filter((r) => Number(r?.units) > 0);
  const total = Number(lostTotal) || list.reduce((sum, r) => sum + Number(r.units), 0);
  const max = list.reduce((m, r) => Math.max(m, Number(r.units)), 0);
  return {
    title: `Where the ${total} went`,
    empty: list.length === 0 ? 'Nothing was lost or damaged in this period.' : '',
    rows: list.map((r) => ({
      key: String(r.reason),
      label: reasonLabel(r.reason) || 'Other',
      unitsText: String(Number(r.units)),
      widthPct: Math.max(4, Math.round((Number(r.units) / max) * 100)),
    })),
  };
}

// stockMovedRows(items): API rows -> what each row shows. Zeros are marked so the row can grey them.
// Real life: { name:'Floral dress', added:24, sold:31, lost:1, counted:0 } -> addedText '24', soldText '31', lostText '1', countText '0'.
export function stockMovedRows(items = []) {
  return (Array.isArray(items) ? items : []).map((i) => {
    const added = Number(i?.added) || 0;
    const sold = Number(i?.sold) || 0;
    const lost = Number(i?.lost) || 0;
    const counted = Number(i?.counted) || 0;
    const name = String(i?.name ?? '');
    return {
      key: name,
      name,
      addedText: String(added),
      soldText: String(sold),
      lostText: String(lost),
      countText: signed(counted),
      zero: { added: added === 0, sold: sold === 0, lost: lost === 0, count: counted === 0 },
      lostWarn: lost > 0,
      countDown: counted < 0,
      href: stockHref({ q: name }),
    };
  });
}

// stockMovedEmpty(params, hasAnyMovement): the words for an empty table.
export function stockMovedEmpty(params, hasAnyMovement) {
  const p = parseStockMovedParams(params);
  if ((p.q || p.category) && hasAnyMovement) {
    return { title: 'No matches', message: 'No product that moved fits that search or category. Try another word, or clear the filters.' };
  }
  return {
    title: 'Nothing moved',
    message: `No stock was added, sold or lost in this period (${periodWords(p.period).toLowerCase()}). Try a longer period.`,
  };
}
