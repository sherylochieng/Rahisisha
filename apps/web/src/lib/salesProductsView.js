/**
 * FILE: apps/web/src/lib/salesProductsView.js   (Week 31 Day 1, Sales page: products table, Profit tile, All time)
 *
 * RELATED FILES:
 *  - apps/web/docs/src/lib/salesProductsView.md : the guide for this file.
 *  - apps/web/src/lib/salesView.js : PERIOD_TABS (now with All time), kes, bestSellerHref; this file builds on them.
 *  - apps/web/src/lib/profitView.js : signedKes and percentText, reused so money and percent read the same everywhere.
 *  - apps/web/src/app/(authed)/sales/page.js : the page that uses every function here.
 *  - apps/web/src/components/owner/SalesToolbar.js : search, category and sort; uses salesPageHref and the sort choices.
 *  - apps/web/src/components/owner/SalesProductRow.js : draws one table row from salesProductRows().
 *  - apps/api/src/services/salesProductsParams.js : the API's allowed words (a test keeps the sort words equal).
 *  - apps/api/src/services/salesProducts.service.js : where the rows come from.
 *  - apps/web/tests/salesProductsView.test.mjs : the checks.
 *
 * WHY THIS FILE EXISTS: every rule of the new Sales page that is not drawing: which address words are safe, what the sort box offers,
 *      how a table row reads ("KES 21,600", "No cost yet", "35%"), what the Profit tile says, and what an empty table says.
 * WHY IMPORTANT: money words. A wrong word here is a wrong number on the owner's screen. Keeping the rules here (pure, tested)
 *      keeps the page a thin shell, and the same rules can be reused by any future screen.
 * DANGER: a sort word that the API does not know falls back silently to "Most sales"; a web test (33-style) keeps both lists equal.
 *      A product with no cost price must read "No cost yet", never "KES 0" (that would tell the owner she made no profit).
 * WHAT IT SOLVES: /sales?period=30d&sort=profit&q=dress&page=2 becomes safe options, the API path, a table of readable rows and a Profit tile.
 *
 * SYSTEM DESIGN: layer = lib (pure, no network, no React). Flow: Owner phone -> sales/page.js -> [salesProductsView] -> serverGet(API path)
 *      -> API -> Postgres (RLS); the answer comes back through the same file to become rows and tiles. In: address words and API answers.
 *      Out: options, paths, view objects. Never: fetches, reads the clock, or decides money (the API counts; this file only words it).
 *      One shop or 10,000: no cost. A shape change in the API answer is absorbed here, in one place.
 * SYSTEM DESIGN PRINCIPLE: functional core / imperative shell, single source of truth for words, DRY (reuses kes, signedKes, percentText).
 * RULES: 1) period must be one of the tabs, else 7d. 2) sort must be one of the four words, else Most sales. 3) q is cut to 60.
 *      4) page is a whole number 1 to 1000, else 1. 5) defaults are left out of addresses to keep them short. 6) null profit reads "No cost yet".
 * DECISIONS: a separate file from salesView.js, so that file (the older period and bar rules) stays small and unchanged in behaviour.
 * WHERE USED: sales/page.js, SalesToolbar.js, SalesProductRow.js. TRADEOFFS: the sort words are listed here AND in the API (a test compares).
 *
 * HOW TO USE:
 *   const params = parseSalesPageParams(await searchParams);
 *   const answer = await serverGet(salesProductsApiPath(params));
 *   const rows = salesProductRows(answer.items);
 * REUSE IN FUTURE PROJECTS: a salon app "Services sold" table: rename the sort words, keep parse/href/rows. A school fee app "Fees by class":
 *      the same table words. Checklist: this file, its test, the API params file, the row component.
 * WHEN SOMETHING GOES WRONG: sort box shows the wrong choice lit -> the address word is not in SALES_SORT_CHOICES. Profit shows KES 0 for an
 *      uncosted product -> the API sent 0 instead of null (API shape test 2). Page numbers lose the search -> salesPageHref was not given q.
 *
 * EXPLAINED PIECE BY PIECE: the sort choices, parseSalesPageParams (safe words), the two address builders, then the view builders
 *      (rows, Profit tile, notes, empty words).
 */

