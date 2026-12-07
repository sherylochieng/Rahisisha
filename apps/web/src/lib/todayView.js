/**
 * FILE: apps/web/src/lib/todayView.js   (Week 31 Day 1, the "Needs you today" page, web part)
 *
 * RELATED FILES:
 *  - apps/web/docs/src/lib/todayView.md : the guide for this file.
 *  - apps/web/tests/todayView.test.mjs : checks every word, tag, link and rule here.
 *  - apps/web/src/app/(authed)/today/page.js : the page that asks this file what to draw.
 *  - apps/web/src/components/owner/TodayRow.js : draws one row from the objects built here.
 *  - apps/web/src/components/owner/NavBadge.js : draws the count badge from navBadge().
 *  - apps/web/src/app/(authed)/dashboard/page.js : the Overview's "things need you" line (needYouLine).
 *  - apps/api/src/services/today.service.js : the API answer { counts, items } this file turns into words.
 *  - apps/web/src/lib/salesView.js (kes, bestSellerHref) and apps/web/src/lib/stockView.js (stockHref): money text and links reused here.
 *
 * WHY THIS FILE EXISTS: the API sends facts (ids, numbers, names). Every word, colour and link on the Today page is a RULE,
 *      so it lives here (pure, tested) and the page is a thin shell.
 * WHY IMPORTANT: the words tell the owner what to do and the links take her to the right place. A wrong link sends her to
 *      the wrong order. A wrong count on the sidebar badge makes her ignore it.
 * DANGER: (1) never read the clock or fetch here. (2) Row links go to existing pages only: /orders/<id>, /inbox, /stock?q=,
 *      /products?q=. If a page is renamed, update the link here and the test. (3) Never show a phone number; the API does not
 *      send one and this file must not ask for one.
 * WHAT IT SOLVES: Real life: "Mary, KES 3,200 - 2 items, [Open]" -> opens her order. "Floral dress, 2 left, [Restock]" -> opens Stock
 *      searched for that dress.
 *
 * SYSTEM DESIGN: layer = lib (pure functions). Flow: GET /v1/today -> page.js -> todayView -> rows and tiles -> TodayRow / StatTile.
 *      In: the API answer and the address filter. Out: plain objects. Never: React, fetch, clock. One shop or 10,000: no cost.
 * SYSTEM DESIGN PRINCIPLE: functional core with a thin component shell; single source of truth for words and links; DRY (reuses
 *      kes, stockHref, bestSellerHref instead of rewriting them).
 * RULES: 1) filters are all, pack, reply, low, cost; anything else (or a repeated ?filter=) becomes all. 2) tile values are the EXACT
 *      counts from the API; rows are the capped list. 3) a count of 0 shows no badge. 4) 100 or more shows "99+".
 *      5) the page order of rows is the API order (pack, reply, low, cost); this file never re-sorts.
 * DECISIONS: reply rows all link to /inbox (the Inbox has no page per chat yet). Cost rows link to the Products list searched for the
 *      name (the same way Best sellers does), because sales are saved by name only.
 * WHERE USED: see RELATED FILES. TRADEOFFS: words live in two languages' worth of places later (Swahili); one file keeps that cheap.
 *
 * HOW TO USE:
 *   import { parseFilter, todayTiles, todayRows, needYouLine, navBadge } from '../../../lib/todayView';
 *   const filter = parseFilter((await searchParams).filter);
 *   const tiles = todayTiles(today.counts, filter);   // [{ key, label, value, active, href }]
 *   const rows = todayRows(today.items, filter);      // [{ key, kind, tag, title, detail, button, href }]
 *
 * REUSE IN FUTURE PROJECTS: 1) Salon app: change the five labels and the row builders (booking to confirm -> /bookings/<id>).
 *      2) School fee tracker: "Overdue fee" rows linking to /fees/<id>. Rahisisha-specific: the words and links. General: the
 *      tiles-and-rows shape. Copy checklist: this file, its test, the page, TodayRow.js, the API service.
 *
 * WHEN SOMETHING GOES WRONG: a tile does nothing -> its href was built from a filter that is not in FILTERS. Wrong page opens ->
 *      a link builder here; the test names it. A tag is grey -> its tone is not in TONES (theme.js).
 *
 * EXPLAINED PIECE BY PIECE: constants, filter parsing, tiles, one builder per kind of row, then the small helpers for the
 *      Overview line and the sidebar badge.
 *
 * UPDATE (Week 31 Day 1, All tile): SORT_CHOICES.all and PILL_CHOICES.all; the toolbar and pills now show on All too. Added, nothing removed.
 * UPDATE (Week 31 Day 1, Today page: search, sort, pills, category and pages): ADDED, nothing removed. The page address can now carry
 *      ?filter=&q=&sort=&pill=&category=&page=. New pure helpers: parseTodayParams (address -> safe options, the same allow-lists as the
 *      API's todayParams.js; a test keeps both in step), todayApiPath (options -> the API address), todayHref (now also takes an options
 *      object and keeps the search word, sort, pill, category and page), SORT_CHOICES and PILL_CHOICES (the words each tile offers),
 *      todaySortChoices, todayPills, todayToolbar (which controls to show), todayPlaceholder, allCappedNote, and todayEmpty has an extra
 *      "narrowed" argument for "No matches". Tiles keep the search word when you switch tile. Tested in tests/todayView.test.mjs (19 to 34).
 */

