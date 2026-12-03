/**
 * FILE: apps/web/tests/salesView.test.mjs
 * RELATED FILES: apps/web/src/lib/salesView.js (code under test), apps/web/docs/tests/salesView.test.md (guide)
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PERIOD_TABS, DEFAULT_PERIOD, parseSalesParams, salesHref, kes, moreThanYesterday, percentVersusBefore,
  barView, bestDay, customersView, waitingOrdersHint, waitingRepliesHint, adviceItems, slowSellersView, bestSellerHref,
} from '../src/lib/salesView.js';

// REAL LIFE: the Sales page opens with no choice and must show Last 7 days, not an error.
test('1. no period in the address means Last 7 days; bad words are ignored', () => {
  assert.equal(parseSalesParams({}).period, '7d');
  assert.equal(parseSalesParams().period, '7d');
  assert.equal(parseSalesParams({ period: 'year' }).period, '7d');
  assert.equal(parseSalesParams({ period: ['today', '30d'] }).period, '7d');
  for (const t of PERIOD_TABS) assert.equal(parseSalesParams({ period: t.value }).period, t.value);
});

// REAL LIFE: the normal address stays short; other tabs are bookmarkable.
test('2. the default tab is plain /sales and the others carry the word', () => {
  assert.equal(DEFAULT_PERIOD, '7d');
  assert.equal(salesHref('7d'), '/sales');
  assert.equal(salesHref('today'), '/sales?period=today');
  assert.equal(salesHref('month'), '/sales?period=month');
});

// REAL LIFE: money on a small card: whole shillings have no .00.
test('3. kes drops .00 for whole shillings and keeps cents otherwise', () => {
  assert.equal(kes(845000), 'KES 8,450');
  assert.equal(kes(845050), 'KES 8,450.50');
  assert.equal(kes(0), 'KES 0');
  assert.equal(kes(undefined), 'KES 0');
});

// REAL LIFE: the Sales today card: more, less, same, or nothing yet.
test('4. moreThanYesterday says more, less, same or nothing yet', () => {
  assert.deepEqual(moreThanYesterday(845000, 635000), { text: '+KES 2,100 more than yesterday', tone: 'up' });
  assert.deepEqual(moreThanYesterday(100000, 150000), { text: 'KES 500 less than yesterday', tone: 'down' });
  assert.deepEqual(moreThanYesterday(100000, 100000), { text: 'Same as yesterday', tone: 'flat' });
  assert.deepEqual(moreThanYesterday(0, 0), { text: 'No sales yet today', tone: 'flat' });
  assert.equal(moreThanYesterday(undefined, undefined).tone, 'flat');
});

// REAL LIFE: the Total sales card must never show NaN or divide by zero.
test('5. percentVersusBefore handles up, down, same, no history and nothing', () => {
  assert.deepEqual(percentVersusBefore('7d', 112000, 100000), { text: '+12% compared with the 7 days before', tone: 'up' });
  assert.deepEqual(percentVersusBefore('today', 90000, 100000), { text: '-10% compared with yesterday', tone: 'down' });
  assert.deepEqual(percentVersusBefore('30d', 5000, 5000), { text: 'Same as the 30 days before', tone: 'flat' });
  assert.equal(percentVersusBefore('7d', 5000, 0).text, 'No sales in the 7 days before to compare');
  assert.deepEqual(percentVersusBefore('7d', 0, 0), { text: 'No sales yet', tone: 'flat' });
});

// REAL LIFE: the week bars: tallest is the best day, empty days still show a stub, the last bar says Today.
test('6. barView scales to the best day and labels a week by weekday', () => {
  const days = [
    { day: '2026-11-27', salesCents: 0, orders: 0 },
    { day: '2026-11-28', salesCents: 50000, orders: 1 },
    { day: '2026-11-29', salesCents: 100000, orders: 2 },
    { day: '2026-11-30', salesCents: 0, orders: 0 },
    { day: '2026-12-01', salesCents: 0, orders: 0 },
    { day: '2026-12-02', salesCents: 25000, orders: 1 },
    { day: '2026-12-03', salesCents: 100000, orders: 2 },
  ];
  const bars = barView(days);
  assert.equal(bars.length, 7);
  assert.equal(bars[0].label, 'Fri');
  assert.equal(bars[6].label, 'Today');
  assert.equal(bars[2].heightPct, 100);
  assert.equal(bars[1].heightPct, 50);
  assert.equal(bars[0].heightPct, 3);
  assert.ok(bars.every((b) => b.showLabel));
});

// REAL LIFE: a 30 day chart must not print 30 crowded labels.
test('7. barView on a long list labels the day of the month sparsely', () => {
  const days = Array.from({ length: 30 }, (_, i) => ({ day: `2026-11-${String(i + 1).padStart(2, '0')}`, salesCents: 1000, orders: 1 }));
  const bars = barView(days);
  assert.equal(bars[0].label, '1');
  assert.equal(bars[0].showLabel, true);
  assert.equal(bars[1].showLabel, false);
  assert.equal(bars[5].showLabel, true);
  assert.equal(bars[29].showLabel, true);
  assert.deepEqual(barView([]), []);
});

// REAL LIFE: "Best day: Thursday". 3 December 2026 is a Thursday; the browser's time zone must not change that.
test('8. bestDay names the weekday, and is null when nothing sold', () => {
  assert.deepEqual(bestDay([{ day: '2026-12-02', salesCents: 5, orders: 1 }, { day: '2026-12-03', salesCents: 9, orders: 1 }]), { name: 'Thursday', salesCents: 9 });
  assert.equal(bestDay([{ day: '2026-12-03', salesCents: 0, orders: 0 }]), null);
  assert.equal(bestDay(), null);
});

// REAL LIFE: the Customers card for a new shop, and for a busy one.
test('9. customersView explains an empty shop and a busy one', () => {
  assert.equal(customersView({ total: 0, newThisWeek: 0, boughtAgain: 0 }).value, '0');
  assert.deepEqual(customersView({ total: 38, newThisWeek: 4, boughtAgain: 11 }), { value: '+4', note: 'new this week', hint: '38 in total, 11 bought again' });
  assert.equal(customersView(undefined).value, '0');
});

// REAL LIFE: the sentences under Orders waiting and Messages.
test('10. waiting sentences are calm at zero and singular at one', () => {
  assert.equal(waitingOrdersHint(0), 'Nothing to pack right now.');
  assert.equal(waitingOrdersHint(2), 'Paid. Pack them next.');
  assert.equal(waitingRepliesHint(0), 'No one is waiting for a reply.');
  assert.equal(waitingRepliesHint(1), '1 buyer is waiting for a reply.');
  assert.equal(waitingRepliesHint(3), '3 buyers are waiting for a reply.');
});

// REAL LIFE: the What to do box: one note per thing that needs you; nothing when all is well; buttons go to the right list.
test('11. adviceItems lists only what needs the owner, with links to the Products list', () => {
  assert.deepEqual(adviceItems({ low: 0, soldOut: 0, notSelling: 0 }), []);
  assert.deepEqual(adviceItems(undefined), []);
  const items = adviceItems({ low: 3, soldOut: 1, notSelling: 4 });
  assert.deepEqual(items.map((i) => i.key), ['out', 'low', 'slow']);
  assert.equal(items[0].text, '1 product is sold out.');
  assert.equal(items[1].text, '3 products are running low.');
  assert.equal(items[0].href, '/products?stock=out');
  assert.equal(items[1].href, '/products?stock=low');
  // (Week 30 Day 5) the slow line now jumps to the Selling slowly list on the Sales page.
  assert.equal(items[2].href, '#selling-slowly');
  assert.equal(items[2].button, 'See the list');
});

// REAL LIFE (Selling slowly): each row opens the Products list searched for that product; "0 sold" is flagged so the card can colour it red.
test('12. slowSellersView links each product to the Products list searched for its name and flags the ones with no sales', () => {
  const rows = slowSellersView([{ id: 'p1', name: 'Denim jacket', sold: 0 }, { id: 'p2', name: 'Socks', sold: 1 }]);
  assert.deepEqual(rows[0], { id: 'p1', name: 'Denim jacket', href: '/products?q=Denim+jacket', soldText: '0 sold', isZero: true });
  assert.equal(rows[1].soldText, '1 sold');
  assert.equal(rows[1].isZero, false);
  assert.deepEqual(slowSellersView(undefined), []);
  assert.equal(slowSellersView([{ id: 'p3', name: 'X' }])[0].soldText, '0 sold'); // a missing number is 0, never NaN
});

// REAL LIFE: tapping a best seller shows that product in the Products list; odd characters in a name cannot break the address.
test('13. bestSellerHref searches the Products list for the product name', () => {
  assert.equal(bestSellerHref('Kitenge dress'), '/products?q=Kitenge+dress');
  assert.equal(bestSellerHref('A&B dress'), '/products?q=A%26B+dress');
});
