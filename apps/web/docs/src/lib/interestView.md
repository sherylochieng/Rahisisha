# interestView.js

**FILE: apps/web/src/lib/interestView.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [src/lib/interestView.js](../../../src/lib/interestView.js) : the code itself.
- [apps/web/docs/src/lib/interestView.md](interestView.md) : .. the guide for this file
- [apps/web/tests/interestView.test.mjs](../../../tests/interestView.test.mjs) : .. tests every rule here
- [apps/web/src/app/(authed)/reports/interest/page.js](../../../src/app/%28authed%29/reports/interest/page.js) : .. the report page that draws this
- [apps/web/src/app/(authed)/dashboard/page.js](../../../src/app/%28authed%29/dashboard/page.js) : .. the Overview row of four small tiles
- [apps/web/src/lib/reportsView.js](../../../src/lib/reportsView.js) : .. rangeLine, barPercent-style helpers, period parsing (reused, not copied)
- [apps/web/src/lib/format.js](../../../src/lib/format.js) : .. formatNairobiDay
- [apps/api/src/services/interestReport.service.js](../../../../api/src/services/interestReport.service.js) : .. makes the numbers this file turns into words

## WHY THIS FILE EXISTS

The API sends raw numbers (visits 120, whatsappTaps 14 ...). The owner needs words and a simple picture: four tiles, a line saying how many of every 100 visitors contacted you, a table by day and a list of products people ask about. This file does that translation and nothing else.

## WHY IMPORTANT

It keeps the arithmetic in one tested place. A wrong percentage here would tell the owner her shop is doing better or worse than it is.

## DANGER

Dividing by zero visits would show NaN% on the page. Percentages over 100 (more taps than visits, which happens because one visitor can tap twice) would look broken; both are capped. If the API shape changes and this file is not updated the page shows zeros.

## WHAT IT SOLVES

Real life: 200 visits, 18 WhatsApp taps, 12 calls, 9 orders -> 'Out of every 100 visitors: 15 contacted you, 5 ordered.'

## SYSTEM DESIGN PRINCIPLE

Functional core, thin page. Defensive parsing (any bad input becomes zeros). DRY: reuses rangeLine and formatNairobiDay instead of rewriting them.

## SYSTEM DESIGN

Layer: lib (pure functions, no network, no React).
  Flow: API -> serverGet -> [interestView] -> page.js -> shared ReportTiles / SectionCard / ReportBarRows.
  In: the API data object, possibly missing or damaged. Out: { empty, rangeText, tiles, funnel, dayRows, topRows }. Never throws.
  Scaling: up to 92 day rows and 5 product rows, trivial.

## RULES

- Visitors of 0 means no funnel (never divide by zero).
  - Funnel percents are whole numbers capped at 100.
  - Day rows keep the API order (newest first).
  - Top products show taps first, views second.
  - 'taps' and 'visits' use singular when the number is 1.

## WHY IT IS USED

The report page and the Overview row both need the same four tiles; one function means they can never disagree.

## PRACTICAL EXAMPLE

interestReportView({ totals:{visits:200,whatsappTaps:18,callTaps:12,productViews:60,orders:9}, byDay:[], topProducts:[] }).funnel -> [{label:'Contacted you', percent:15}, {label:'Ordered', percent:5}]

## DECISIONS

Funnel as 'out of every 100 visitors' instead of a chart: a shop owner reads it at a glance. Orders in the funnel are real checkouts, not taps.

## WHERE USED

reports/interest/page.js and dashboard/page.js.

## TRADEOFFS

Visits are a rough count (one per phone per day), so percentages are guides, not accounting.

## HOW TO USE

const view = interestReportView(await serverGet('/reports/interest?period=month')); <ReportTiles tiles={view.tiles} />

## REUSE IN FUTURE PROJECTS

1. Salon app: tiles Visits, Book taps, Calls, Bookings; same funnel.
  2. Farm marketplace: Visits, Call taps, Orders per buyer group.
  Copy checklist: this file, its test, the page; rename the four labels. Rahisisha-specific: WhatsApp and Calls wording. First test: node --test tests/interestView.test.mjs.

## WHEN SOMETHING GOES WRONG

Symptom: page shows all zeros. Cause: API older than this release or migration 046 not run. Where: open /v1/reports/interest in the Network tab. Fix: run the migration, redeploy the API.
  Symptom: funnel missing. Cause: zero visits (nothing counted yet). Fix: wait for visits.

## EXPLAINED PIECE BY PIECE