import { kes } from './salesView.js'; // (Week 31 Day 2) bestSellerHref no longer used here: cost rows open /costs
import { stockHref } from './stockView.js';

// The API path the page and the sidebar both call (written here once).
export const TODAY_API_PATH = '/today';

// FILTERS: the tiles, in order. 'all' shows every kind.
export const FILTERS = ['all', 'pack', 'reply', 'low', 'cost'];

// KINDS: the four kinds of job (every tile except All).
export const KINDS = ['pack', 'reply', 'low', 'cost'];

// LABELS: what each tile says. Real life: the owner reads "Orders to pack" and knows the job.
export const LABELS = {
  all: 'All',
  pack: 'Orders to pack',
  reply: 'Messages',
  low: 'Low on stock',
  cost: 'Missing costs',
};

// parseFilter(value): the address says ?filter=pack; anything unknown means "all". Next.js may give an array when the word repeats.
export function parseFilter(value) {
  const first = Array.isArray(value) ? value[0] : value;
  return FILTERS.includes(first) ? first : 'all';
}

// DEFAULT_SORT / the other defaults: left out of addresses to keep them short (the same words the API treats as default).
const DEFAULT_SORT = { all: 'kind', pack: 'oldest', reply: 'oldest', low: 'emptiest', cost: 'units' };

// SORT_CHOICES: the sort box for each tile: value goes in the address and to the API; label is what the owner reads. The first is the default.
export const SORT_CHOICES = {
  // (Week 31 Day 1) The All tile: by kind (the old order), or orders and messages mixed by time (stock and costs last).
  all: [
    { value: 'kind', label: 'By kind' },
    { value: 'newest', label: 'Newest first' },
    { value: 'oldest', label: 'Waiting longest' },
  ],
  pack: [
    { value: 'oldest', label: 'Waiting longest' },
    { value: 'newest', label: 'Newest first' },
    { value: 'name', label: 'Customer A to Z' },
  ],
  reply: [
    { value: 'oldest', label: 'Waiting longest' },
    { value: 'newest', label: 'Newest first' },
    { value: 'name', label: 'Name A to Z' },
  ],
  low: [
    { value: 'emptiest', label: 'Emptiest first' },
    { value: 'name', label: 'Name A to Z' },
  ],
  cost: [
    { value: 'units', label: 'Most sold first' },
    { value: 'name', label: 'Name A to Z' },
  ],
};

