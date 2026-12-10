**FILE: apps/web/src/app/(authed)/reports/page.js** (Week 31 Day 2, the Reports hub)

RELATED FILES
- [page.js](../../../src/app/%28authed%29/reports/page.js) : the code.
- [stockReportView.md](../lib/stockReportView.md) : REPORTS_HUB.
- [reports.stock.page.md](reports.stock.page.md) : the report it links to.
- [Sidebar.md](../components/owner/Sidebar.md) : the Reports menu item.

## WHY THIS FILE EXISTS
One calm home for every report. Today it lists the Stock report; a Sales report can be added later.

## WHY IMPORTANT / DANGER
The menu needs a page to open. No data is fetched, so it cannot fail; keep it a plain list.

## WHAT IT SOLVES
You tap Reports in the menu and see the Stock report card.

## SYSTEM DESIGN
Layer: page (server, no API call). `menu -> [hub] -> a report page`. One source of truth: REPORTS_HUB.

## RULES
Every card is a real link.

## HOW TO USE
Add a line to REPORTS_HUB to add a report.

## REUSE IN FUTURE PROJECTS
Any app with several reports: a hub page driven by one list.

## LINE BY LINE
`PageHeader` for the title; a grid of `StatTile` cards made from `REPORTS_HUB.map`.

## WHEN SOMETHING GOES WRONG
A report is missing: it is not in REPORTS_HUB.

## IF YOU ONLY READ THIS PART
A list of report cards; add a line to add a report.

## Week 31 Day 4 update (Reports and Payments search)

The hub now lists three more reports because REPORTS_HUB lists them: Payments received, Unpaid orders, Sales by category.

**Line by line (new pieces only):**

- No code change in the page; the list drives it.

**Real life:** Amina taps Reports and sees four cards.

**When something goes wrong:** A report is missing -> it is not in REPORTS_HUB (apps/web/src/lib/stockReportView.js).

**Nothing was removed:** every earlier section above is unchanged; only the lines named here were added or adjusted.
