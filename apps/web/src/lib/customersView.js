/**
 * FILE: apps/web/src/lib/customersView.js   (Week 31 Day 2, Customers page: the plain rules)
 *
 * RELATED FILES:
 *  - apps/web/docs/src/lib/customersView.md : the guide for this file.
 *  - apps/web/src/app/(authed)/customers/page.js : the list page (tiles, search, sort, table).
 *  - apps/web/src/app/(authed)/customers/[id]/page.js : the customer page (stats, orders, WhatsApp button).
 *  - apps/web/src/components/owner/CustomersToolbar.js, CustomerRow.js : the search/sort bar and one table row.
 *  - apps/web/src/lib/shopContacts.js : whatsappHref and prettyNumber (reused, not copied).
 *  - apps/web/src/lib/ownerOrdersView.js : statusTag (the same status words and colours as Orders).
 *  - apps/web/src/lib/format.js, deliveryMessage.js : formatKes, formatNairobiDate, shortOrderRef.
 *  - apps/api/src/services/customersParams.js : the API twin of the words and day limits (a test keeps them equal).
 *  - apps/api/src/services/customers.service.js : produces the numbers these rules turn into words.
 *  - apps/web/tests/customersView.test.mjs : the checks.
 *  - apps/web/src/lib/ownerShop.js : gives the pages the shop name and the shop link used in the message.
 *  - apps/web/src/components/owner/CustomerMessageBuilder.js : the editable message box on the customer page (calls customerMessage again when a box is ticked).
 *
 * WHY THIS FILE EXISTS: every sentence and decision of the Customers pages is a plain function here (address words, tiles, rows, the
 *      customer page, and the suggested WhatsApp message), so the pages stay thin and each rule is testable without a browser.
 * WHY IMPORTANT: this is where a number from the API becomes "Mercy has not ordered in 74 days" and where the message you send to a
 *      customer is written. A wrong rule here means a wrong person in Gone quiet or a wrong message going to a real customer.
 * DANGER: if the filter or sort words drift from the API a tile silently shows everyone. If the day limits drift, the tag on a row and the
 *      tile count disagree. The suggested message must never carry money (no amounts, no totals); it goes to a real person.
 * WHAT IT SOLVES: "Wanjiru Kamau | 0712 345 678 | 3 orders | KES 4,500.00 | 2 Dec 2026 | Repeat", and for Mercy (gone quiet) a ready
 *      message "Hi Mercy, it has been a while since your last order..." behind a Message on WhatsApp button.
 *
 * SYSTEM DESIGN: layer = lib (pure functional core). Flow: page -> customersApiPath -> API -> customersTiles / customersRows /
 *      customerPage / customerWhatsapp -> components. In: API answers and address words. Out: plain objects and sentences. Never
 *      React, fetch or the clock. 20 rows a page.
 * SYSTEM DESIGN PRINCIPLE: functional core / imperative shell, single source of truth (the words live here and in the API twin, kept equal by
 *      a test), DRY (whatsappHref, prettyNumber, statusTag, formatKes are reused), least privilege in the message (no money), defaults
 *      left out of addresses.
 * RULES: 0) four tiles are filters (they link, show an arrow and light when chosen; tapping the lit one goes back to All). 1) bad words become
 *      the defaults. 2) defaults are left out of the page address. 3) tiles show the whole shop's numbers whatever you search. 4) a
 *      customer who is gone quiet gets the "it has been a while" message, else a new one gets "thank you for your first order", else a
 *      repeat buyer gets "thank you for coming back", else a plain thank you. 5) no WhatsApp button when the phone is not a Kenyan number.
 * DECISIONS: (Week 31 Day 2, message builder) the message now starts with your shop name, can name the customer's last order (number, date, items)
 *      and can end with a link to your shop. Each of those is optional (a tick box on the customer page); with none of them the text is exactly the
 *      earlier plain message. No prices, ever. You can edit the text before opening WhatsApp, and again in WhatsApp. The day limits (30 and 60) are API constants copied here only to write the tile hints, and a test keeps them equal.
 * WHERE USED: the two pages and the row. TRADEOFFS: English only; one message per segment.
 *
 * HOW TO USE (worked example):
 *   const params = parseCustomersParams(await searchParams);
 *   const data = await serverGet(customersApiPath(params));
 *   const tiles = customersTiles(data.totals, params);  const rows = customersRows(data.items);
 *   // customer page:
 *   const view = customerPage(await serverGetOptional(customerApiPath(id)));  // view.whatsapp.href opens WhatsApp with the message
 * REUSE IN FUTURE PROJECTS: 1) Salon app: "clients who have not booked in 60 days" with a rebooking message. 2) Farm marketplace: "buyers who
 *      stopped ordering". Checklist: copy this file and its test; change the labels, the API path and the message words. Rahisisha-specific:
 *      KES, Nairobi dates, wa.me links for Kenyan numbers.
 * WHEN SOMETHING GOES WRONG: a tile does nothing -> words differ from the API (test 8). A customer has no WhatsApp button -> the phone is
 *      not 254XXXXXXXXX. A date looks a day off -> it should use formatNairobiDate (Nairobi time).
 *
 * EXPLAINED PIECE BY PIECE: constants, parseCustomersParams, customersHref and customersApiPath, customerApiPath, customersTiles,
 *      customersRows, customersEmpty, customerMessage, customerWhatsapp, customerPage.
 */