// PILL_CHOICES: the small filter pills each tile offers. 'all' is first and means no extra filter.
export const PILL_CHOICES = {
  // (Week 31 Day 1) The All tile: pills that cut across every kind.
  all: [
    { value: 'all', label: 'All' },
    { value: 'today', label: 'New today' },
    { value: 'overdue', label: 'Overdue' },
    { value: 'big', label: 'Big orders' },
  ],
  pack: [
    { value: 'all', label: 'All' },
    { value: 'today', label: 'Paid today' },
    { value: 'old', label: 'Waiting 2+ days' },
    { value: 'big', label: 'Big orders' },
  ],
  reply: [
    { value: 'all', label: 'All' },
    { value: 'hour', label: 'Over 1 hour' },
    { value: 'today', label: 'Wrote today' },
    { value: 'old', label: 'Over 1 day' },
  ],
  low: [
    { value: 'all', label: 'All' },
    { value: 'out', label: 'Sold out' },
    { value: 'low', label: 'Running low' },
    { value: 'last', label: 'Last one' },
  ],
  cost: [
    { value: 'all', label: 'All' },
    { value: 'many', label: '3 or more sold' },
    { value: 'week', label: 'This week' },
  ],
};

// CATEGORY_FILTERS: the tiles a category can narrow (a chat has no product).
export const CATEGORY_FILTERS = ['pack', 'low', 'cost'];

// first(value): Next.js gives an array when a word repeats in the address; take the first.
const first = (value) => (Array.isArray(value) ? value[0] : value);
// text: a trimmed string; a number (page: 2 from our own code) counts too.
const text = (value) => {
  const v = first(value);
  return typeof v === 'string' ? v.trim() : typeof v === 'number' ? String(v) : '';
};

// parseTodayParams(raw): the address words -> a safe set of options. Never throws. Same rules as the API's parseTodayQuery.
// Real life: ?filter=pack&sort=newest&q=mary&page=2 -> { filter:'pack', q:'mary', sort:'newest', pill:'all', category:'', page:2 }.
export function parseTodayParams(raw = {}) {
  const r = raw ?? {};
  const filterWord = text(r.filter);
  const filter = FILTERS.includes(filterWord) ? filterWord : 'all';
  const q = text(r.q).slice(0, 60);
  const sortWord = text(r.sort);
  const pillWord = text(r.pill);
  // (Week 31 Day 1) All has its own sort and pill words; category and page still do not apply.
  if (filter === 'all') {
    return {
      filter,
      q,
      sort: SORT_CHOICES.all.some((c) => c.value === sortWord) ? sortWord : DEFAULT_SORT.all,
      pill: PILL_CHOICES.all.some((c) => c.value === pillWord) ? pillWord : 'all',
      category: '',
      page: 1,
    };
  }
  const pageNumber = Number(text(r.page));
  return {
    filter,
    q,
    sort: SORT_CHOICES[filter].some((c) => c.value === sortWord) ? sortWord : DEFAULT_SORT[filter],
    pill: PILL_CHOICES[filter].some((c) => c.value === pillWord) ? pillWord : 'all',
    category: CATEGORY_FILTERS.includes(filter) ? text(r.category).slice(0, 80) : '',
    page: Number.isInteger(pageNumber) && pageNumber >= 1 && pageNumber <= 1000 ? pageNumber : 1,
  };
}

// queryString(params, { forApi }): the words of an address. Defaults are left out so addresses stay short.
function queryString(params) {
  const p = parseTodayParams(params);
  const out = new URLSearchParams();
  if (p.filter !== 'all') out.set('filter', p.filter);
  if (p.q) out.set('q', p.q);
  if (p.sort && p.sort !== DEFAULT_SORT[p.filter]) out.set('sort', p.sort);
  if (p.pill !== 'all') out.set('pill', p.pill);
  {
    if (p.category) out.set('category', p.category);
    if (p.page > 1) out.set('page', String(p.page));
  }
  return out.toString();
}

