// =============================================================================
// FILE: apps/web/src/lib/productsView.js   (Week 30 Day 3, Products page, step 2a)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/src/lib/productsView.md  (its guide)
//   apps/web/src/lib/productsHref.js  (builds the page addresses; imported here)
//   apps/web/src/lib/shopParams.js  (the address writer shopQuery and parseCategory; imported here)
//   apps/web/src/lib/sizesTable.js  (same stock rules: LOW_STOCK_AT 3, used by quickStock.js)
//   apps/web/src/lib/quickStock.js  (the stock panel rules, same Products page)
//   apps/web/src/lib/shareLinks.js  (the share links for rows, same Products page)
//   apps/web/tests/productsView.test.mjs  (23 tests of this file)
//   apps/web/src/app/(authed)/products/page.js  (will use it in step 2b)
//   apps/api/src/services/productFilters.js  (the API side of the same words)
//   apps/api/src/services/productCounts.service.js  (where the pill numbers come from)
//   apps/web/src/lib/productsOverview.js  (Week 30 Day 5: the four overview cards; built on pillsFor and anchorHref from here)
//   apps/web/src/lib/productAttention.js  (Week 30 Day 5: the warning strip on each card; reads what rowView returns)
//
// WHY THIS FILE EXISTS
//   The owner's Products page now has filter pills with numbers, a search, a "Needs your attention" box and
//   rows with switches. This file holds every RULE behind that screen as plain functions: reading the
//   address, building the API query, working out the pills, the attention lines and the words in each row.
//   The components only draw what this file decides.
//
// WHY IMPORTANT
//   If these rules were written inside the components they could not be tested without a browser, and the page
//   and the pills could drift apart. Here they are checked in milliseconds by tests/productsView.test.mjs.
//
// DANGER
//   1. The filter words must match the API's lists (apps/api/src/services/productFilters.js). A word the API does
//      not know is a 400 error page for the owner. The page ignores unknown words instead of sending them.
//   2. visibilityBody(false) must save 'draft', never 'archived' or a delete: switching off has to be easy to undo.
//   3. rowView must never call a product that was never counted "Sold out": buyers would stop seeing it.
//   4. Never build /products?... addresses by hand; always use productsHref/pillHref so the search and category are kept.
//
// WHAT IT SOLVES
//   Real life: the owner taps "Low stock (3)". The address becomes /products?stock=low, the API is asked for
//   exactly that, the pill is lit, and the empty list (if any) says why it is empty.
//
// SYSTEM DESIGN
//   Layer: lib (pure functions, no React, no network). Flow:
//     Browser address -> page.js -> parseProductsParams -> listQuery -> serverGet /products -> rows
//                                      -> pillsFor / attentionItems / rowView -> components draw them
//   In: Next.js searchParams, the API's summary counts and product rows. Out: plain objects and strings.
//   Must never: call the network, touch React or the clock. Depends on it: the Products page and its client
//   components (step 2b). If a shape changes here, those components change with it.
//   Scale: all work is on at most 20 rows (PAGE_SIZE), so 1 shop or 10,000 shops costs the same. Bad input
//   (a hand-typed address) is quietly ignored, never an error. Two requests at once: nothing is shared.
//
// SYSTEM DESIGN PRINCIPLE
//   Functional core, imperative shell: decisions live here (pure, tested), drawing and fetching live in the
//   components. Single source of truth: the pill list, the attention list and the row words are each written once.
//   DRY: addresses come from one writer (shopQuery). Defence in depth: unknown words are dropped here AND refused
//   by the API.
//
// RULES
//   1. No React, no fetch, no Date.now in this file. 2. Imports end in .js so node --test can load it.
//   3. Pill keys, words and params change in PILLS only. 4. Counts that did not load are null (no number shown),
//   never 0.
//
// WHY IT IS USED
//   The Products page and its toolbar, attention box and row components call it. Without it each component would
//   hold its own copy of the words and the rules.
//
// PRACTICAL EXAMPLE
//   parseProductsParams({ show:'hidden', q:' blouse ' }) -> { show:'hidden', q:'blouse', others null }.
//   pillsFor({ all:12, hidden:3, ... }, params) -> seven buttons, the "Hidden" one lit, each with its number and link.
//   rowView({ status:'draft', stock_total:null }) -> { visible:false, visibleWord:'Hidden', stock:{ word:'Stock not counted' }, canShare:false ... }.
//
// DECISIONS
//   - Hidden means draft or archived (one pill). The switch saves 'draft' when turned off, so it can be turned
//     on again; "archived" stays a separate, older idea.
//   - One pill is lit at a time. Rejected: combining pills; the owner's questions are single ("what is low?").
//   - Search is cut to 60 letters here instead of showing the API's 400 page.
//   - The marketplace help sentence says "when the marketplace opens" because the marketplace pages do not exist
//     yet (honest wording, no promise of a live feature).
//     UPDATED (Week 30 Day 3, marketplace data API): the marketplace API is live, so the sentence now says what
//     really decides whether the product shows: the product switch, Visible to buyers, a PHOTO (products without a
//     photo are not listed) and the SHOP switch in Shop profile. Four plain sentences, one per situation.
//   - Sorting is NOT here: the API pages by id, so a sort would only reorder one page. Add it with the API later.
//
// WHERE USED
//   apps/web/src/app/(authed)/products/page.js and the owner components built in step 2b (ProductsToolbar,
//   AttentionBox, ProductRow). Tests: tests/productsView.test.mjs.
//
// TRADEOFFS
//   + Everything testable and in one place. - The word lists are written twice (here and in the API); a test on each
//   side keeps them honest, and a shared package would be the next step if the lists grow.
//
// HOW TO USE
//     import { parseProductsParams, listQuery, pillsFor, attentionItems, rowView, emptyMessage } from '../lib/productsView.js';
//     const params = parseProductsParams(await searchParams);            // safe values or null
//     const { data, nextCursor } = await serverGetPage(`/products${listQuery(params)}`);
//     const counts = await serverGet('/products/summary');
//     const pills = pillsFor(counts, params);                            // draw as links, lit when .active
//     const lines = attentionItems(counts);                              // draw the box only when lines.length > 0
//     const view = rowView(data[0]);                                     // words and switches for one row
//   To add a pill: add one object to PILLS (and a test); the page, the counts and the links follow.
//
// REUSE IN FUTURE PROJECTS
//   (a) A salon booking app: filter pills for services ("Online", "Hidden", "Needs a staff member") with counts: copy
//   PILLS, parseProductsParams (rename the words) and pillsFor. (b) A farm produce marketplace: "In season",
//   "Sold out", "Not priced yet" the same way. Copy checklist: this file, shopParams.js (the address writer),
//   productsHref.js, the test file; first test to run: node --test tests/productsView.test.mjs.
//   Snippet for another project: const pills = pillsFor(counts, parseProductsParams(searchParams)).
//   Rahisisha-specific: the stock words, "marketplace", and PAGE_SIZE. General: the pill/params/href pattern.
//
// WHEN SOMETHING GOES WRONG
//   - A pill is never lit: the address has two filters mixed by hand (activePillKey returns null on purpose).
//   - The page shows an API error after tapping a pill: a word here is not in the API's list (compare SHOW_WORDS etc.
//     with apps/api/src/services/productFilters.js).
//   - Next page forgets the search: the page built the address by hand instead of productsHref.
//   - A pill shows no number: the summary call failed (counts is null); check GET /products/summary.
//
// =============================================================================
// EXPLAINED PIECE BY PIECE
//   oneOf          = THE DOORKEEPER: only words on the guest list get in, the rest become null.
//   parseProductsParams = READS THE ADDRESS BAR safely.
//   listQuery      = WRITES THE ORDER SLIP for the API (always a page of 20).
//   PILLS          = THE TABS on the filing cabinet, each with its count.
//   activePillKey / pillHref / pillsFor = WHICH TAB IS OPEN, WHERE EACH TAB GOES, and the finished tabs.
//   attentionItems = THE "NEEDS YOUR ATTENTION" NOTE: only real problems, worst first.
//   rowView        = THE WORDS ON ONE ROW: stock, visible, marketplace, share.
//   visibilityBody / marketplaceBody = WHAT TO SAVE when a switch is flipped.
//   emptyMessage   = WHY THE LIST IS EMPTY, in one sentence.
// =============================================================================


