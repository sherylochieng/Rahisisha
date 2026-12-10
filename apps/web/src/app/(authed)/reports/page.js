/**
 * FILE: apps/web/src/app/(authed)/reports/page.js   (Week 31 Day 2, the Reports hub)
 *
 * RELATED FILES:
 *  - apps/web/docs/src/app/reports.page.md : the guide for this file.
 *  - apps/web/src/lib/stockReportView.js : REPORTS_HUB, the list of reports shown here.
 *  - apps/web/src/app/(authed)/reports/stock/page.js : the Stock report this links to.
 *  - apps/web/src/components/owner/Sidebar.js : the Reports menu item that opens this page.
 *  - apps/web/src/components/shared/PageHeader.js, StatTile.js : the shared pieces.
 *  - apps/web/tests/stockReportLayout.test.mjs : layout rules.
 *
 * WHY THIS FILE EXISTS: one calm home for every report. Today it lists the Stock report; a Sales report can be added to REPORTS_HUB later.
 * WHY IMPORTANT: the menu needs a page to open, and owners should know where to look for reports.
 * DANGER: none (no data is fetched). Keep it a plain list so it can never fail.
 * WHAT IT SOLVES: you tap Reports in the menu and see the Stock report card.
 * SYSTEM DESIGN: layer = page (server, no API call). Flow: menu -> [hub] -> a report page. Principle: one source of truth (REPORTS_HUB), thin page.
 * RULES: every card is a real link. HOW TO USE: add a line to REPORTS_HUB to add a report.
 * REUSE IN FUTURE PROJECTS: any app with several reports: a hub page driven by one list.
 * WHEN SOMETHING GOES WRONG: a report is missing -> it is not in REPORTS_HUB.
 *
 * ALSO (Week 31 Day 4, Reports and Payments search):
 *      The hub now shows three more cards (Payments received, Unpaid orders, Sales by category) because REPORTS_HUB lists them. No code change here: the list drives the page.
 *
 * SYSTEM DESIGN PRINCIPLE:
 *      Single source of truth (REPORTS_HUB) and a thin page.
 *
 * WHY IT IS USED:
 *      The menu item Reports opens this page.
 *
 * PRACTICAL EXAMPLE:
 *      Amina taps Reports and sees four cards: Stock report, Payments received, Unpaid orders, Sales by category.
 *
 * DECISIONS:
 *      A list-driven hub: adding a report is one line, not a page edit.
 *
 * WHERE USED:
 *      Sidebar Reports item.
 *
 * TRADEOFFS:
 *      Gain: tiny page. Cost: no grouping; add sections if the list passes about eight.
 *
 * EXPLAINED PIECE BY PIECE:
 *      The page maps REPORTS_HUB to one StatTile each.
 */

import PageHeader from '../../../components/shared/PageHeader';
import StatTile from '../../../components/shared/StatTile';
import { REPORTS_HUB } from '../../../lib/stockReportView';

export default function ReportsPage() {
  return (
    <div className="space-y-6">
      <PageHeader title="Reports" subtitle="Numbers about your shop, in one place." />
      <section aria-label="Reports" className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {REPORTS_HUB.map((r) => (
          <StatTile key={r.key} label="Report" value={r.title} hint={r.text} href={r.href} />
        ))}
      </section>
    </div>
  );
}
