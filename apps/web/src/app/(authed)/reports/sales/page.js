// =============================================================================
// FILE: apps/web/src/app/(authed)/reports/sales/page.js   (Week 31 Day 4, the Sales by category report page)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/src/app/reports.sales.page.md  its own guide
//   apps/web/src/lib/reportsView.js  the words, addresses and shapes
//   apps/web/src/lib/serverApi.js  serverGet (loud on failure)
//   apps/web/src/components/owner/reports/ReportTiles.js  the number tiles
//   apps/web/src/components/owner/reports/ReportPeriodBar.js  the period pills
//   apps/web/src/components/owner/reports/ReportBarRows.js  the rows with bars
//   apps/api/src/controllers/reportsMoney.controller.js  getSalesCategories (the data)
//
// WHY THIS FILE EXISTS
//   Shows what you sold by category (Dresses, Shoes) over a period.
//
// WHY IMPORTANT
//   It tells you which kind of product earns the most.
//
// DANGER
//   Counts orders by the day they were placed (like the Sales page), so it can differ slightly from Payments received, which counts the day money arrived.
//
// WHAT IT SOLVES
//   Real life: Dresses KES 41,000, Shoes KES 22,500 in November.
//
// SYSTEM DESIGN
//   Layer: page (server). Flow: phone -> [this page] -> serverGet /v1/reports/sales-categories -> categoriesReportView. Must never: sum.
//
// SYSTEM DESIGN PRINCIPLE
//   Thin shell over a pure lib.
//
// RULES
//   Default this month; uncategorised items are grouped as No category.
//
// WHY IT IS USED
//   Opened from the Reports hub.
//
// PRACTICAL EXAMPLE
//   /reports/sales?period=this_week
//
// DECISIONS
//   Order-created day, as on the Sales page, so the two Sales screens agree.
//
// WHERE USED
//   Reports hub tile.
//
// TRADEOFFS
//   Gain: consistent with Sales. Cost: differs from Payments received by timing.
//
// HOW TO USE
//   Open /reports/sales.
//
// REUSE IN FUTURE PROJECTS
//   1. A salon booking app: the Takings and Unpaid deposits pages. 2. A school fee tracker: Fees received and Outstanding pages. Copy the file, change the words and the API path.
//
// WHEN SOMETHING GOES WRONG
//   A category is missing -> products without one appear as No category.
//
// EXPLAINED PIECE BY PIECE
//   Read the address, ask the API, tiles, bars.
// =============================================================================

import { serverGet } from '../../../../lib/serverApi';
import PageHeader from '../../../../components/shared/PageHeader';
import SectionCard from '../../../../components/shared/SectionCard';
import EmptyState from '../../../../components/shared/EmptyState';
import ReportPeriodBar from '../../../../components/owner/reports/ReportPeriodBar';
import ReportTiles from '../../../../components/owner/reports/ReportTiles';
import ReportBarRows from '../../../../components/owner/reports/ReportBarRows';
import { parseReportSearch, customReady, reportApiPath, categoriesReportView } from '../../../../lib/reportsView';

const BASE = '/reports/sales';

export default async function SalesByCategoryPage({ searchParams }) {
  const state = parseReportSearch(await searchParams);
  const ready = customReady(state);
  const view = ready ? categoriesReportView(await serverGet(reportApiPath('sales-categories', state))) : null;
  return (
    <div className="space-y-5">
      <PageHeader title="Sales by category" subtitle={view?.rangeText || 'What you sold, by kind of product.'} />
      <ReportPeriodBar base={BASE} state={state} />
      {!ready && <EmptyState title="Pick both days" message="Choose a From day and a To day, then tap Show." />}
      {view && (
        <>
          <ReportTiles tiles={view.tiles} />
          {view.empty ? (
            <EmptyState title="No sales in this period" message="Sales will show here once orders come in." />
          ) : (
            <SectionCard title="By category"><ReportBarRows rows={view.rows} /></SectionCard>
          )}
        </>
      )}
    </div>
  );
}
