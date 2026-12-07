/**
 * FILE: apps/web/src/lib/stockBuyView.js   (Week 31 Day 2, Stock report tab C "What to buy": the plain rules)
 *
 * RELATED FILES:
 *  - apps/web/docs/src/lib/stockBuyView.md : the guide for this file.
 *  - apps/web/src/app/(authed)/reports/stock/buy/page.js : the server page that uses every rule here.
 *  - apps/web/src/components/owner/StockBuyRow.js : one table row (uses STOCK_BUY_GRID).
 *  - apps/web/src/lib/stockReportView.js : the tab list (STOCK_REPORT_TABS).
 *  - apps/web/src/lib/stockView.js : stockHref (a row opens the Stock list searched by name).
 *  - apps/api/src/services/stockBuyParams.js : the API twin of the filter words (a test keeps them equal).
 *  - apps/api/src/services/stockBuy.service.js : produces the numbers these rules turn into words.
 *  - apps/web/tests/stockBuyView.test.mjs : the checks.
 *
 * WHY THIS FILE EXISTS: every sentence and decision of the What to buy tab is a plain function here, including the WhatsApp message, so the
 *      page stays thin and each rule is testable without a browser.
 * WHY IMPORTANT: the WhatsApp text is what a supplier receives. It must carry product, option (size, litres, colour...) and quantity and nothing private (no costs, no prices).
 * DANGER: if the filter words drift from the API, a pill silently shows everything. If the share text gained a cost or price, your private
 *      numbers would go to a supplier. If the text grew without a limit, WhatsApp would refuse the link.
 * WHAT IT SOLVES: "Floral dress (M): 12" lines ready to send; "Sold out" and "Running low" counts for the pills.
 *
 * SYSTEM DESIGN: layer = lib (pure functional core). Flow: buy page -> stockBuyApiPath -> API -> tiles, rows, share link -> components.
 *      In: API answers and address words. Out: plain objects and sentences. Never React, fetch or clock. 100 rows at most.
 * SYSTEM DESIGN PRINCIPLE: functional core / imperative shell, single source of truth for words, DRY (stockHref), least privilege in the share
 *      text (only what the supplier needs), defaults left out of addresses.
 * RULES: 0) three tiles are filters (link + lit when chosen), Units to buy is a read-out. 1) a bad filter becomes all. 2) the default filter is left out of the page address. 3) the share text lists product, option and
 *      quantity only. 4) the share text is cut before it gets too long and says how many more there are. 5) no share link when the list is empty.
 * DECISIONS: share by a plain wa.me link (no app code, works on phone and computer). Counts are per OPTION (a size, a litre amount, a colour...), so they can differ from the Stock
 *      page, which counts per product; the page says so.
 * WHERE USED: the page and the row. TRADEOFFS: English only; the message is plain text.
 *
 * HOW TO USE (worked example):
 *   const params = parseStockBuyParams(await searchParams);
 *   const data = await serverGet(stockBuyApiPath(params));
 *   const tiles = stockBuyTiles(data.totals);  const rows = stockBuyRows(data.items);  const share = stockBuyShare(data.items, data.shown);
 * REUSE IN FUTURE PROJECTS: 1) Salon app: "supplies to reorder" sent to a supplier. 2) Farm marketplace: "seed to restock". Checklist: this file
 *      and its test; change the labels and the API path. Rahisisha-specific: options (sizes, litres...), KES-free text, and WhatsApp as the channel in Kenya.
 * WHEN SOMETHING GOES WRONG: a pill does nothing -> the filter words differ from the API (test 7). WhatsApp opens empty -> the text was not
 *      encoded (encodeURIComponent).
 *
 * EXPLAINED PIECE BY PIECE: constants, parseStockBuyParams, stockBuyHref and stockBuyApiPath, stockBuyPills, stockBuyTiles, stockBuyRows,
 *      stockBuyShare, stockBuyEmpty.
 */

import { stockHref } from './stockView.js';

// The pills. value goes in the address and to the API. Must equal STOCK_BUY_FILTERS in the API (a test proves it). First = default.
export const STOCK_BUY_FILTERS = [
  { value: 'all', label: 'All' },
  { value: 'out', label: 'Sold out' },
  { value: 'low', label: 'Running low' },
];
export const DEFAULT_BUY_FILTER = STOCK_BUY_FILTERS[0].value;

// The table: five columns on a wide screen. The grey bar and every row share STOCK_BUY_GRID so the columns line up.
export const STOCK_BUY_COLUMNS = [
  { key: 'product', label: 'Product' },
  { key: 'size', label: 'Option' },
  { key: 'left', label: 'Left', align: 'right' },
  { key: 'sold', label: 'Sold in 30 days', align: 'right' },
  { key: 'buy', label: 'Buy', align: 'right' },
];
export const STOCK_BUY_GRID = 'sm:grid sm:grid-cols-[minmax(0,1fr)_6rem_4rem_7rem_4rem] sm:items-center sm:gap-3';

// Most characters of message text before we cut it. A wa.me link breaks when it is very long.
export const SHARE_MAX_CHARS = 1500;

// first/text: Next.js gives an array when a word repeats; take the first.
const first = (value) => (Array.isArray(value) ? value[0] : value);
const text = (value) => (typeof first(value) === 'string' ? first(value).trim() : '');