import { prettyNumber, whatsappHref } from './shopContacts.js';
import { statusTag } from './ownerOrdersView.js';
import { formatKes, formatNairobiDate } from './format.js';
import { shortOrderRef } from './deliveryMessage.js';

// PIECE 1: the words and numbers. Real life: the labelled drawers of the customer cabinet.
// The filter values are the API's words (a test keeps them equal). The first one is the default.
export const CUSTOMERS_PAGE_SIZE = 20;
export const CUSTOMERS_FILTERS = ['all', 'new', 'repeat', 'quiet'];
export const DEFAULT_CUSTOMERS_FILTER = CUSTOMERS_FILTERS[0];

// The sort choices for the dropdown: value = the API word, label = what you read.
export const CUSTOMERS_SORTS = [
  { value: 'spent', label: 'Most spent' },
  { value: 'orders', label: 'Most orders' },
  { value: 'recent', label: 'Latest order' },
  { value: 'name', label: 'Name A to Z' },
];
export const DEFAULT_CUSTOMERS_SORT = CUSTOMERS_SORTS[0].value;

// The day limits, used only to write the tile hints. The API holds the real rule; a test keeps these equal to it.
export const CUSTOMER_NEW_DAYS = 30;
export const CUSTOMER_QUIET_DAYS = 60;

// The table columns and the grid shared by the header bar and every row (they must be equal or numbers sit under the wrong titles).
export const CUSTOMERS_COLUMNS = [
  { key: 'customer', label: 'Customer' },
  { key: 'phone', label: 'Phone' },
  { key: 'orders', label: 'Orders', align: 'right' },
  { key: 'spent', label: 'Spent', align: 'right' },
  { key: 'last', label: 'Last order', align: 'right' },
  // (Week 31 Day 2, message builder) a sixth, untitled column: the WhatsApp button on each row.
  { key: 'action', label: '', align: 'right' },
  // (Week 31 Day 2, clickable rows) a seventh, untitled, narrow column: the orange arrow that says "this row opens".
  { key: 'go', label: '' },
];
export const CUSTOMERS_GRID = 'sm:grid sm:grid-cols-[minmax(0,1fr)_8rem_4rem_8rem_7rem_6.5rem_1.25rem] sm:items-center sm:gap-3';