import { parseCategory, shopQuery } from './shopParams.js';
import { productsHref } from './productsHref.js';

// The words the API understands for each filter. They must match the API's lists
// (apps/api/src/services/productFilters.js). One list per filter, so a new word is one edit.
// Real life: the choices printed on the order slip, the same on the page and in the kitchen.
export const SHOW_WORDS = ['visible', 'hidden'];
export const MARKETPLACE_WORDS = ['yes', 'no'];
export const STOCK_WORDS = ['low', 'out', 'none'];

// The longest search the API accepts. We cut a longer one here instead of showing an error page.
export const MAX_SEARCH_LENGTH = 60;

// (Day 5) THE ORDER OF THE LIST. The API understands newest and oldest; newest is its default, so the address only
// carries ?sort=oldest. params.sort is therefore null (newest) or 'oldest'.
// Real life: the same pile of product cards, newest on top, or turned upside down.
export const SORT_CHOICES = [
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
];

// sortValue(params): the choice to show as selected in the box. Missing = newest.
export function sortValue(params) {
  return params && params.sort === 'oldest' ? 'oldest' : 'newest';
}

// sortFromWord(word): the word from the box -> what to keep in params. newest -> null (the default is not written).
export function sortFromWord(word) {
  return word === 'oldest' ? 'oldest' : null;
}

