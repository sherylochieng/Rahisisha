/**
 * FILE: apps/web/src/lib/salesView.js
 *
 * UPDATE (Week 31 Day 1, Sales page): PERIOD_TABS gained a fifth tab, 'All time' ('all'), and percentVersusBefore says
 *      'Since your first sale' for it (nothing exists before it to compare with). The table and Profit tile rules live in the new
 *      apps/web/src/lib/salesProductsView.js. Added, nothing removed.
 *
 * RELATED FILES:
 *   - apps/web/docs/src/lib/salesView.md                         (this file's guide)
 *   - apps/web/src/app/(authed)/dashboard/page.js                (the Overview page: today card, week bars, customers, messages)
 *   - apps/web/src/app/(authed)/sales/page.js                    (the Sales page: tabs, totals, bars, best sellers, What to do)
 *   - apps/web/src/components/owner/SalesBars.js                 (draws the bars from barView)
 *   - apps/web/src/components/owner/BestSellers.js, StatCard.js  (small cards fed by these rules)
 *   - apps/web/src/lib/productsHref.js                           (links from the What to do box to the Products list)
 *   - apps/api/src/services/salesPeriods.js                      (the API side of the four period words)
 *   - apps/web/tests/salesView.test.mjs                          (tests)
 *
 * WHY THIS FILE EXISTS: the Overview and Sales pages show the same kinds of numbers (money, "more than yesterday", bars, best
 *   day, customers). The words and the maths live here once, in plain functions, so the pages only draw.
 * WHY IMPORTANT / DANGER: money and percentages. A wrong sign ("+12%" when sales fell) or a divide by zero would mislead the
 *   owner or crash the page. Every function handles zero and missing data.
 * WHAT IT SOLVES: Amina sells KES 8,450 today and KES 6,350 yesterday: the card says "+KES 2,100 more than yesterday".
 * SYSTEM DESIGN: lib layer, functional core (no React, no network). Flow:
 *   API (/v1/sales, /v1/dashboard) -> serverGet -> page.js -> salesView functions -> components draw the result.
 *   In: numbers in whole cents and YYYY-MM-DD day words from the API. Out: ready-to-show words and bar heights.
 *   Never: fetch data, read the clock, or round money to shillings before the last step (display only).
 * SYSTEM DESIGN PRINCIPLE: functional core / imperative shell, DRY, single source of truth for the four period words on the web.
 * RULES
 *   1. Money stays in cents until kes() turns it into words.
 *   2. Days are the API's Nairobi day words; weekdays are worked out from the word, never from the browser's time zone.
 *   3. A bad period word in the address becomes the default (7d); the page never shows an error for it.
 *   4. No sales means calm words ("No sales yet"), never "+0%" or "NaN".
 * HOW TO USE
 *   import { kes, moreThanYesterday, barView, parseSalesParams } from '../../lib/salesView.js';
 *   kes(845000) -> 'KES 8,450'      moreThanYesterday(845000, 635000) -> { text, tone: 'up' }
 * REUSE IN FUTURE PROJECTS: (a) a salon app shows "bookings today" with the same compare and bars helpers. (b) a school fee
 *   tracker shows "fees collected this term". Copy the file, change the period list and the currency word in kes().
 * WHEN SOMETHING GOES WRONG: bars all look empty = every day is zero or heights are not scaled (see barView); a weekday is
 *   one day out = the day word was parsed with the browser's time zone (it must use Date.UTC); "KES NaN" = a field is missing from the API answer.
 */

import { productsHref } from './productsHref.js';

// -----------------------------------------------------------------------------
// THE FOUR TABS
// -----------------------------------------------------------------------------

// PERIOD_TABS: the tabs on the Sales page, in order. The values are the API's period words.
// Real life: the four buttons above the numbers.
export const PERIOD_TABS = [
  { value: 'today', label: 'Today' },
  { value: '7d',    label: 'Last 7 days' },
  { value: '30d',   label: 'Last 30 days' },
  { value: 'month', label: 'This month' },
  // (Week 31 Day 1, Sales page) All time: every counted order since the first sale. Added at the end, the other four tabs are unchanged.
  { value: 'all',   label: 'All time' },
];

// The tab that is lit when the page opens with no choice.
export const DEFAULT_PERIOD = '7d';

// parseSalesParams(raw): reads the address (?period=...). A bad or repeated word is ignored and gives the default.
// Real life: someone edits the address by hand to ?period=year; the page still opens, on Last 7 days.
export function parseSalesParams(raw = {}) {
  const word = raw.period;
  const ok = typeof word === 'string' && PERIOD_TABS.some((t) => t.value === word);
  return { period: ok ? word : DEFAULT_PERIOD };
}

