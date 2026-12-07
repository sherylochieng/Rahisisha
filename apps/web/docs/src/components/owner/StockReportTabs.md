**FILE: apps/web/src/components/owner/StockReportTabs.js** (Week 31 Day 2, the shared Stock report tab bar)

RELATED FILES
- [StockReportTabs.js](../../../../src/components/owner/StockReportTabs.js) : the code.
- [stockReportView.md](../../lib/stockReportView.md) : STOCK_REPORT_TABS, the one list of tabs.
- [reports.stock.page.md](../../app/reports.stock.page.md) : tab A uses it (current="value").
- [reports.stock.moved.page.md](../../app/reports.stock.moved.page.md) : tab B uses it (current="moved").
- [stockMovedLayout.test.md](../../../tests/stockMovedLayout.test.md) : checks both pages use it.

## WHY THIS FILE EXISTS
Tab A had its tab bar written inline with the lit tab fixed to "value". With two tabs the bar must light the tab you are on and be written once (DRY), so What to buy later is one new line in STOCK_REPORT_TABS.

## WHY IMPORTANT
It is how you move between report tabs. A bar lighting the wrong tab makes you think you are on another report.

## DANGER
Tabs are real links so Back, refresh and sharing work; do not turn them into buttons. A wrong `current` lights nothing.

## WHAT IT SOLVES
On What moved, "What moved" is solid orange and "Money in stock" is a white outlined pill.

## SYSTEM DESIGN
Layer: component (presentational, server-safe, no state). `page -> [tabs] -> Link`. In: `current`. Out: a nav of links. A loop over 2 to 3 tabs.

## SYSTEM DESIGN PRINCIPLE
DRY; single source of truth (STOCK_REPORT_TABS); thin shell over a list.

## RULES
1. Lit tab: solid orange plus `aria-current="page"`. 2. Others: white with a grey outline. 3. The bar scrolls sideways on a narrow phone, with the scrollbar hidden.

## HOW TO USE
`<StockReportTabs current="moved" />`

## REUSE IN FUTURE PROJECTS
Any page group with tabs (a salon app's Bookings / Clients / Staff): pass your own list and light the one named current.

## LINE BY LINE
`STOCK_REPORT_TABS.map((tab) => ...)` draws one link per tab. `const on = tab.key === current` decides the lit one. The class string picks the orange or the outlined look.

## WHEN SOMETHING GOES WRONG
No tab lit: `current` is not a tab key. A tab missing: it is not in STOCK_REPORT_TABS.

## IF YOU ONLY READ THIS PART
One tab bar for every Stock report tab; pass `current`.