// PIECE 2: parseCustomersParams. Address words -> safe values. Never throws.
// Real life: { filter: 'zzz', sort: '', page: 'abc' } -> { filter:'all', q:'', sort:'spent', page:1 }.
const first = (value) => (Array.isArray(value) ? value[0] : value);
const text = (value) => {
  const v = first(value);
  return typeof v === 'string' ? v.trim() : typeof v === 'number' ? String(v) : '';
};
export function parseCustomersParams(raw = {}) {
  const r = raw ?? {};
  const filter = text(r.filter);
  const sort = text(r.sort);
  const n = Number(text(r.page));
  return {
    filter: CUSTOMERS_FILTERS.includes(filter) ? filter : DEFAULT_CUSTOMERS_FILTER,
    q: text(r.q).slice(0, 60),
    sort: CUSTOMERS_SORTS.some((s) => s.value === sort) ? sort : DEFAULT_CUSTOMERS_SORT,
    page: Number.isInteger(n) && n >= 1 && n <= 1000 ? n : 1,
  };
}

// PIECE 3: addresses. query(params, withDefaults): the page address leaves defaults out; the API address always sends them.
function query(params, withDefaults) {
  const p = parseCustomersParams(params);
  const out = new URLSearchParams();
  if (withDefaults || p.filter !== DEFAULT_CUSTOMERS_FILTER) out.set('filter', p.filter);
  if (p.q) out.set('q', p.q);
  if (withDefaults || p.sort !== DEFAULT_CUSTOMERS_SORT) out.set('sort', p.sort);
  if (withDefaults || p.page > 1) out.set('page', String(p.page));
  return out.toString();
}
// Real life: { filter:'quiet', page:2 } -> '/customers?filter=quiet&page=2'.
export function customersHref(params = {}) {
  const q = query(params, false);
  return q ? `/customers?${q}` : '/customers';
}
// The API address (serverGet adds /v1).
export function customersApiPath(params = {}) {
  return `/customers?${query(params, true)}`;
}
// One customer: the id is encoded so a strange id can never change the address.
export function customerApiPath(id) {
  return `/customers/${encodeURIComponent(String(id ?? ''))}`;
}

// PIECE 4: customersTiles. Four tiles for the whole shop. The first three are filters (link + lit when chosen); tapping the lit one goes back to All.
export function customersTiles(totals = {}, params = {}) {
  const t = totals ?? {};
  const current = parseCustomersParams(params);
  const n = (v) => Number(v) || 0;
  const tile = (key, filter, label, value, hint) => {
    const active = current.filter === filter;
    // A tile keeps your search and sort but goes back to page 1.
    const href = customersHref({ ...current, filter: active ? DEFAULT_CUSTOMERS_FILTER : filter, page: 1 });
    return { key, label, value: String(value), hint, active, href };
  };
  return [
    tile('all', 'all', 'Customers', n(t.all), 'Paid at least once'),
    tile('new', 'new', 'New this month', n(t.new), `First order in the last ${CUSTOMER_NEW_DAYS} days`),
    tile('repeat', 'repeat', 'Repeat buyers', n(t.repeat), '2 or more orders'),
    tile('quiet', 'quiet', 'Gone quiet', n(t.quiet), `No order for ${CUSTOMER_QUIET_DAYS}+ days`),
  ];
}

// PIECE 5: small helpers. A name, and the small tags (the same TagPill tones the rest of the app uses).
const displayName = (c) => (c?.name && String(c.name).trim()) || prettyNumber(c?.phone) || 'Customer';
function tagsFor(flags = {}) {
  const tags = [];
  if (flags.isNew) tags.push({ text: 'New', tone: 'blue' });
  if (flags.isRepeat) tags.push({ text: 'Repeat', tone: 'green' });
  if (flags.isQuiet) tags.push({ text: 'Gone quiet', tone: 'amber' });
  return tags;
}