// salesHref(period): the address of one tab. The default tab is the plain /sales, so the normal address stays short.
export function salesHref(period) {
  return period === DEFAULT_PERIOD ? '/sales' : `/sales?period=${period}`;
}

// -----------------------------------------------------------------------------
// MONEY WORDS
// -----------------------------------------------------------------------------

// kes(cents): 845000 -> 'KES 8,450'. Whole shillings drop the '.00'; 845050 -> 'KES 8,450.50'.
// Real life: the number on a till display; nobody wants "KES 8,450.00" on a small card.
export function kes(cents) {
  const n = Number.isFinite(cents) ? cents : 0;
  const whole = n % 100 === 0;
  return 'KES ' + (n / 100).toLocaleString('en-KE', {
    minimumFractionDigits: whole ? 0 : 2,
    maximumFractionDigits: whole ? 0 : 2,
  });
}

// moreThanYesterday(todayCents, yesterdayCents): the small line under "Sales today".
//   Returns { text, tone } where tone is 'up', 'down' or 'flat' (the card colours the text).
// Real life: "+KES 2,100 more than yesterday".
export function moreThanYesterday(todayCents, yesterdayCents) {
  const today = Number.isFinite(todayCents) ? todayCents : 0;
  const yesterday = Number.isFinite(yesterdayCents) ? yesterdayCents : 0;
  const diff = today - yesterday;
  if (today === 0 && yesterday === 0) return { text: 'No sales yet today', tone: 'flat' };
  if (diff > 0) return { text: `+${kes(diff)} more than yesterday`, tone: 'up' };
  if (diff < 0) return { text: `${kes(-diff)} less than yesterday`, tone: 'down' };
  return { text: 'Same as yesterday', tone: 'flat' };
}

// BEFORE_WORDS: what to call "the period before" in each tab.
const BEFORE_WORDS = {
  today: 'yesterday',
  '7d': 'the 7 days before',
  '30d': 'the 30 days before',
  month: 'the same days before this month',
};

// percentVersusBefore(period, currentCents, previousCents): the small line under "Total sales" on the Sales page.
//   Returns { text, tone }. No division by zero: with nothing before, we say so instead of showing a percentage.
// Real life: "+12% compared with the 7 days before".
export function percentVersusBefore(period, currentCents, previousCents) {
  const current = Number.isFinite(currentCents) ? currentCents : 0;
  const previous = Number.isFinite(previousCents) ? previousCents : 0;
  // (Week 31 Day 1) All time has nothing before it to compare with: say what the number is instead.
  if (period === 'all') return { text: current === 0 ? 'No sales yet' : 'Since your first sale', tone: 'flat' };
  const before = BEFORE_WORDS[period] ?? BEFORE_WORDS[DEFAULT_PERIOD];
  if (current === 0 && previous === 0) return { text: 'No sales yet', tone: 'flat' };
  if (previous === 0) return { text: `No sales in ${before} to compare`, tone: 'flat' };
  const pct = Math.round(((current - previous) / previous) * 100);
  if (pct > 0) return { text: `+${pct}% compared with ${before}`, tone: 'up' };
  if (pct < 0) return { text: `${pct}% compared with ${before}`, tone: 'down' };
  return { text: `Same as ${before}`, tone: 'flat' };
}

// -----------------------------------------------------------------------------
// DAYS AND BARS
// -----------------------------------------------------------------------------

const WEEKDAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const WEEKDAYS_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