// How many products per page on the owner's list.
export const PAGE_SIZE = 20;

// A cursor is the id of the last product seen; it must look like a UUID, or it is ignored.
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// oneOf(value, allowed): the value if it is a string in the list, otherwise null.
// Real life: a doorman who lets in only names on the guest list.
function oneOf(value, allowed) {
  return typeof value === 'string' && allowed.includes(value) ? value : null;
}

// parseProductsParams(raw): the page's address (?show=...&q=...) -> safe values.
//   raw = what Next.js gives as searchParams (strings, arrays or nothing).
//   Returns { show, marketplace, stock, q, category, cursor }, each a valid value or null.
// Real life: a stranger typed ?show=banana in the address bar; we quietly ignore it.
export function parseProductsParams(raw = {}) {
  const text = typeof raw.q === 'string' ? raw.q.trim().slice(0, MAX_SEARCH_LENGTH) : '';
  return {
    show: oneOf(raw.show, SHOW_WORDS),
    marketplace: oneOf(raw.marketplace, MARKETPLACE_WORDS),
    stock: oneOf(raw.stock, STOCK_WORDS),
    q: text === '' ? null : text,
    category: parseCategory(raw.category),
    cursor: typeof raw.cursor === 'string' && UUID_PATTERN.test(raw.cursor) ? raw.cursor : null,
    // (Day 5) only 'oldest' is kept; newest is the default and stays null
    sort: sortFromWord(typeof raw.sort === 'string' ? raw.sort : null),
  };
}

// listQuery(params): the ?query text for GET /products. Same writer as the page address.
//   Always asks for PAGE_SIZE products.
export function listQuery(params) {
  return shopQuery({ ...params, limit: PAGE_SIZE });
}

// hasActiveFilters(params): did the owner narrow the list (a pill or a search)?
// The category is not counted: it has its own row of buttons.
export function hasActiveFilters(params) {
  return Boolean(params.show || params.marketplace || params.stock || params.q);
}

// ---------------------------------------------------------------------------
// THE PILLS: one row of buttons, each with a number
// ---------------------------------------------------------------------------

