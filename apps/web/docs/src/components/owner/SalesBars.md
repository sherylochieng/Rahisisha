# SalesBars.js: the "Sales each day" bar chart

**FILE:** `apps/web/src/components/owner/SalesBars.js`   **Added in:** Week 30 Day 5

**RELATED FILES**
- [SalesBars.js](../../../../src/components/owner/SalesBars.js) (the code)
- [salesView.js](../../../../src/lib/salesView.js) (`barView` makes the bars it draws, `kes` the hover text)
- [dashboard/page.js](../../../../src/app/%28authed%29/dashboard/page.js) (week bars) and [sales/page.js](../../../../src/app/%28authed%29/sales/page.js) (period bars)

## WHY THIS FILE EXISTS / WHY IMPORTANT
Owners understand a row of bars faster than a table. No chart library: plain divs keep the page light and work on server render.

## DANGER
Heights come from `barView`; pass the raw API days and the bars have no height. Empty `bars` shows a calm sentence. A missing `summary` leaves screen readers without a description.

## WHAT IT SOLVES
"Which days were good?" at a glance; today's bar is orange, earlier ones peach, empty days grey.

## SYSTEM DESIGN
Layer: component (presentational). `page.js -> barView(days) -> SalesBars -> divs`. In: `bars`, `summary`, `height` (pixels). Out: a flex row. Never: do maths. 7 or 30 bars both fit; labels thin out for long lists (done by `barView`).

## SYSTEM DESIGN PRINCIPLE / RULES
Functional core in `barView`, thin shell here. `role="img"` plus `aria-label` gives one sentence instead of reading every bar. Each bar has a `title` ("2026-12-03: KES 8,450 from 3 orders") for hover or long-press.

## HOW TO USE
```jsx
<SalesBars bars={barView(week.days)} height={130} summary="Sales this week" />
```

## REUSE IN FUTURE PROJECTS
Salon: bookings per day. Farm marketplace: kilos sold per day. Copy, keep `barView`, change the `title` text and colours.

## WHEN SOMETHING GOES WRONG
Bars have no height: parent has no fixed height or `heightPct` missing. Labels crowd: list longer than 7 and `showLabel` ignored. Wrong day under a bar: see the weekday note in the salesView guide.

## LINE BY LINE
`if (!bars || bars.length === 0)` returns the calm sentence. The wrapper is `flex items-end gap-1.5` with the given pixel height so bars stand on one floor. Each column is `flex-1 min-w-0` so 30 bars share the width. The bar's `style={{ height: heightPct% }}`; colour: orange for the last (today), peach for sold days, grey for empty. The label `<p>` is empty when `showLabel` is false but keeps its height so bars line up.

## IF YOU ONLY READ THIS PART
Feed it `barView(days)`. It draws; it never counts.
