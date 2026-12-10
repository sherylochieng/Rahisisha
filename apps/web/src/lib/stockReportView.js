/**
 * FILE: apps/web/src/lib/stockReportView.js   (Week 31 Day 2, Stock report tab A "Money in stock": the plain rules)
 *
 * RELATED FILES:
 *  - apps/web/docs/src/lib/stockReportView.md : the guide for this file.
 *  - apps/web/src/app/(authed)/reports/stock/page.js : the server page that uses every rule here.
 *  - apps/web/src/app/(authed)/reports/page.js : the Reports hub (uses REPORTS_HUB).
 *  - apps/web/src/components/owner/StockReportToolbar.js : the search, category and sort row (uses STOCK_REPORT_SORTS, stockReportHref).
 *  - apps/web/src/components/owner/StockReportRow.js : one table row (uses STOCK_REPORT_GRID).
 *  - apps/web/src/lib/salesView.js : kes (money words).
 *  - apps/web/src/lib/stockView.js : stockHref (a row opens the Stock list searched by name).
 *  - apps/api/src/services/stockValueParams.js : the API twin of the sort words and the page size (a test keeps them equal).
 *  - apps/web/tests/stockReportView.test.mjs : the checks.
 *
 * WHY THIS FILE EXISTS: every sentence and decision of the Money in stock tab is a plain function here, so the page and components stay
 *      thin and each rule is testable without a browser.
 * WHY IMPORTANT: it shows the owner how much money sits on the shelf. "No cost yet" must never turn into KES 0.
 * DANGER: if STOCK_REPORT_SORTS drifts from the API allow-list, a sort silently falls back to Most money. If a missing cost is formatted as
 *      0, a product looks free. If defaults are put in the address, every link becomes long and the tabs stop matching.
 * WHAT IT SOLVES: "Floral dress, 18 in stock, KES 21,600 at cost, KES 46,800 when sold"; "No cost yet" for a product with no cost.
 *
 * SYSTEM DESIGN: layer = lib (pure functional core). Flow: reports/stock page -> stockReportApiPath -> API -> tiles and rows -> components.
 *      In: API answers and address words. Out: plain objects and sentences. Never React, fetch or clock. 10,000 shops: a loop over 20 rows.
 * SYSTEM DESIGN PRINCIPLE: functional core / imperative shell, single source of truth for words, DRY (kes, stockHref), defaults left out of addresses.
 * RULES: 1) address words are safe: bad sort becomes Most money, bad page 1. 2) default sort and page 1 are left out of the address. 3) a null
 *      cost reads "No cost yet". 4) a product with some units uncosted shows "N items not counted". 5) the cost note appears only when units
 *      lack a cost. 6) a search or category that hides everything says "No matches".
 * DECISIONS: tabs are listed in STOCK_REPORT_TABS so What moved and What to buy only need one new line each later.
 * WHERE USED: the page, the toolbar, the row, the hub. TRADEOFFS: English only.
 *
 * HOW TO USE (worked example):
 *   const params = parseStockReportParams(await searchParams);
 *   const data = await serverGet(stockReportApiPath(params));
 *   const tiles = stockReportTiles(data.totals);  const rows = stockReportRows(data.items);
 * REUSE IN FUTURE PROJECTS: 1) Salon app: "supplies report": rename the words. 2) Farm marketplace: "crops in store". Checklist: this file and
 *      its test; change the labels and the API path. Rahisisha-specific: KES, sizes and the Stock page link.
 * WHEN SOMETHING GOES WRONG: a sort does nothing -> a word is in one list and not the other (test 8). A row link opens an empty Stock list
 *      -> the product was renamed since it was counted.
 *
 * EXPLAINED PIECE BY PIECE: constants, parseStockReportParams, stockReportHref and stockReportApiPath, stockReportTiles, stockCostNote,
 *      stockReportRows, stockReportEmpty.
 *
 * ALSO (Week 31 Day 4, Reports and Payments search):
 *      REPORTS_HUB now also lists Payments received, Unpaid orders and Sales by category (apps/web/src/app/(authed)/reports/payments/page.js, unpaid/page.js, sales/page.js).
 *
 * WHY IT IS USED:
 *      Used by the Stock report pages and the Reports hub page.
 *
 * PRACTICAL EXAMPLE:
 *      stockReportHref({ tab: "value" }) builds the Stock report address; REPORTS_HUB draws the four hub cards.
 *
 * UPDATE (Week 31 Day 4, Interest and visits):
 *      REPORTS_HUB has a fifth card, Interest and visits, linking to apps/web/src/app/(authed)/reports/interest/page.js. Nothing was removed.
 */