// PILLS: the buttons, in order. `params` is what choosing it sets; `countKey` is which number
// from GET /products/summary is printed on it.
// Real life: the tabs on the side of a filing cabinet, each with a count of papers inside.
export const PILLS = [
  { key: 'all',         label: 'All',                params: {},                      countKey: 'all' },
  { key: 'visible',     label: 'Visible to buyers',  params: { show: 'visible' },      countKey: 'visible' },
  { key: 'hidden',      label: 'Hidden',             params: { show: 'hidden' },       countKey: 'hidden' },
  { key: 'marketplace', label: 'On the marketplace', params: { marketplace: 'yes' },   countKey: 'marketplace' },
  { key: 'low',         label: 'Low stock',          params: { stock: 'low' },         countKey: 'low' },
  { key: 'out',         label: 'Sold out',           params: { stock: 'out' },         countKey: 'soldOut' },
  { key: 'none',        label: 'Not counted',        params: { stock: 'none' },        countKey: 'notCounted' },
];

// activePillKey(params): which pill is chosen right now, or null when the address mixes filters
// by hand (then no pill is lit, which is honest).
export function activePillKey(params) {
  const found = PILLS.find((pill) =>
    (pill.params.show ?? null) === params.show &&
    (pill.params.marketplace ?? null) === params.marketplace &&
    (pill.params.stock ?? null) === params.stock
  );
  return found ? found.key : null;
}

// pillHref(pill, params): where choosing this pill goes. Keeps the category and the search,
// drops the page (a new filter starts again from page one).
export function pillHref(pill, params) {
  return productsHref({ category: params.category, q: params.q, sort: params.sort, ...pill.params });
}

// countOf(counts, key): a number from the summary, or null if the summary did not load.
function countOf(counts, key) {
  const n = counts ? counts[key] : null;
  return Number.isInteger(n) ? n : null;
}

// pillsFor(counts, params): the finished buttons: { key, label, count, href, active }.
// count is null when the numbers could not be loaded (the page then shows no number).
export function pillsFor(counts, params) {
  const active = activePillKey(params);
  return PILLS.map((pill) => ({
    key: pill.key,
    label: pill.label,
    count: countOf(counts, pill.countKey),
    href: pillHref(pill, params),
    active: pill.key === active,
  }));
}

// ---------------------------------------------------------------------------
// "NEEDS YOUR ATTENTION": the short list at the top
// ---------------------------------------------------------------------------

// are(n, one, many): "1 product is" / "3 products are"
function plural(n, one, many) {
  return n === 1 ? one : many;
}

// ATTENTION: what each item says and where its button goes. Order = importance.
const ATTENTION = [
  { pill: 'out',    countKey: 'soldOut',    button: 'Show them',    text: (n) => `${n} ${plural(n, 'product is', 'products are')} sold out. Buyers see Sold out.` },
  { pill: 'low',    countKey: 'low',        button: 'Restock now',  text: (n) => `${n} ${plural(n, 'product is', 'products are')} running low.` },
  { pill: 'none',   countKey: 'notCounted', button: 'Count them',   text: (n) => `${n} ${plural(n, 'product has', 'products have')} no stock count yet.` },
  { pill: 'hidden', countKey: 'hidden',     button: 'Show hidden',  text: (n) => `${n} ${plural(n, 'product is', 'products are')} hidden from buyers.` },
];

// attentionItems(counts): the lines for the "Needs your attention" box; only counts above 0.
//   Returns [{ key, text, button, href }]. Empty means the box is not drawn.
export function attentionItems(counts) {
  const items = [];
  for (const a of ATTENTION) {
    const n = countOf(counts, a.countKey);
    if (n === null || n <= 0) continue;
    const pill = PILLS.find((p) => p.key === a.pill);
    items.push({ key: a.pill, text: a.text(n), button: a.button, href: productsHref({ ...pill.params }) });
  }
  return items;
}

// ---------------------------------------------------------------------------
// ONE ROW: the words and switches for a product
// ---------------------------------------------------------------------------