// parseStockBuyParams(raw): address words -> safe values. Never throws. Real life: { filter: 'zzz' } -> { filter: 'all' }.
export function parseStockBuyParams(raw = {}) {
  const filter = text((raw ?? {}).filter);
  return { filter: STOCK_BUY_FILTERS.some((f) => f.value === filter) ? filter : DEFAULT_BUY_FILTER };
}

// stockBuyHref(params): the address of the PAGE. Real life: { filter:'out' } -> '/reports/stock/buy?filter=out'; the default is left out.
export function stockBuyHref(params = {}) {
  const p = parseStockBuyParams(params);
  return p.filter === DEFAULT_BUY_FILTER ? '/reports/stock/buy' : `/reports/stock/buy?filter=${p.filter}`;
}

// stockBuyApiPath(params): the API address (serverGet adds /v1). The API always gets the filter.
export function stockBuyApiPath(params = {}) {
  return `/reports/stock/buy?filter=${parseStockBuyParams(params).filter}`;
}

// stockBuyPills(totals, params): the filter pills for FilterPills, each with its count from the whole list.
// Real life: totals { needs: 4, out: 1, low: 3 } -> "All 4", "Sold out 1", "Running low 3".
export function stockBuyPills(totals = {}) {
  const t = totals ?? {};
  const n = { all: Number(t.needs) || 0, out: Number(t.out) || 0, low: Number(t.low) || 0 };
  return STOCK_BUY_FILTERS.map((f) => ({ key: f.value, label: `${f.label} ${n[f.value]}`, href: stockBuyHref({ filter: f.value }) }));
}

// stockBuyTiles(totals, params): the four number tiles. Three are filters (they link and light when chosen); the last is a read-out.
// Real life: on Sold out, the Sold out tile is lit; tapping it again goes back to All. Units to buy is the total of the Buy column, not a
// group of rows, so it has no filter and no link.
export function stockBuyTiles(totals = {}, params = {}) {
  const t = totals ?? {};
  const current = parseStockBuyParams(params).filter;
  const n = (v) => Number(v) || 0;
  // filterTile: a tile that filters. Tapping the lit tile (other than All) goes back to All.
  const filterTile = (key, filter, label, value, hint) => {
    const active = current === filter;
    return { key, label, value: String(value), hint, active, href: stockBuyHref({ filter: active ? DEFAULT_BUY_FILTER : filter }) };
  };
  return [
    filterTile('needs', 'all', 'Items to buy', n(t.needs), 'Low or sold out, and selling'),
    filterTile('out', 'out', 'Sold out', n(t.out), 'None left'),
    filterTile('low', 'low', 'Running low', n(t.low), '3 or fewer left'),
    { key: 'units', label: 'Units to buy', value: String(n(t.units)), hint: 'Suggested in total', active: false, href: null },
  ];
}

// stockBuyRows(items): API rows -> what each row shows. A product with no option words reads "Single option".
// Real life (an option can be a size, a litre amount, a colour...): { productName:'Floral dress', sizeLabel:'M', left:0, sold:12, suggested:12, status:'sold_out' } -> sizeText 'M', leftText '0', buyText '12', soldOut true.
export function stockBuyRows(items = []) {
  return (Array.isArray(items) ? items : []).map((i) => {
    const name = String(i?.productName ?? '');
    const size = i?.sizeLabel ? String(i.sizeLabel) : 'Single option';
    return {
      key: String(i?.variantId ?? `${name}-${size}`),
      name,
      sizeText: size,
      leftText: String(Number(i?.left) || 0),
      soldText: String(Number(i?.sold) || 0),
      buyText: String(Number(i?.suggested) || 0),
      soldOut: i?.status === 'sold_out',
      href: stockHref({ q: name }),
    };
  });
}

// stockBuyShare(items, shown): the WhatsApp message and link. null when there is nothing to send.
// Real life: "Restock list\n\n- Floral dress (M): 12\n- Kitenge top (L): 7" and https://wa.me/?text=... .
// Only product, option and quantity go in: never a cost or a price.
export function stockBuyShare(items = []) {
  const list = Array.isArray(items) ? items : [];
  if (list.length === 0) return null;
  const lines = [];
  let length = 'Restock list\n\n'.length;
  for (const i of list) {
    const size = i?.sizeLabel ? ` (${i.sizeLabel})` : '';
    const line = `- ${String(i?.productName ?? '')}${size}: ${Number(i?.suggested) || 0}`;
    if (length + line.length + 1 > SHARE_MAX_CHARS) break;
    lines.push(line);
    length += line.length + 1;
  }
  const more = list.length - lines.length;
  const body = `Restock list\n\n${lines.join('\n')}${more > 0 ? `\n...and ${more} more` : ''}`;
  return { text: body, count: lines.length, more, href: `https://wa.me/?text=${encodeURIComponent(body)}` };
}

// stockBuyEmpty(params, totals): the words for an empty table.
export function stockBuyEmpty(params, totals) {
  const p = parseStockBuyParams(params);
  if (p.filter !== DEFAULT_BUY_FILTER && (Number(totals?.needs) || 0) > 0) {
    return { title: 'Nothing here', message: 'No item fits this filter. Try All.' };
  }
  return { title: 'Nothing to buy', message: 'Nothing that sells is sold out or running low. Check again after your next sales.' };
}
