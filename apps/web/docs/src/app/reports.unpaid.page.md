# page.js

**FILE: apps/web/src/app/(authed)/reports/unpaid/page.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [src/app/(authed)/reports/unpaid/page.js](../../../src/app/%28authed%29/reports/unpaid/page.js) : the code itself.
- [apps/web/docs/src/app/reports.unpaid.page.md](reports.unpaid.page.md) : its own guide
- [apps/web/src/lib/reportsView.js](../../../src/lib/reportsView.js) : the words, addresses and shapes
- [apps/web/src/lib/serverApi.js](../../../src/lib/serverApi.js) : serverGet (loud on failure)
- [apps/web/src/components/owner/reports/ReportTiles.js](../../../src/components/owner/reports/ReportTiles.js) : the number tiles
- [apps/web/src/components/owner/reports/UnpaidRows.js](../../../src/components/owner/reports/UnpaidRows.js) : the list with Confirm and Remind
- [apps/web/src/lib/ownerShop.js](../../../src/lib/ownerShop.js) : the shop name for the reminder
- [apps/web/src/lib/paymentReminder.js](../../../src/lib/paymentReminder.js) : the WhatsApp text
- [apps/web/src/app/(authed)/reports/unpaid/csv/route.js](../../../src/app/%28authed%29/reports/unpaid/csv/route.js) : the Download CSV address
- [apps/api/src/controllers/reportsMoney.controller.js](../../../../api/src/controllers/reportsMoney.controller.js) : getUnpaidReport (the data)

## WHY THIS FILE EXISTS

Lists orders still waiting for payment, oldest first, and lets you chase each one.

## WHY IMPORTANT

Unpaid orders are money you have earned but not received.

## DANGER

The API shows the 200 oldest; a shop with more sees the top and the total count.

## WHAT IT SOLVES

Real life: 7 orders owe KES 12,400, the oldest has waited 5 days: Amina chases them from this page.

## SYSTEM DESIGN PRINCIPLE

Thin shell; human in the loop (reminders are sent by the owner).

## SYSTEM DESIGN

Layer: page (server). Flow: phone -> [this page] -> serverGet /v1/reports/unpaid -> unpaidReportView -> UnpaidRows. Must never: change orders.

## RULES

No period (it is "right now"). Oldest first.

## WHY IT IS USED

Opened from the Reports hub.

## PRACTICAL EXAMPLE

/reports/unpaid

## DECISIONS

No period pills: unpaid is a live list, not a period.

## WHERE USED

Reports hub tile.

## TRADEOFFS

Gain: simple. Cost: capped at 200 rows.

## HOW TO USE

Open /reports/unpaid.

## REUSE IN FUTURE PROJECTS

1. A salon booking app: the Takings and Unpaid deposits pages. 2. A school fee tracker: Fees received and Outstanding pages. Copy the file, change the words and the API path.

## WHEN SOMETHING GOES WRONG

Empty but you expect rows -> the orders are cancelled or already marked paid. No Remind -> no valid phone.

## EXPLAINED PIECE BY PIECE

Ask the API, shape it, tiles, rows, CSV link.

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import { serverGet } from '../../../../lib/serverApi';
import { ownerShop } from '../../../../lib/ownerShop';
import PageHeader from '../../../../components/shared/PageHeader';
import EmptyState from '../../../../components/shared/EmptyState';
import ReportTiles from '../../../../components/owner/reports/ReportTiles';
import UnpaidRows from '../../../../components/owner/reports/UnpaidRows';
import { BTN } from '../../../../components/owner/buttonStyles';
import { reportApiPath, reportCsvHref, unpaidReportView } from '../../../../lib/reportsView';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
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
```

Plain words: this block is explained by the comments written inside it (see the code above).

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Empty but you expect rows -> the orders are cancelled or already marked paid. No Remind -> no valid phone.

## If you only read this part

- **Why This File Exists:**   Lists orders still waiting for payment, oldest first, and lets you chase each one.
- **What It Solves:**   Real life: 7 orders owe KES 12,400, the oldest has waited 5 days: Amina chases them from this page.
- **How To Use:**   Open /reports/unpaid.