// rowView(product): everything a row needs to SAY, worked out once.
//   product = one item of GET /products (status, stock_total, stock_label, sizes_count,
//   list_in_marketplace).
//   stock.tone is one of 'ok' | 'low' | 'out' | 'none' (the component maps it to colours).
export function rowView(product) {
  const visible = product.status === 'active';
  const onMarketplace = Boolean(product.list_in_marketplace);

  // Stock words. total is null/undefined when the owner never counted.
  const total = product.stock_total;
  const choices = product.sizes_count > 1 ? ` in ${product.sizes_count} choices` : '';
  let stock;
  if (total === null || total === undefined) {
    stock = { word: 'Stock not counted', tone: 'none', detail: 'Count it so buyers see Sold out and you see what to restock.' };
  } else if (product.stock_label === 'sold_out') {
    stock = { word: 'Sold out', tone: 'out', detail: 'Nothing left.' };
  } else if (product.stock_label === 'low') {
    stock = { word: 'Low stock', tone: 'low', detail: `${total} in stock${choices}` };
  } else {
    stock = { word: 'In stock', tone: 'ok', detail: `${total} in stock${choices}` };
  }

  return {
    stock,
    visible,
    visibleWord: visible ? 'Visible to buyers' : product.status === 'archived' ? 'Archived' : 'Hidden',
    visibleHelp: visible ? 'Shown on your shop link.' : 'Only you can see it. Buyers cannot find it.',
    onMarketplace,
    marketplaceWord: onMarketplace ? 'On the marketplace' : 'Not on the marketplace',
    // Four situations, most basic first: switch off; hidden product; no photo; everything fine.
    // (A product needs a photo to be listed: an empty grey box would spoil the marketplace page.)
    marketplaceHelp: !onMarketplace
      ? 'Switch on to sell it on the marketplace. It needs a photo, and your shop must be switched on in Shop profile.'
      : !visible
        ? 'Saved, but a hidden product is not shown. Switch on Visible to buyers too.'
        : !product.image_url
          ? 'Add a photo. Products without a photo are not shown on the marketplace.'
          : 'Saved. It shows on the marketplace when your shop is switched on in Shop profile.',
    // A hidden product has no public page, so sharing its link would send buyers to nothing.
    canShare: visible,
    shareHelp: visible ? '' : 'Switch on Visible to buyers to share this product.',
  };
}

// visibilityBody(on): what to PATCH when the owner flips "Visible to buyers".
//   On = active. Off = draft (hidden, easy to bring back). Archived is a separate, older idea.
export function visibilityBody(on) {
  return { status: on ? 'active' : 'draft' };
}

// marketplaceBody(on): what to PATCH when the owner flips the marketplace switch.
export function marketplaceBody(on) {
  return { listInMarketplace: Boolean(on) };
}

// ---------------------------------------------------------------------------
// EMPTY LIST: the sentence to show when nothing matches
// ---------------------------------------------------------------------------

// emptyMessage(params): { title, message } for the empty state.
export function emptyMessage(params) {
  if (params.q) {
    return { title: 'No products match your search', message: 'Try fewer letters, or clear the search.' };
  }
  if (params.show || params.marketplace || params.stock) {
    return { title: 'Nothing here right now', message: 'Choose All to see every product.' };
  }
  if (params.category) {
    return {
      title: 'No products in this category',
      message: "Nothing here right now. Try All, or choose this category on a product's Edit page.",
    };
  }
  return { title: 'No products yet', message: 'Your products will appear here once you add them.' };
}

// =============================================================================
// ADDED IN PRODUCTS PAGE STEP 2c (Week 30 Day 3): WHERE THE PAGE LANDS AFTER A FILTER CLICK
// =============================================================================
// FILTERS_ANCHOR : the id of the block that holds the pills and the search on the Products page.
// anchorHref(href): adds "#products-filters" to an address. After the click the browser lands where the pills
//   and search are visible (not the very top, not down at the list). Real life: a "you are here" arrow on the
//   shop-floor map that points at the filter counter, not at the entrance.
//   anchorHref('/products?stock=low') -> '/products?stock=low#products-filters'
// Next page / Back to first page do NOT use it, so they still land at the top. Search does not use it either:
// it passes { scroll: false } so typing never moves the page.
export const FILTERS_ANCHOR = 'products-filters';
export function anchorHref(href) {
  return `${href}#${FILTERS_ANCHOR}`;
}