// customersRows(items): one display row per customer.
// (Week 31 Day 2, message builder) opts = { shopName, shopUrl }: with them each row also gets the WhatsApp link for its own message
// (shop name, last order, shop link). Without opts the rows are as before, with whatsappHref ''.
export function customersRows(items = [], opts = {}) {
  return (Array.isArray(items) ? items : []).map((c) => {
    const orders = Number(c?.orders) || 0;
    const wa = customerWhatsapp({ name: c?.name, phone: c?.phone }, c ?? {}, { ...(opts ?? {}), lastOrder: c?.lastOrder ?? null });
    return {
      whatsappHref: wa ? wa.href : '',
      key: String(c?.id ?? ''),
      name: displayName(c),
      phoneText: prettyNumber(c?.phone) || '-',
      ordersText: String(orders),
      spentText: formatKes(Number(c?.spentCents) || 0),
      lastText: c?.lastOrderAt ? formatNairobiDate(c.lastOrderAt) : '-',
      tags: tagsFor(c),
      href: `/customers/${encodeURIComponent(String(c?.id ?? ''))}`,
    };
  });
}

// PIECE 6: customersEmpty. The words when there is no row, depending on why.
export function customersEmpty(params, totals) {
  const p = parseCustomersParams(params);
  const everyone = Number(totals?.all) || 0;
  if (everyone === 0) {
    return { title: 'No customers yet', message: 'People appear here after their first paid order.' };
  }
  if (p.q) return { title: 'Nobody found', message: 'No customer matches that name or number. Try fewer letters.' };
  return { title: 'Nobody here', message: 'No customer fits this filter. Try All customers.' };
}

// PIECE 7: customerMessage(customer, stats, opts) -> the suggested WhatsApp message. Money is never written into it.
// opts (all optional): shopName, shopUrl, lastOrder { id, createdAt, items }, includeOrder (default true), includeLink (default true).
// With no opts the text is the plain message of the first version. Real life, all on:
//   "Hi Mercy, this is Zawadi Fashions. It has been a while since your order #3F9A1C on 28 Sep 2026 (Floral dress (M)) and we would love to see you again. We have new items in. See what is new: https://zawadi.rahisisha.com"
const ITEMS_MAX = 80;
function orderPhrase(lastOrder) {
  const ref = shortOrderRef(lastOrder?.id);
  if (!ref) return '';
  const when = lastOrder?.createdAt ? ` on ${formatNairobiDate(lastOrder.createdAt)}` : '';
  const raw = lastOrder?.items ? String(lastOrder.items) : '';
  const items = raw ? ` (${raw.length > ITEMS_MAX ? `${raw.slice(0, ITEMS_MAX - 3)}...` : raw})` : '';
  return `your order #${ref}${when}${items}`;
}
export function customerMessage(customer, stats = {}, opts = {}) {
  const o = opts ?? {};
  const firstName = (customer?.name && String(customer.name).trim().split(/\s+/)[0]) || 'there';
  const shopName = typeof o.shopName === 'string' ? o.shopName.trim() : '';
  const phrase = o.includeOrder === false || !o.lastOrder ? '' : orderPhrase(o.lastOrder);
  const link = o.includeLink === false || typeof o.shopUrl !== 'string' || !o.shopUrl.trim() ? '' : o.shopUrl.trim();
  const see = link ? ` See what is new: ${link}` : '';

  // core: the sentence about the customer (written starting in lower case; made a sentence when the shop name leads).
  // tail: what comes after it.
  let core;
  let tail;
  if (stats.isQuiet) {
    core = phrase ? `it has been a while since ${phrase} and we would love to see you again.` : 'it has been a while since your last order and we would love to see you again.';
    tail = ` We have new items in.${link ? see : ' Can I show you what is new?'}`;
  } else if (stats.isNew) {
    core = phrase ? `thank you for ${phrase}. I hope you are happy with it.` : 'thank you for your first order. I hope you are happy with it.';
    tail = ` Let me know if you need anything else.${see}`;
  } else if (stats.isRepeat) {
    core = phrase ? `thank you for coming back to us again. Your latest order was ${phrase.replace(/^your order /, '')}. We really appreciate you.` : 'thank you for coming back to us again. We really appreciate you.';
    tail = ` Let me know if there is anything you are looking for.${see}`;
  } else {
    core = phrase ? `thank you for ${phrase}.` : 'thank you for your order.';
    tail = ` Let me know if you need anything else.${see}`;
  }
  const lead = shopName ? `Hi ${firstName}, this is ${shopName}. ${core.charAt(0).toUpperCase()}${core.slice(1)}` : `Hi ${firstName}, ${core}`;
  return `${lead}${tail}`;
}

