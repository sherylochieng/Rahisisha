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
 */

import { kes, bestSellerHref } from './salesView.js';
import { stockHref } from './stockView.js';

// The API path the page and the sidebar both call (written here once).
export const TODAY_API_PATH = '/today';

// FILTERS: the tiles, in order. 'all' shows every kind.
export const FILTERS = ['all', 'pack', 'reply', 'low', 'cost'];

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

// todayHref(filter): the address of a tile. 'all' is the plain /today.
export function todayHref(filter) {
  return filter === 'all' ? '/today' : `/today?filter=${filter}`;
}

// todayTiles(counts, filter): the five tiles with the exact counts from the API. A missing count shows 0.
export function todayTiles(counts, filter = 'all') {
  const c = counts ?? {};
  return FILTERS.map((key) => ({
    key,
    label: LABELS[key],
    value: Number(c[key]) || 0,
    active: key === filter,
    href: todayHref(key),
  }));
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
  // Sold without a cost price, so profit is unknown. Opens Products searched for the name (the cost is typed there).
  cost: (i) => ({
    tag: { text: 'Cost', tone: 'indigo' },
    title: i.name,
    detail: `${i.units} sold, profit unknown`,
    button: 'Add cost',
    href: bestSellerHref(i.name),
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
export function todayEmpty(filter, counts) {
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