// weekdayIndex(day): 0 (Sunday) to 6 from a 'YYYY-MM-DD' word. Uses Date.UTC so the browser's time zone cannot move it.
// Real life: reading the weekday off a wall calendar, not off the visitor's watch.
function weekdayIndex(day) {
  const [y, m, d] = String(day).split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

// barView(days): the API's list of days -> what each bar needs.
//   Each item: { day, label, showLabel, heightPct, salesCents, orders, isLast }.
//   Heights are scaled to the best day (100%); a day with no sales still gets a tiny stub (3%) so the row looks like a row.
//   A list of 7 days or fewer is labelled by weekday ('Mon'), the last one 'Today'; a longer list by day of the month,
//   showing a label on every 5th bar and the last one so labels do not crowd.
// Real life: bars of a chart, tallest = best day.
export function barView(days = []) {
  const max = days.reduce((m, d) => Math.max(m, d.salesCents || 0), 0);
  const short = days.length <= 7;
  return days.map((d, i) => {
    const isLast = i === days.length - 1;
    const dayOfMonth = Number(String(d.day).slice(8, 10));
    return {
      day: d.day,
      label: short ? (isLast ? 'Today' : WEEKDAYS_SHORT[weekdayIndex(d.day)]) : String(dayOfMonth),
      showLabel: short || i % 5 === 0 || isLast,
      heightPct: max > 0 && d.salesCents > 0 ? Math.max(8, Math.round((d.salesCents / max) * 100)) : 3,
      salesCents: d.salesCents || 0,
      orders: d.orders || 0,
      isLast,
    };
  });
}

// bestDay(days): the day with the most sales, as { name:'Thursday', salesCents }; null when nothing sold.
// Real life: "Best day: Thursday, KES 8,450".
export function bestDay(days = []) {
  let best = null;
  for (const d of days) {
    if ((d.salesCents || 0) > 0 && (best === null || d.salesCents > best.salesCents)) best = d;
  }
  return best === null ? null : { name: WEEKDAYS_LONG[weekdayIndex(best.day)], salesCents: best.salesCents };
}

// -----------------------------------------------------------------------------
// SMALL SENTENCES FOR THE OVERVIEW CARDS
// -----------------------------------------------------------------------------

// customersView(c): the Customers card. Big value "+4" (new this week), a hint with the total and the ones who came back.
// Real life: "+4 new this week. 38 in total, 11 bought again".
export function customersView(c) {
  const total = c?.total ?? 0;
  const fresh = c?.newThisWeek ?? 0;
  const again = c?.boughtAgain ?? 0;
  if (total === 0) return { value: '0', note: 'new this week', hint: 'Customers appear here after their first paid order.' };
  return { value: `+${fresh}`, note: 'new this week', hint: `${total} in total, ${again} bought again` };
}

// waitingOrdersHint(n): under "Orders waiting for you".
export function waitingOrdersHint(n) {
  return n > 0 ? 'Paid. Pack them next.' : 'Nothing to pack right now.';
}

// waitingRepliesHint(n): the Messages card sentence.
export function waitingRepliesHint(n) {
  if (!n) return 'No one is waiting for a reply.';
  return n === 1 ? '1 buyer is waiting for a reply.' : `${n} buyers are waiting for a reply.`;
}

// adviceItems(attention): the What to do box on the Sales page: one line per thing that needs you, nothing when all is well.
//   attention = { low, soldOut, notSelling } from the API. Each item: { key, text, button, href }.
// Real life: the shop assistant's sticky notes: "2 sold out", "3 running low", "4 not selling".
export function adviceItems(attention) {
  const a = attention ?? {};
  const items = [];
  const plural = (n, one, many) => (n === 1 ? one : many);
  if (a.soldOut > 0) {
    items.push({ key: 'out', text: `${a.soldOut} ${plural(a.soldOut, 'product is', 'products are')} sold out.`, button: 'Restock', href: productsHref({ stock: 'out' }) });
  }
  if (a.low > 0) {
    items.push({ key: 'low', text: `${a.low} ${plural(a.low, 'product is', 'products are')} running low.`, button: 'Restock', href: productsHref({ stock: 'low' }) });
  }
  if (a.notSelling > 0) {
    // (Week 30 Day 5) the button now jumps to the Selling slowly list on the same page (#selling-slowly) instead of the plain
    // Products list, because that list shows WHICH products are slow. Before: button 'See products', href: productsHref().
    items.push({ key: 'slow', text: `${a.notSelling} ${plural(a.notSelling, 'product has', 'products have')} not sold in 30 days.`, button: 'See the list', href: '#selling-slowly' });
  }
  return items;
}

// -----------------------------------------------------------------------------
// SELLING SLOWLY (Week 30 Day 5)
// -----------------------------------------------------------------------------

// slowSellersView(items): the API's slowSellers [{ id, name, sold }] -> rows the card can draw.
//   Each row: { id, name, href, soldText, isZero }. href opens the Products list searched for that product's name, so the
//   owner lands where it is listed (stock, status, Edit button) and can act from there. soldText is "0 sold" or "2 sold"; isZero lets the card colour the nothing-sold ones.
// Real life: "Denim jacket, 0 sold" in red; tap it and you see Denim jacket in your Products list.
export function slowSellersView(items = []) {
  return (Array.isArray(items) ? items : []).map((p) => {
    const sold = Number.isFinite(p.sold) ? p.sold : 0;
    return { id: p.id, name: p.name, href: productsHref({ q: p.name }), soldText: `${sold} sold`, isZero: sold === 0 };
  });
}

// bestSellerHref(name): where tapping a best seller goes: the Products list searched for that product's name.
//   Best sellers are counted by the name saved on the order (not by a product id), so the name is what we can search for.
//   A product renamed or deleted since the sale may show an empty search; that is a fair price for needing no extra data.
// Real life: tap "Kitenge dress, 3 sold" and see Kitenge dress in your Products list.
export function bestSellerHref(name) {
  return productsHref({ q: name });
}