// PIECE 8: customerWhatsapp -> { href, number, message } or null when the phone is not a Kenyan WhatsApp number (whatsappHref gives '').
export function customerWhatsapp(customer, stats = {}, opts = {}) {
  const message = customerMessage(customer, stats, opts);
  const href = whatsappHref(customer?.phone, message);
  return href ? { href, number: prettyNumber(customer.phone), message } : null;
}

// lastPaidOrder(orders): the newest order that counts as a sale (paid, packed, sent, delivered), from the customer page's list (newest first). Unpaid and cancelled are skipped.
const COUNTED = ['paid', 'packed', 'sent', 'delivered'];
export function lastPaidOrder(orders = []) {
  const found = (Array.isArray(orders) ? orders : []).find((o) => COUNTED.includes(o?.status));
  return found ? { id: String(found.id), createdAt: found.createdAt ?? null, items: found.items ?? '' } : null;
}

// PIECE 9: customerPage(data) -> everything the customer page shows, or null when there is no customer.
// (Week 31 Day 2, message builder) shop = { name, url } from ownerShop(); it feeds the message and the builder.
export function customerPage(data, shop = {}) {
  const customer = data?.customer;
  if (!customer) return null;
  const stats = data.stats ?? {};
  const orders = Number(stats.orders) || 0;
  return {
    name: displayName(customer),
    phoneText: prettyNumber(customer.phone) || 'No phone number',
    sinceText: customer.since ? `Customer since ${formatNairobiDate(customer.since)}` : '',
    tags: tagsFor(stats),
    tiles: [
      { key: 'orders', label: 'Orders', value: String(orders), hint: 'Paid orders' },
      { key: 'spent', label: 'Spent', value: formatKes(Number(stats.spentCents) || 0), hint: 'Paid orders only' },
      { key: 'first', label: 'First order', value: stats.firstOrderAt ? formatNairobiDate(stats.firstOrderAt) : '-', hint: '' },
      { key: 'last', label: 'Last order', value: stats.lastOrderAt ? formatNairobiDate(stats.lastOrderAt) : '-', hint: '' },
    ],
    whatsapp: customerWhatsapp(customer, stats, { shopName: shop?.name, shopUrl: shop?.url, lastOrder: lastPaidOrder(data.orders) }),
    // What the editable message box needs (plain data, so the client component can rebuild the text when a box is ticked). null = no usable phone.
    builder: customerWhatsapp(customer, stats) ? {
      phone: customer.phone,
      name: customer.name ?? null,
      stats: { isNew: Boolean(stats.isNew), isRepeat: Boolean(stats.isRepeat), isQuiet: Boolean(stats.isQuiet) },
      lastOrder: lastPaidOrder(data.orders),
      shopName: shop?.name ?? '',
      shopUrl: shop?.url ?? '',
    } : null,
    orders: (Array.isArray(data.orders) ? data.orders : []).map((o) => ({
      key: String(o?.id ?? ''),
      href: `/orders/${encodeURIComponent(String(o?.id ?? ''))}`,
      ref: shortOrderRef(o?.id),
      whenText: o?.createdAt ? formatNairobiDate(o.createdAt) : '',
      amountText: formatKes(Number(o?.totalCents) || 0),
      itemsText: o?.items ? String(o.items) : '',
      tag: statusTag(o?.status),
    })),
  };
}