plural makes '1 tap' or '5 taps'. count reads a safe whole number. outOf100 makes a capped percent. tiles builds four boxes. funnel builds the two sentences. dayRows and topRows build the lists for ReportBarRows. interestOverviewTiles reuses the tiles for Overview.

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import { formatNairobiDay } from './format.js';
import { rangeLine } from './reportsView.js';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
```

plural(n, one, many) -> "1 tap" or "5 taps".

```js
const count = (value) => (Number.isInteger(value) && value > 0 ? value : 0);
```

count(value) -> a safe whole number. Anything that is not a whole number (missing, text, negative) becomes 0. Real life: an older API that does not send callTaps gives undefined -> 0.

```js
export function outOf100(part, whole) {
  if (!Number.isFinite(whole) || whole <= 0) return null;
  const p = Number.isFinite(part) && part > 0 ? part : 0;
  return Math.min(100, Math.round((p / whole) * 100));
}
```

outOf100(part, whole) -> a whole number from 0 to 100, or null when whole is 0 (nobody visited, so no percentage). Real life: 18 + 12 contacts out of 200 visits -> 15.

```js
function share(n, biggest) {
  if (n <= 0 || biggest <= 0) return 0;
  return Math.max(3, Math.min(100, Math.round((n / biggest) * 100)));
}
```

share(n, biggest) -> 0 to 100 for the little bar, at least 3 when n is above 0 so a small row still shows a sliver.

```js
function readTotals(data) {
  const t = data && typeof data === 'object' && data.totals && typeof data.totals === 'object' ? data.totals : {};
  return {
    visits: count(t.visits),
    whatsapp: count(t.whatsappTaps),
    calls: count(t.callTaps),
    views: count(t.productViews),
    orders: count(t.orders),
  };
}
```

readTotals(data) -> the five totals as safe numbers.

```js
function totalsTiles(t) {
  return [
    { label: 'Visits', value: String(t.visits), hint: 'People who opened your shop' },
    { label: 'WhatsApp taps', value: String(t.whatsapp), hint: 'Tapped Ask on WhatsApp' },
    { label: 'Calls', value: String(t.calls), hint: 'Tapped Call shop' },
    { label: 'Orders', value: String(t.orders), hint: 'Real orders placed' },
  ];
}
```

totalsTiles(totals) -> the four tiles Visits, WhatsApp taps, Calls, Orders. Used by the report and (with a link) by Overview.

```js
export function interestReportView(data) {
  const d = data && typeof data === 'object' ? data : {};
  const t = readTotals(d);
  const days = Array.isArray(d.byDay) ? d.byDay : [];
  const top = Array.isArray(d.topProducts) ? d.topProducts : [];

  // The funnel: only when somebody visited. "Contacted you" = WhatsApp taps + calls out of every 100 visits, capped at 100.
  const contacted = outOf100(t.whatsapp + t.calls, t.visits);
  const ordered = outOf100(t.orders, t.visits);
  const funnel = contacted === null
    ? []
    : [
        { key: 'contacted', label: 'Contacted you', percent: contacted },
        { key: 'ordered', label: 'Ordered', percent: ordered },
      ];

  const biggestDay = days.reduce((m, r) => Math.max(m, count(r.visits)), 0);
  const dayRows = days.map((r) => ({
    key: r.day,
    label: formatNairobiDay(r.day),
    orders: `${plural(count(r.whatsappTaps), 'WhatsApp tap', 'WhatsApp taps')}, ${plural(count(r.callTaps), 'call', 'calls')}, ${plural(count(r.orders), 'order', 'orders')}`,
    amount: plural(count(r.visits), 'visit', 'visits'),
    percent: share(count(r.visits), biggestDay),
  }));

  const biggestTaps = top.reduce((m, r) => Math.max(m, count(r.taps)), 0);
  const topRows = top.map((r) => ({
    key: r.productId,
    label: String(r.name || 'Product'),
    orders: plural(count(r.views), 'view', 'views'),
    amount: plural(count(r.taps), 'tap', 'taps'),
    percent: share(count(r.taps), biggestTaps),
  }));

  return {
    empty: t.visits + t.whatsapp + t.calls + t.views + t.orders === 0,
    rangeText: rangeLine(d.range),
    tiles: totalsTiles(t),
    funnel,
    funnelLine: funnel.length ? `Out of every 100 visitors, ${funnel[0].percent} contacted you and ${funnel[1].percent} ordered.` : '',
    dayRows,
    topRows,
  };
}
```

interestReportView(data) -> everything the Interest and visits page draws. Never throws.

```js
export const INTEREST_OVERVIEW_PATH = '/reports/interest?period=this_week';
export const INTEREST_REPORT_HREF = '/reports/interest';
export function interestOverviewTiles(data) {
  if (!data || typeof data !== 'object' || !data.totals) return null;
  return totalsTiles(readTotals(data)).map((tile) => ({ ...tile, href: `${INTEREST_REPORT_HREF}?period=this_week` }));
}
```

interestOverviewTiles(data) -> the same four tiles with a link to the report, for the Overview page. null when the API gave nothing (so Overview simply hides the row instead of showing wrong zeros). The period is this week, matching the other Overview tiles.

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Symptom: page shows all zeros. Cause: API older than this release or migration 046 not run. Where: open /v1/reports/interest in the Network tab. Fix: run the migration, redeploy the API.
  Symptom: funnel missing. Cause: zero visits (nothing counted yet). Fix: wait for visits.

## If you only read this part

- **Why This File Exists:**   The API sends raw numbers (visits 120, whatsappTaps 14 ...). The owner needs words and a simple picture: four tiles, a line saying how many of every 100 visitors contacted you, a table by day and a list of products people ask about. This file does that translation and nothing else.
- **What It Solves:**   Real life: 200 visits, 18 WhatsApp taps, 12 calls, 9 orders -> 'Out of every 100 visitors: 15 contacted you, 5 ordered.'
- **How To Use:**   const view = interestReportView(await serverGet('/reports/interest?period=month')); <ReportTiles tiles={view.tiles} />