// todayHref(filterOrParams): the address of the PAGE. A word ('pack') opens that tile; an options object keeps the search word,
// sort, pill, category and page. 'all' with nothing else is the plain /today.
export function todayHref(arg = 'all') {
  const params = typeof arg === 'string' ? { filter: arg } : arg;
  const query = queryString(params);
  return query ? `/today?${query}` : '/today';
}

// todayApiPath(params): the API address for the page's request. The layout and the Overview use TODAY_API_PATH (no words).
export function todayApiPath(params = {}) {
  const query = queryString(params);
  return query ? `${TODAY_API_PATH}?${query}` : TODAY_API_PATH;
}

// todayTiles(counts, filter, q): the five tiles with the exact counts from the API. A missing count shows 0.
// Switching tile keeps the search word (like Stock) but starts that tile's sort, pill, category and page from the beginning.
export function todayTiles(counts, filter = 'all', q = '') {
  const c = counts ?? {};
  return FILTERS.map((key) => ({
    key,
    label: LABELS[key],
    value: Number(c[key]) || 0,
    active: key === filter,
    href: todayHref({ filter: key, q }),
  }));
}

// todaySortChoices(filter): the sort box words for a tile ([] on "all", where there is no sort).
export function todaySortChoices(filter) {
  return SORT_CHOICES[filter] ?? [];
}

// todayPills(params): the pills under the search row: [{ key, label, href }]. Choosing a pill goes back to page 1.
// Nothing on "all".
export function todayPills(params) {
  const p = parseTodayParams(params);
  return (PILL_CHOICES[p.filter] ?? []).map((choice) => ({
    key: choice.value,
    label: choice.label,
    href: todayHref({ ...p, pill: choice.value, page: 1 }),
  }));
}

// todayToolbar(params, categories): which controls the page draws. Search always. Sort and pills on a specific tile. The category
// menu only on a tile a category can narrow, and only when the API sent categories.
export function todayToolbar(params, categories = []) {
  const p = parseTodayParams(params);
  // (Week 31 Day 1) Sort and pills show on every tile now, All included.
  return {
    showSearch: true,
    showSort: true,
    showPills: true,
    showCategory: CATEGORY_FILTERS.includes(p.filter) && (categories ?? []).length > 0,
  };
}

// todayPlaceholder(filter): what the search box says it looks through.
export function todayPlaceholder(filter) {
  return {
    all: 'Search customers, messages or products',
    pack: 'Search by customer or item',
    reply: 'Search by name or message',
    low: 'Search by product name',
    cost: 'Search sold items by name',
  }[filter] ?? 'Search';
}

// hasNarrowing(params): true when a search word, pill or category is limiting the list.
export function hasNarrowing(params) {
  const p = parseTodayParams(params);
  return Boolean(p.q) || p.pill !== 'all' || Boolean(p.category);
}

// allCappedNote(counts, pageSize): on "All" each kind shows only its first page. Say so, so she picks a tile to see more.
export function allCappedNote(counts, pageSize = 20) {
  const capped = KINDS.some((kind) => (Number(counts?.[kind]) || 0) > pageSize);
  return capped ? `Each kind shows its first ${pageSize} here. Pick a tile to see them all.` : null;
}

// plural(n, one, many): "1 item", "2 items".
const plural = (n, one, many) => (n === 1 ? one : many);

