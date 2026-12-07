# salesView.js: the words and shapes for the Overview and Sales pages

**FILE:** `apps/web/src/lib/salesView.js`   **Added in:** Week 30 Day 5 (Overview and Sales)

**RELATED FILES**
- [salesView.js](../../../src/lib/salesView.js) (the code itself)
- [salesView.test.mjs](../../../tests/salesView.test.mjs) (tests) and its guide [salesView.test.md](../../tests/salesView.test.md)
- [dashboard/page.js](../../../src/app/%28authed%29/dashboard/page.js) (Overview page) and [sales/page.js](../../../src/app/%28authed%29/sales/page.js) (Sales page)
- [SalesBars.js](../../../src/components/owner/SalesBars.js), [BestSellers.js](../../../src/components/owner/BestSellers.js), [StatCard.js](../../../src/components/owner/StatCard.js) (draw what these rules produce)
- [productsHref.js](../../../src/lib/productsHref.js) (links from "What to do")
- API side: `apps/api/src/services/salesPeriods.js` and `salesStats.service.js`

## 1. WHY THIS FILE EXISTS
The Overview and the Sales page show the same kinds of things: money, "more than yesterday", bars, best day, customers. The words and the maths live here once, in plain functions with no React, so the pages only draw.

## 2. WHY IMPORTANT
Money and percentages. A wrong sign ("+12%" when sales fell) misleads the owner; a divide by zero crashes the page. Every function copes with zero and missing numbers.

## 3. DANGER
- Weekdays worked out with the browser's time zone would move a bar one day. We use `Date.UTC` from the API's `YYYY-MM-DD` word.
- Showing "KES NaN" if the API leaves a field out. `kes()` and the compare functions treat a missing number as 0.
- A bad `?period=` word must never produce an error page; it becomes Last 7 days.

## 4. WHAT IT SOLVES
Amina sold KES 8,450 today and KES 6,350 yesterday. The card says "+KES 2,100 more than yesterday" in green. On a quiet Monday it says "No sales yet today", not "+0%".

## 5. SYSTEM DESIGN
Layer: lib (functional core, no React, no network, no clock).
```
Owner browser -> page.js -> serverGet -> API (/v1/sales, /v1/dashboard) -> Postgres
                              |
                              v
                    salesView.js (words, bars)   <- YOU ARE HERE
                              |
                              v
                 StatCard / SalesBars / BestSellers draw it
```
In: cents (whole numbers) and Nairobi day words from the API. Out: ready words, tones and bar heights. Never: fetch, read the clock, or round money before display. 1 shop or 10,000 shops makes no difference: it only works on one answer at a time.

## 6. SYSTEM DESIGN PRINCIPLE
Functional core / imperative shell; DRY (both pages share it); single source of truth for the four period words on the web (the API has its own copy in `salesPeriods.js` and checks again: defence in depth).

## 7. RULES
1. Money stays in cents until `kes()`.
2. Days are the API's Nairobi day words.
3. A bad period word becomes `7d`.
4. No sales means calm words, never `+0%` or `NaN`.
5. The default tab's address is plain `/sales`.

## 8. PRACTICAL EXAMPLE
`percentVersusBefore('7d', 780000, 600000)` gives `{ text: '+30% compared with the 7 days before', tone: 'up' }`.

## 9. DECISIONS
- Compare in cents then round the percentage once (not per-day).
- Stub bars of 3% for empty days so a quiet week still looks like a row of bars.
- Labels on every 5th bar for long periods so they do not crowd on a phone.

## 10. WHERE USED
The Overview page (today card, week bars, customers, messages, orders waiting) and the Sales page (tabs, total, compare, bars, best day, What to do).

## 11. TRADEOFFS
+ One place to change a sentence. - A new tab needs `PERIOD_TABS` here AND the API's `salesPeriods.js` (the isolation of the two is deliberate; the API test catches a mismatch).

## 12. HOW TO USE
```js
import { kes, moreThanYesterday, barView, bestDay, parseSalesParams, salesHref } from '../../lib/salesView.js';
kes(845000);                          // 'KES 8,450'
moreThanYesterday(845000, 635000);    // { text: '+KES 2,100 more than yesterday', tone: 'up' }
barView(days);                        // [{ label:'Mon', heightPct:100, ... }, ...]
salesHref('30d');                     // '/sales?period=30d'
```

## 13. REUSE IN FUTURE PROJECTS
- Salon booking app: "Bookings today, +3 more than yesterday". Copy the file, rename `kes` to your currency, keep `barView`, `bestDay`, `moreThanYesterday`.
- School fee tracker: "Fees collected this term" with tabs Today / This week / This term. Change `PERIOD_TABS` and `BEFORE_WORDS`.
- Specific to Rahisisha: KES, Nairobi days, "orders waiting to pack". General: the compare, bar and best-day maths.
- Copy checklist: the file, its test, `productsHref.js` (or delete `adviceItems`), then run `node --test tests/salesView.test.mjs`.