import { PERIOD_TABS, DEFAULT_PERIOD, kes, bestSellerHref } from './salesView.js';
import { signedKes, percentText } from './profitView.js';

// SALES_SORT_CHOICES: what the sort box offers. value goes in the address and to the API; label is what the owner reads. First = default.
export const SALES_SORT_CHOICES = [
  { value: 'sales', label: 'Most sales' },
  { value: 'sold', label: 'Most sold' },
  { value: 'profit', label: 'Most profit' },
  { value: 'name', label: 'Name A to Z' },
];

// DEFAULT_SALES_SORT: the first choice. Left out of addresses.
export const DEFAULT_SALES_SORT = SALES_SORT_CHOICES[0].value;

// The table: five columns on a wide screen. The grey bar and every row share SALES_TABLE_GRID so the columns line up.
export const SALES_TABLE_COLUMNS = [
  { key: 'product', label: 'Product' },
  { key: 'sold', label: 'Sold', align: 'right' },
  { key: 'sales', label: 'Sales', align: 'right' },
  { key: 'profit', label: 'Profit', align: 'right' },
  { key: 'margin', label: 'Margin', align: 'right' },
];
export const SALES_TABLE_GRID = 'sm:grid sm:grid-cols-[minmax(0,1fr)_4rem_7.5rem_7.5rem_4.5rem] sm:items-center sm:gap-3';

// first(value): Next.js gives an array when a word repeats; take the first. text(value): a trimmed string or '' (numbers count too).
const first = (value) => (Array.isArray(value) ? value[0] : value);
const text = (value) => {
  const v = first(value);
  return typeof v === 'string' ? v.trim() : typeof v === 'number' ? String(v) : '';
};

// parseSalesPageParams(raw): the address words -> safe options. Never throws.
// Real life: ?period=30d&sort=profit&q=dress&page=2 -> { period:'30d', q:'dress', sort:'profit', category:'', page:2 }.
export function parseSalesPageParams(raw = {}) {
  const r = raw ?? {};
  const periodWord = text(r.period);
  const sortWord = text(r.sort);
  const pageNumber = Number(text(r.page));
  return {
    period: PERIOD_TABS.some((t) => t.value === periodWord) ? periodWord : DEFAULT_PERIOD,
    q: text(r.q).slice(0, 60),
    sort: SALES_SORT_CHOICES.some((c) => c.value === sortWord) ? sortWord : DEFAULT_SALES_SORT,
    category: text(r.category).slice(0, 80),
    page: Number.isInteger(pageNumber) && pageNumber >= 1 && pageNumber <= 1000 ? pageNumber : 1,
  };
}

// queryString(params, { withPeriod }): the words of an address; defaults are left out so addresses stay short.
function queryString(params, withPeriod) {
  const p = parseSalesPageParams(params);
  const out = new URLSearchParams();
  if (withPeriod || p.period !== DEFAULT_PERIOD) out.set('period', p.period);
  if (p.q) out.set('q', p.q);
  if (p.sort !== DEFAULT_SALES_SORT) out.set('sort', p.sort);
  if (p.category) out.set('category', p.category);
  if (p.page > 1) out.set('page', String(p.page));
  return out.toString();
}

// salesPageHref(params): the address of the PAGE. The default period (7 days) and the defaults of everything else are left out.
// Real life: { period:'30d', q:'dress', page:2 } -> '/sales?period=30d&q=dress&page=2'; nothing special -> '/sales'.
export function salesPageHref(params = {}) {
  const query = queryString(params, false);
  return query ? `/sales?${query}` : '/sales';
}

// salesProductsApiPath(params): the API address for the table (serverGet adds the /v1). The period is always sent.
export function salesProductsApiPath(params = {}) {
  return `/sales/products?${queryString(params, true)}`;
}

