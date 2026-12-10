// =============================================================================
// FILE: apps/web/src/app/(authed)/reports/unpaid/page.js   (Week 31 Day 4, the Unpaid orders report page)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/src/app/reports.unpaid.page.md  its own guide
//   apps/web/src/lib/reportsView.js  the words, addresses and shapes
//   apps/web/src/lib/serverApi.js  serverGet (loud on failure)
//   apps/web/src/components/owner/reports/ReportTiles.js  the number tiles
//   apps/web/src/components/owner/reports/UnpaidRows.js  the list with Confirm and Remind
//   apps/web/src/lib/ownerShop.js  the shop name for the reminder
//   apps/web/src/lib/paymentReminder.js  the WhatsApp text
//   apps/web/src/app/(authed)/reports/unpaid/csv/route.js  the Download CSV address
//   apps/api/src/controllers/reportsMoney.controller.js  getUnpaidReport (the data)
//
// WHY THIS FILE EXISTS
//   Lists orders still waiting for payment, oldest first, and lets you chase each one.
//
// WHY IMPORTANT
//   Unpaid orders are money you have earned but not received.
//
// DANGER
//   The API shows the 200 oldest; a shop with more sees the top and the total count.
//
// WHAT IT SOLVES
//   Real life: 7 orders owe KES 12,400, the oldest has waited 5 days: Amina chases them from this page.
//
// SYSTEM DESIGN
//   Layer: page (server). Flow: phone -> [this page] -> serverGet /v1/reports/unpaid -> unpaidReportView -> UnpaidRows. Must never: change orders.
//
// SYSTEM DESIGN PRINCIPLE
//   Thin shell; human in the loop (reminders are sent by the owner).
//
// RULES
//   No period (it is "right now"). Oldest first.
//
// WHY IT IS USED
//   Opened from the Reports hub.
//
// PRACTICAL EXAMPLE
//   /reports/unpaid
//
// DECISIONS
//   No period pills: unpaid is a live list, not a period.
//
// WHERE USED
//   Reports hub tile.
//
// TRADEOFFS
//   Gain: simple. Cost: capped at 200 rows.
//
// HOW TO USE
//   Open /reports/unpaid.
//
// REUSE IN FUTURE PROJECTS
//   1. A salon booking app: the Takings and Unpaid deposits pages. 2. A school fee tracker: Fees received and Outstanding pages. Copy the file, change the words and the API path.
//
// WHEN SOMETHING GOES WRONG
//   Empty but you expect rows -> the orders are cancelled or already marked paid. No Remind -> no valid phone.
//
// EXPLAINED PIECE BY PIECE
//   Ask the API, shape it, tiles, rows, CSV link.
// =============================================================================

import { serverGet } from '../../../../lib/serverApi';
import { ownerShop } from '../../../../lib/ownerShop';
import PageHeader from '../../../../components/shared/PageHeader';
import EmptyState from '../../../../components/shared/EmptyState';
import ReportTiles from '../../../../components/owner/reports/ReportTiles';
import UnpaidRows from '../../../../components/owner/reports/UnpaidRows';
import { BTN } from '../../../../components/owner/buttonStyles';
import { reportApiPath, reportCsvHref, unpaidReportView } from '../../../../lib/reportsView';

export default async function UnpaidReportPage() {
  // One call, then the shop name (the reminder text says who it is from). Sequential on purpose.
  const view = unpaidReportView(await serverGet(reportApiPath('unpaid', {})));
  const shop = await ownerShop();
  return (
    <div className="space-y-5">
      <PageHeader title="Unpaid orders" subtitle="Orders still waiting for payment, oldest first.">
        {!view.empty && <a href={reportCsvHref('unpaid', {})} className={BTN.neutral}>Download CSV</a>}
      </PageHeader>
      <ReportTiles tiles={view.tiles} />
      {view.empty ? (
        <EmptyState title="Nothing is waiting" message="Every order is paid. Nice work." />
      ) : (
        <UnpaidRows rows={view.rows} shopName={shop.name} />
      )}
    </div>
  );
}