## 14. WHEN SOMETHING GOES WRONG
| Symptom | Likely cause | Where to look |
| --- | --- | --- |
| All bars equal stubs | every day is 0 sales, or API sent `salesCents` as text | `barView`, the API answer |
| Weekday one day out | day word parsed with local time | `weekdayIndex` must use `Date.UTC` |
| "KES NaN" | missing field from API | `kes()` guards non-numbers; check the API |
| Tab does nothing | `salesHref` and `PERIOD_TABS` disagree | top of the file |

## 15. LINE BY LINE
```js
export const PERIOD_TABS = [{ value: 'today', label: 'Today' }, ...];
```
The four tabs in order. `value` is what goes in the address and to the API; `label` is what the owner reads.
```js
export function parseSalesParams(raw = {}) { ... }
```
Takes the address words. If `period` is a string that matches a tab it is kept, else `7d`. Real life: someone types `?period=year` by hand and still sees a page.
```js
export function salesHref(period) { return period === DEFAULT_PERIOD ? '/sales' : `/sales?period=${period}`; }
```
The address of a tab; the default stays short and bookmarkable.
```js
const whole = n % 100 === 0;  ... toLocaleString('en-KE', { minimumFractionDigits: whole ? 0 : 2 ... })
```
`kes`: whole shillings drop the `.00` (`KES 8,450`); odd cents keep two digits (`KES 8,450.50`). Non-numbers become 0.
```js
const diff = today - yesterday;
```
`moreThanYesterday`: both zero gives "No sales yet today"; positive gives "+KES x more"; negative "KES x less"; equal "Same as yesterday". Tone `up`/`down`/`flat` picks the colour on the card.
```js
const pct = Math.round(((current - previous) / previous) * 100);
```
`percentVersusBefore`: previous 0 is handled first (no divide by zero) with "No sales in <before> to compare". `BEFORE_WORDS` names the earlier period for each tab.
```js
return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
```
`weekdayIndex`: 0 is Sunday. UTC on both sides so the visitor's time zone cannot shift it.
```js
const max = days.reduce((m, d) => Math.max(m, d.salesCents || 0), 0);
```
`barView`: finds the best day; each bar is its share of that (minimum 8% if it sold, 3% if not). `short` (7 days or fewer) labels by weekday and the last bar "Today"; longer lists use day of month, with a label on every 5th bar and the last.
```js
if ((d.salesCents || 0) > 0 && (best === null || d.salesCents > best.salesCents)) best = d;
```
`bestDay`: the first biggest day; returns `{ name:'Thursday', salesCents }` or `null` when nothing sold.
```js
return { value: `+${fresh}`, note: 'new this week', hint: `${total} in total, ${again} bought again` };
```
`customersView`: total 0 gives a gentle "appear after their first paid order".
`waitingOrdersHint` and `waitingRepliesHint` give the one-sentence hints (singular and plural handled).
`adviceItems`: one line per thing that needs the owner (sold out, running low, not sold in 30 days) with a button linking to the Products list filtered with `productsHref`; an empty list means the box is not drawn.

## 16. IF YOU ONLY READ THIS PART
Pure words and maths for the Overview and Sales pages. Add a tab here and in the API. All money is cents until `kes()`. Test: `node --test tests/salesView.test.mjs`.

## UPDATE (Week 30 Day 5, Selling slowly)
New function slowSellersView(items): turns the API's slowSellers [{ id, name, sold }] into rows { id, name, href, soldText, isZero }. href is /products/<id>/edit so each row opens that product. A missing sold number is 0, never NaN. Also: the What to do line for products not sold in 30 days now has the button See the list and the link #selling-slowly (the Selling slowly card on the same page); before it was See products linking to /products. Nothing else changed.

## UPDATE (Week 30 Day 5, Selling slowly)
New function slowSellersView(items): turns the API's slowSellers [{ id, name, sold }] into rows { id, name, href, soldText, isZero }. href is the Products list searched for the product's name (productsHref with q), so the owner lands where the product is listed and can act from there. A missing sold number is 0, never NaN. New function bestSellerHref(name): the same kind of link for a best seller (best sellers are counted by the name saved on the order, so the name is what we search for; a product renamed or deleted since may show an empty search). Also: the What to do line for products not sold in 30 days now has the button See the list and the link #selling-slowly (the Selling slowly card on the same page); before it was See products linking to /products. Nothing else changed.

---

## UPDATE (Week 31 Day 1, Sales page)
*Added.* `PERIOD_TABS` has a fifth tab, All time (`all`). `percentVersusBefore('all', ...)` says "Since your first sale" (or "No sales yet"), because nothing exists before it to compare with. The table and Profit tile rules are in [salesProductsView.md](salesProductsView.md).