import { kes } from './salesView.js';
import { stockHref } from './stockView.js';

// Rows per page; must equal STOCK_VALUE_PAGE_SIZE in apps/api/src/services/stockValueParams.js (a test proves it).
export const STOCK_REPORT_PAGE_SIZE = 20;

// What the sort box offers. value goes in the address and to the API. First = default.
export const STOCK_REPORT_SORTS = [
  { value: 'value', label: 'Most money' },
  { value: 'units', label: 'Most items' },
  { value: 'name', label: 'Name A to Z' },
];
export const DEFAULT_STOCK_REPORT_SORT = STOCK_REPORT_SORTS[0].value;

// The tabs of the Stock report, in order. Only the built ones are listed; What moved and What to buy are added here later.
// (Week 31 Day 2, tab B) 'moved' was added: What moved. What to buy is added the same way later.
export const STOCK_REPORT_TABS = [
  { key: 'value', label: 'Money in stock', href: '/reports/stock' },
  { key: 'moved', label: 'What moved', href: '/reports/stock/moved' },
  // (Week 31 Day 2, tab C) the shopping list.
  { key: 'buy', label: 'What to buy', href: '/reports/stock/buy' },
];

// The reports the hub lists.
export const REPORTS_HUB = [
  { key: 'stock', title: 'Stock report', text: 'How much money is in your stock, and what to do about it.', href: '/reports/stock' },
  // (Week 31 Day 4) the three money reports.
  { key: 'payments', title: 'Payments received', text: 'Money that came in, by day and by way of paying.', href: '/reports/payments' },
  { key: 'unpaid', title: 'Unpaid orders', text: 'Who still owes you, oldest first, with a WhatsApp reminder.', href: '/reports/unpaid' },
  { key: 'sales', title: 'Sales by category', text: 'Which kind of product earns the most.', href: '/reports/sales' },
  // (Week 31 Day 4, Interest and visits) how many people looked, tapped WhatsApp or Call, and which products they asked about.
  { key: 'interest', title: 'Interest and visits', text: 'How many people looked at your shop, and who got in touch.', href: '/reports/interest' },
];

// The table: four columns on a wide screen. The grey bar and every row share STOCK_REPORT_GRID so the columns line up.
export const STOCK_REPORT_COLUMNS = [
  { key: 'product', label: 'Product' },
  { key: 'units', label: 'In stock', align: 'right' },
  { key: 'cost', label: 'At cost', align: 'right' },
  { key: 'retail', label: 'When sold', align: 'right' },
];
export const STOCK_REPORT_GRID = 'sm:grid sm:grid-cols-[minmax(0,1fr)_5rem_8rem_8rem] sm:items-center sm:gap-3';

// first/text: Next.js gives an array when a word repeats; take the first. A number counts as text.
const first = (value) => (Array.isArray(value) ? value[0] : value);
const text = (value) => {
  const v = first(value);
  return typeof v === 'string' ? v.trim() : typeof v === 'number' ? String(v) : '';
};

// parseStockReportParams(raw): address words -> safe values. Never throws.
// Real life: { sort: 'zzz', page: 'abc' } -> { q:'', sort:'value', category:'', page:1 }.
export function parseStockReportParams(raw = {}) {
  const r = raw ?? {};
  const sort = text(r.sort);
  const n = Number(text(r.page));
  return {
    q: text(r.q).slice(0, 60),
    sort: STOCK_REPORT_SORTS.some((s) => s.value === sort) ? sort : DEFAULT_STOCK_REPORT_SORT,
    category: text(r.category).slice(0, 80),
    page: Number.isInteger(n) && n >= 1 && n <= 1000 ? n : 1,
  };
}