// salesTabHref(period, q): a period tab keeps the search word but starts the sort, category and page from the beginning.
export function salesTabHref(period, q = '') {
  return salesPageHref({ period, q });
}

// hasSalesNarrowing(params): true when a search word or a category is limiting the table.
export function hasSalesNarrowing(params) {
  const p = parseSalesPageParams(params);
  return Boolean(p.q) || Boolean(p.category);
}

// salesProductRows(items): the API rows -> what each table row shows. A product with no cost price reads "No cost yet".
// Real life: { name:'Floral dress', sold:24, salesCents:6240000, profitCents:2160000, marginPercent:35, missingUnits:0 }
//   -> { name, soldText:'24', salesText:'KES 62,400', profitText:'KES 21,600', marginText:'35%', hasProfit:true, isLoss:false, partialText:'', href }.
export function salesProductRows(items = []) {
  return (Array.isArray(items) ? items : []).map((p) => {
    const hasProfit = Number.isFinite(p.profitCents);
    const missing = Number.isFinite(p.missingUnits) ? p.missingUnits : 0;
    return {
      key: p.name,
      name: p.name,
      href: bestSellerHref(p.name),
      soldText: String(Number.isFinite(p.sold) ? p.sold : 0),
      salesText: kes(p.salesCents),
      hasProfit,
      profitText: hasProfit ? signedKes(p.profitCents) : 'No cost yet',
      marginText: hasProfit ? percentText(p.marginPercent) : '-',
      isLoss: hasProfit && p.profitCents < 0,
      // Some units had a cost and some did not: say how many are left out of the profit.
      partialText: hasProfit && missing > 0 ? `${missing} ${missing === 1 ? 'unit' : 'units'} without cost` : '',
    };
  });
}

// salesProfitTile(profit): the Profit tile { value, hint, hintTone }. profit = the API's { profitCents, marginPercent, missingCost }.
// No usable answer shows a dash and a quiet line; no cost prices at all shows "Add cost prices to see profit".
export function salesProfitTile(profit) {
  if (!profit || typeof profit !== 'object' || !Number.isFinite(profit.profitCents)) {
    return { value: '-', hint: 'Profit is not available right now', hintTone: 'flat' };
  }
  const missingProducts = profit.missingCost?.products ?? 0;
  if (profit.marginPercent === null || profit.marginPercent === undefined) {
    return {
      value: '-',
      hint: missingProducts > 0 ? 'Add cost prices to see profit' : 'Appears after your first sale',
      hintTone: 'flat',
    };
  }
  return {
    value: signedKes(profit.profitCents),
    hint: `${profit.marginPercent}% margin`,
    hintTone: profit.profitCents < 0 ? 'down' : 'up',
  };
}

// missingCostNote(profit): the small orange line under the table when some sold products have no cost price. null when all is well.
export function missingCostNote(profit) {
  const products = profit?.missingCost?.products ?? 0;
  if (!(products > 0)) return null;
  return {
    text: `${products} ${products === 1 ? 'product has' : 'products have'} no cost price yet, so ${products === 1 ? 'its' : 'their'} profit is left out.`,
    linkText: 'Add costs',
    href: '/costs', // (Week 31 Day 2) the Add costs quick list (was /today?filter=cost)
  };
}

// barsCaption(period): All time shows lifetime totals but the bars cover only the last 30 days. Say so.
export function barsTitle(period) {
  return period === 'all' ? 'Sales each day, last 30 days' : 'Sales each day';
}

// salesTableEmpty(params, total): the words when the table has no rows. A search or category that hides real sales says "No matches".
export function salesTableEmpty(params, hasAnySales) {
  const narrowed = hasSalesNarrowing(params);
  if (narrowed && hasAnySales) {
    return { title: 'No matches', message: 'No product fits that search or category. Try another word, or clear the filters.' };
  }
  return { title: 'No sales yet', message: 'Products appear here after your first paid order in this period.' };
}