// ROW BUILDERS: one per kind. Each returns { key, kind, tag: { text, tone }, title, detail, button, href }.
const BUILDERS = {
  // Paid order waiting to be packed. Opens that order.
  pack: (i) => ({
    tag: { text: 'Pack', tone: 'amber' },
    title: i.customerName || 'Customer',
    detail: `${kes(i.totalCents)} · ${i.itemCount} ${plural(i.itemCount, 'item', 'items')}`,
    button: 'Open',
    href: `/orders/${i.id}`,
  }),
  // A customer waiting for a reply. Opens the Inbox (no page per chat yet).
  reply: (i) => ({
    tag: { text: 'Reply', tone: 'blue' },
    title: i.customerName || 'Customer',
    detail: i.lastMessage ? `"${i.lastMessage}"` : 'Waiting for a reply',
    button: 'Reply',
    href: '/inbox',
  }),
  // A product nearly gone or gone. Opens Stock searched for its name.
  low: (i) => ({
    tag: i.state === 'out' ? { text: 'Sold out', tone: 'red' } : { text: 'Low', tone: 'amber' },
    title: i.name,
    detail: i.state === 'out' ? 'Nothing left' : `${i.stock} left`,
    button: 'Restock',
    href: stockHref({ q: i.name }),
  }),
  // Sold without a cost price, so profit is unknown. (Week 31 Day 2) Opens the Add costs quick list, where the cost is typed for
  // every product at once (it used to open Products searched for the name).
  cost: (i) => ({
    tag: { text: 'Cost', tone: 'indigo' },
    title: i.name,
    detail: `${i.units} sold, profit unknown`,
    button: 'Add cost',
    href: '/costs',
  }),
};

// todayRows(items, filter): the rows to draw. Keeps the API order; keeps only the chosen kind unless the filter is 'all'.
// An item of an unknown kind (a newer API) is skipped, never crashes.
export function todayRows(items, filter = 'all') {
  const rows = [];
  for (const item of items ?? []) {
    const build = BUILDERS[item.kind];
    if (!build) continue;
    if (filter !== 'all' && item.kind !== filter) continue;
    rows.push({ key: `${item.kind}-${item.id ?? item.name}`, kind: item.kind, ...build(item) });
  }
  return rows;
}

// todaySubtitle(counts): the line under the page title.
export function todaySubtitle(counts) {
  const n = Number(counts?.all) || 0;
  if (n === 0) return 'Nothing needs you right now';
  return n === 1 ? '1 thing is waiting for you' : `${n} things are waiting for you`;
}

// todayEmpty(filter, counts): what to say when the list is empty. Calm and specific.
export function todayEmpty(filter, counts, narrowed = false) {
  // (Week 31 Day 1) Jobs exist but a search, pill or category hides them all: say so, and how to get them back.
  const jobs = filter === 'all' ? Number(counts?.all) || 0 : Number(counts?.[filter]) || 0;
  if (narrowed && jobs > 0) {
    return { title: 'No matches', message: 'Nothing fits that search or filter. Try another word, or clear the filters.' };
  }
  if (filter === 'all' || (Number(counts?.all) || 0) === 0) {
    return { title: 'You are all caught up', message: 'Orders to pack, messages and low stock will show here when they need you.' };
  }
  const words = {
    pack: 'No orders waiting to be packed.',
    reply: 'No customers are waiting for a reply.',
    low: 'Nothing is low or sold out.',
    cost: 'Every recent sale has a cost price.',
  };
  return { title: 'Nothing here', message: words[filter] ?? 'Nothing here right now.' };
}

// shownNote(filter, counts, shown): "Showing 20 of 50" when the API capped the list, otherwise null.
export function shownNote(filter, counts, shown) {
  const total = Number(counts?.[filter]) || 0;
  return filter !== 'all' && total > shown ? `Showing the first ${shown} of ${total}.` : null;
}

// needYouLine(counts): the Overview's blue line, or null when nothing waits.
// Real life: "9 things need you today" with a link to open the page.
export function needYouLine(counts) {
  const n = Number(counts?.all) || 0;
  if (n === 0) return null;
  return { text: n === 1 ? '1 thing needs you today' : `${n} things need you today`, linkText: 'Open Today', href: '/today' };
}

// navBadge(counts): the small number on the sidebar item, or null for zero. 100 or more reads "99+".
export function navBadge(counts) {
  const n = Number(counts?.all) || 0;
  if (n <= 0) return null;
  return n > 99 ? '99+' : String(n);
}