// query(params, withDefaults): the ?a=b words. The page address leaves defaults out; the API address always sends sort and page.
function query(params, withDefaults) {
  const p = parseStockReportParams(params);
  const out = new URLSearchParams();
  if (p.q) out.set('q', p.q);
  if (withDefaults || p.sort !== DEFAULT_STOCK_REPORT_SORT) out.set('sort', p.sort);
  if (p.category) out.set('category', p.category);
  if (withDefaults || p.page > 1) out.set('page', String(p.page));
  return out.toString();
}

// stockReportHref(params): the address of the PAGE. Real life: { sort:'units', page:2 } -> '/reports/stock?sort=units&page=2'.
export function stockReportHref(params = {}) {
  const q = query(params, false);
  return q ? `/reports/stock?${q}` : '/reports/stock';
}

// stockReportApiPath(params): the API address (serverGet adds /v1).
export function stockReportApiPath(params = {}) {
  return `/reports/stock/value?${query(params, true)}`;
}

// stockReportTiles(totals): the four number tiles. Real life: costValueCents 48230000 -> value 'KES 482,300'.
export function stockReportTiles(totals = {}) {
  const t = totals ?? {};
  return [
    { key: 'cost', label: 'Stock at cost', value: kes(Number(t.costValueCents) || 0), hint: 'What your stock cost you' },
    { key: 'retail', label: 'Worth when sold', value: kes(Number(t.retailValueCents) || 0), hint: 'At your selling prices' },
    { key: 'units', label: 'Items on shelf', value: String(Number(t.units) || 0), hint: 'Across every size' },
    {
      key: 'slow',
      label: 'Not moved in 30 days',
      value: kes(Number(t.slowCostValueCents) || 0),
      hint: 'Cost of items with no sale in 30 days',
    },
  ];
}

// stockCostNote(totals): the honest sentence when some items have no cost. null when every unit has one.
export function stockCostNote(totals = {}) {
  const n = Number(totals?.missingCostUnits) || 0;
  if (!(n > 0)) return null;
  return {
    text: `${n} ${n === 1 ? 'item has' : 'items have'} no cost price yet, so ${n === 1 ? 'its' : 'their'} cost is left out of Stock at cost.`,
    linkText: 'Add costs',
    href: '/costs',
  };
}

// stockReportRows(items): API rows -> what each row shows. A null cost reads "No cost yet".
// Real life: { name:'Floral dress', units:18, costValueCents:2160000, retailValueCents:4680000, missingCostUnits:0 }
//   -> { name, unitsText:'18', costText:'KES 21,600', retailText:'KES 46,800', hasCost:true, partialText:'', href }.
export function stockReportRows(items = []) {
  return (Array.isArray(items) ? items : []).map((i) => {
    const hasCost = Number.isFinite(i?.costValueCents);
    const missing = Number.isFinite(i?.missingCostUnits) ? i.missingCostUnits : 0;
    const units = Number(i?.units) || 0;
    return {
      key: String(i?.name ?? ''),
      name: String(i?.name ?? ''),
      unitsText: String(units),
      costText: hasCost ? kes(i.costValueCents) : 'No cost yet',
      retailText: kes(Number(i?.retailValueCents) || 0),
      hasCost,
      partialText: hasCost && missing > 0 ? `${missing} ${missing === 1 ? 'item' : 'items'} not counted` : '',
      href: stockHref({ q: String(i?.name ?? '') }),
    };
  });
}

// stockReportEmpty(params, hasAnyStock): the words for an empty table.
export function stockReportEmpty(params, hasAnyStock) {
  const p = parseStockReportParams(params);
  if ((p.q || p.category) && hasAnyStock) {
    return { title: 'No matches', message: 'No product fits that search or category. Try another word, or clear the filters.' };
  }
  return { title: 'No stock counted yet', message: 'Products appear here once they have sizes with stock. Add stock on the Stock page.' };
}
