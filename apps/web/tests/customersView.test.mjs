/**
 * FILE: apps/web/tests/customersView.test.mjs   (Week 31 Day 2, Customers page: the plain rules)
 *
 * RELATED FILES:
 *  - apps/web/docs/tests/customersView.test.md : the guide for this file.
 *  - apps/web/src/lib/customersView.js : the code under test.
 *  - apps/api/src/services/customersParams.js : the API twin that test 8 compares with.
 *
 * WHY THIS FILE EXISTS: proves every Customers rule without a browser.
 * HOW TO USE: node --test tests/customersView.test.mjs
 * WHEN A TEST FAILS: see the guide; tests 5 (message has no money) and 8 (words equal the API) matter most.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parseCustomersParams, customersHref, customersApiPath, customerApiPath, customersTiles, customersRows, customersEmpty,
  customerMessage, customerWhatsapp, customerPage, lastPaidOrder, CUSTOMERS_FILTERS, CUSTOMERS_SORTS, CUSTOMER_NEW_DAYS, CUSTOMER_QUIET_DAYS,
} from '../src/lib/customersView.js';

// REAL LIFE: a hand-edited address must never break the page.
test('1. the address words are safe', () => {
  assert.deepEqual(parseCustomersParams({}), { filter: 'all', q: '', sort: 'spent', page: 1 });
  assert.deepEqual(parseCustomersParams({ filter: 'zzz', sort: 'x', page: 'abc' }), { filter: 'all', q: '', sort: 'spent', page: 1 });
  assert.deepEqual(parseCustomersParams({ filter: ['quiet', 'new'], page: '3', q: ' wanj ' }), { filter: 'quiet', q: 'wanj', sort: 'spent', page: 3 });
  assert.equal(parseCustomersParams({ q: 'a'.repeat(200) }).q.length, 60);
  assert.equal(parseCustomersParams(null).page, 1);
});

// REAL LIFE: clean page links, and a full address for the API.
test('2. the page address leaves defaults out, the API address does not', () => {
  assert.equal(customersHref({}), '/customers');
  assert.equal(customersHref({ filter: 'quiet', page: 2 }), '/customers?filter=quiet&page=2');
  assert.equal(customersHref({ q: 'wanj', sort: 'name' }), '/customers?q=wanj&sort=name');
  assert.equal(customersApiPath({}), '/customers?filter=all&sort=spent&page=1');
  assert.equal(customerApiPath('a/b?c'), '/customers/a%2Fb%3Fc');
});

// REAL LIFE: the big numbers cover the whole shop, and tapping a lit tile goes back to everyone.
test('3. four filter tiles that light and toggle', () => {
  const tiles = customersTiles({ all: 4, new: 1, repeat: 2, quiet: 2 }, { filter: 'quiet', q: 'x', page: 3 });
  assert.deepEqual(tiles.map((t) => t.value), ['4', '1', '2', '2']);
  assert.deepEqual(tiles.map((t) => t.active), [false, false, false, true]);
  assert.equal(tiles[1].href, '/customers?filter=new&q=x');
  assert.equal(tiles[3].href, '/customers?q=x');
  assert.match(tiles[1].hint, /30/);
  assert.match(tiles[3].hint, /60/);
  assert.equal(customersTiles(undefined)[0].value, '0');
});

// REAL LIFE: a row shows the right words, and a nameless customer still has a name.
test('4. rows read well', () => {
  const [a, b] = customersRows([
    { id: 'u1', name: 'Wanjiru Kamau', phone: '254712345678', orders: 3, spentCents: 450000, lastOrderAt: '2026-12-05T10:00:00Z', isRepeat: true },
    { id: 'u2', name: null, phone: '254722198450', orders: 1, spentCents: 0, lastOrderAt: null, isNew: true, isQuiet: true },
  ]);
  assert.equal(a.name, 'Wanjiru Kamau');
  assert.equal(a.phoneText, '0712 345 678');
  assert.equal(a.spentText, 'KES 4,500.00');
  assert.equal(a.lastText, '5 Dec 2026');
  assert.deepEqual(a.tags, [{ text: 'Repeat', tone: 'green' }]);
  assert.equal(a.href, '/customers/u1');
  assert.equal(b.name, '0722 198 450');
  assert.equal(b.lastText, '-');
  assert.deepEqual(b.tags.map((t) => t.text), ['New', 'Gone quiet']);
  assert.deepEqual(customersRows(undefined), []);
});

// REAL LIFE: the message goes to a real person. It fits their situation and never carries money.
test('5. the suggested message fits the customer and has no money', () => {
  const c = { name: 'Mercy Atieno', phone: '254701886230' };
  assert.match(customerMessage(c, { isQuiet: true }), /^Hi Mercy, it has been a while/);
  assert.match(customerMessage(c, { isNew: true }), /first order/);
  assert.match(customerMessage(c, { isRepeat: true }), /coming back/);
  assert.match(customerMessage(c, {}), /thank you for your order/);
  assert.match(customerMessage(c, { isQuiet: true, isNew: true, isRepeat: true }), /it has been a while/);
  assert.match(customerMessage({ name: null }, {}), /^Hi there,/);
  for (const stats of [{ isQuiet: true }, { isNew: true }, { isRepeat: true }, {}]) {
    assert.doesNotMatch(customerMessage({ ...c, spentCents: 987654 }, { ...stats, spentCents: 987654 }), /KES|987654|\d{4}/);
  }
});

// REAL LIFE: no Kenyan number, no button (a broken button is worse than none).
test('6. the WhatsApp link is safe', () => {
  const w = customerWhatsapp({ name: 'Mercy', phone: '254701886230' }, { isQuiet: true });
  assert.ok(w.href.startsWith('https://wa.me/254701886230?text='));
  assert.equal(w.number, '0701 886 230');
  assert.equal(customerWhatsapp({ name: 'X', phone: '0701886230' }, {}), null);
  assert.equal(customerWhatsapp({ name: 'X', phone: 'abc' }, {}), null);
  assert.equal(customerWhatsapp(null, {}), null);
});

// REAL LIFE: the customer page shows their numbers, their orders and the button.
test('7. the customer page view', () => {
  const v = customerPage({
    customer: { id: 'u1', name: 'Mercy Atieno', phone: '254701886230', channel: 'whatsapp', since: '2026-09-01T08:00:00Z' },
    stats: { orders: 1, spentCents: 93000, firstOrderAt: '2026-09-28T08:00:00Z', lastOrderAt: '2026-09-28T08:00:00Z', isNew: false, isRepeat: false, isQuiet: true },
    orders: [{ id: 'abcdef12-0000-0000-0000-000000000000', status: 'delivered', totalCents: 93000, createdAt: '2026-09-28T08:00:00Z', items: 'Floral dress (M)' }],
  });
  assert.equal(v.name, 'Mercy Atieno');
  assert.equal(v.phoneText, '0701 886 230');
  assert.deepEqual(v.tags, [{ text: 'Gone quiet', tone: 'amber' }]);
  assert.deepEqual(v.tiles.map((t) => t.label), ['Orders', 'Spent', 'First order', 'Last order']);
  assert.equal(v.tiles[1].value, 'KES 930.00');
  assert.ok(v.whatsapp.href.startsWith('https://wa.me/254701886230'));
  assert.equal(v.orders[0].ref, 'ABCDEF');
  assert.equal(v.orders[0].href, '/orders/abcdef12-0000-0000-0000-000000000000');
  assert.equal(v.orders[0].tag.label, 'Delivered');
  assert.equal(customerPage(null), null);
  assert.equal(customerPage({}), null);
  assert.deepEqual(customerPage({ customer: { name: 'A', phone: 'x' }, stats: {} }).orders, []);
});

// REAL LIFE: if the web and API drift apart a tile silently shows everyone, or a tag and a tile disagree.
test('8. the words and day limits equal the API', async () => {
  const api = await import('../../api/src/services/customersParams.js');
  assert.deepEqual(CUSTOMERS_FILTERS, api.CUSTOMER_FILTERS);
  assert.deepEqual(CUSTOMERS_SORTS.map((s) => s.value), api.CUSTOMER_SORTS);
  assert.equal(CUSTOMER_NEW_DAYS, api.CUSTOMER_NEW_DAYS);
  assert.equal(CUSTOMER_QUIET_DAYS, api.CUSTOMER_QUIET_DAYS);
});

// REAL LIFE: the empty words say why there is nothing.
test('9. the empty words differ by reason', () => {
  assert.equal(customersEmpty({}, { all: 0 }).title, 'No customers yet');
  assert.equal(customersEmpty({ q: 'zz' }, { all: 5 }).title, 'Nobody found');
  assert.equal(customersEmpty({ filter: 'quiet' }, { all: 5 }).title, 'Nobody here');
});

// REAL LIFE: (message builder) the message names your shop, the last order and your link, and each part can be switched off.
const lo = { id: '3f9a1cab-0000-0000-0000-000000000000', createdAt: '2026-09-28T08:00:00Z', items: 'Floral dress (M)' };
const shop = { shopName: 'Zawadi Fashions', shopUrl: 'https://zawadi.rahisisha.com', lastOrder: lo };
test('10. the message can carry the shop name, the last order and the shop link', () => {
  const c = { name: 'Mercy Atieno' };
  const quiet = customerMessage(c, { isQuiet: true }, shop);
  assert.match(quiet, /^Hi Mercy, this is Zawadi Fashions\. It has been a while since your order #3F9A1C on 28 Sep/);
  assert.match(quiet, /\(Floral dress \(M\)\)/);
  assert.match(quiet, /See what is new: https:\/\/zawadi\.rahisisha\.com$/);
  assert.match(customerMessage(c, { isNew: true }, shop), /Thank you for your order #3F9A1C/);
  assert.match(customerMessage(c, { isRepeat: true }, shop), /Your latest order was #3F9A1C on 28 Sep/);
  assert.match(customerMessage(c, {}, shop), /^Hi Mercy, this is Zawadi Fashions\. Thank you for your order #3F9A1C/);
});

// REAL LIFE: untick the boxes and the parts disappear; with nothing extra the text is the plain one.
test('11. each part can be switched off, and money never appears', () => {
  const c = { name: 'Mercy Atieno' };
  const noOrder = customerMessage(c, { isQuiet: true }, { ...shop, includeOrder: false });
  assert.doesNotMatch(noOrder, /#3F9A1C/);
  assert.match(noOrder, /since your last order/);
  const noLink = customerMessage(c, { isQuiet: true }, { ...shop, includeLink: false });
  assert.doesNotMatch(noLink, /https:/);
  assert.match(noLink, /Can I show you what is new\?$/);
  const long = customerMessage(c, { isQuiet: true }, { lastOrder: { ...lo, items: 'x'.repeat(300) } });
  assert.ok(long.length < 400);
  for (const o of [shop, { ...shop, includeOrder: false }, {}]) assert.doesNotMatch(customerMessage({ ...c, spentCents: 987654 }, { isQuiet: true, spentCents: 987654 }, o), /KES|987654/);
  assert.equal(customerMessage(c, { isQuiet: true }, {}), customerMessage(c, { isQuiet: true }));
});

// REAL LIFE: every row has its own WhatsApp link, with its own customer's order in it.
test('12. rows carry their own WhatsApp link', () => {
  const [a, b] = customersRows([
    { id: 'u1', name: 'Mercy Atieno', phone: '254701886230', orders: 1, spentCents: 93000, isQuiet: true, lastOrder: lo },
    { id: 'u2', name: 'No Phone', phone: 'abc', orders: 1, spentCents: 1000 },
  ], { shopName: 'Zawadi Fashions', shopUrl: 'https://zawadi.rahisisha.com' });
  assert.ok(a.whatsappHref.startsWith('https://wa.me/254701886230?text='));
  assert.match(decodeURIComponent(a.whatsappHref), /this is Zawadi Fashions\. It has been a while since your order #3F9A1C/);
  assert.equal(b.whatsappHref, '');
  assert.equal(customersRows([{ id: 'u3', name: 'A', phone: '254712345678' }])[0].whatsappHref.startsWith('https://wa.me/254712345678'), true);
});

// REAL LIFE: the order named in the message must be a real sale, not an unpaid cart or a cancelled order.
test('13. the last order is the newest one that counts', () => {
  const orders = [
    { id: 'o3', status: 'created', createdAt: '2026-12-01T00:00:00Z', items: 'Cart' },
    { id: 'o2', status: 'cancelled', createdAt: '2026-11-01T00:00:00Z', items: 'Gone' },
    { id: 'o1', status: 'delivered', createdAt: '2026-10-01T00:00:00Z', items: 'Real' },
  ];
  assert.deepEqual(lastPaidOrder(orders), { id: 'o1', createdAt: '2026-10-01T00:00:00Z', items: 'Real' });
  assert.equal(lastPaidOrder([]), null);
  assert.equal(lastPaidOrder(undefined), null);
});

// REAL LIFE: the customer page hands the message box everything it needs, and nothing when there is no number.
test('14. the customer page gives the message builder its data', () => {
  const data = {
    customer: { id: 'u1', name: 'Mercy Atieno', phone: '254701886230', since: '2026-09-01T08:00:00Z' },
    stats: { orders: 1, spentCents: 93000, isQuiet: true },
    orders: [{ id: lo.id, status: 'delivered', totalCents: 93000, createdAt: lo.createdAt, items: lo.items }],
  };
  const v = customerPage(data, { name: 'Zawadi Fashions', url: 'https://zawadi.rahisisha.com' });
  assert.equal(v.builder.shopName, 'Zawadi Fashions');
  assert.equal(v.builder.shopUrl, 'https://zawadi.rahisisha.com');
  assert.equal(v.builder.lastOrder.id, lo.id);
  assert.deepEqual(v.builder.stats, { isNew: false, isRepeat: false, isQuiet: true });
  assert.match(decodeURIComponent(v.whatsapp.href), /this is Zawadi Fashions/);
  assert.equal(customerPage({ ...data, customer: { ...data.customer, phone: 'abc' } }, {}).builder, null);
  assert.equal(customerPage(data).builder.shopName, '');
});
