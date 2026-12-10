# page.js

**FILE: apps/web/src/app/(authed)/reports/payments/page.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [src/app/(authed)/reports/payments/page.js](../../../src/app/%28authed%29/reports/payments/page.js) : the code itself.
- [apps/web/docs/src/app/reports.payments.page.md](reports.payments.page.md) : its own guide
- [apps/web/src/lib/reportsView.js](../../../src/lib/reportsView.js) : the words, addresses and shapes
- [apps/web/src/lib/serverApi.js](../../../src/lib/serverApi.js) : serverGet (loud on failure)
- [apps/web/src/components/owner/reports/ReportTiles.js](../../../src/components/owner/reports/ReportTiles.js) : the number tiles
- [apps/web/src/components/owner/reports/ReportPeriodBar.js](../../../src/components/owner/reports/ReportPeriodBar.js) : the period pills
- [apps/web/src/components/owner/reports/ReportBarRows.js](../../../src/components/owner/reports/ReportBarRows.js) : the rows with bars
- [apps/web/src/app/(authed)/reports/payments/csv/route.js](../../../src/app/%28authed%29/reports/payments/csv/route.js) : the Download CSV address
- [apps/api/src/controllers/reportsMoney.controller.js](../../../../api/src/controllers/reportsMoney.controller.js) : getPaymentsReport (the data)

## WHY THIS FILE EXISTS

Shows how much money came in over a period, by day and by way of paying, with a CSV for your accountant.

## WHY IMPORTANT

Owners need one honest figure for the month that agrees with the Payments page.

## DANGER

serverGet is loud: a failing API shows the error page, never a calm zero. Do not catch the error here.

## WHAT IT SOLVES

Real life: Amina opens Reports, Payments received, taps Last month: KES 84,300 from 46 orders, Till is the biggest way of paying.

## SYSTEM DESIGN PRINCIPLE

Thin shell over a pure lib; single source of truth (the API owns the numbers).

## SYSTEM DESIGN

Layer: page (server). Flow: phone -> [this page] -> serverGet /v1/reports/payments -> paymentsReportView -> components. Must never: sum money or write SQL.

## RULES

Default is this month. A custom range needs both days first (the page asks, no API call). View is By day or By way of paying.

## WHY IT IS USED

Opened from the Reports hub.

## PRACTICAL EXAMPLE

/reports/payments?period=last_month&view=method

## DECISIONS

The view switch is a pair of pills in the address, so a refresh or shared link shows the same screen.

## WHERE USED

Reports hub tile.

## TRADEOFFS

Gain: simple. Cost: a full reload on each change. Fine for a report.

## HOW TO USE

Open /reports/payments.

## REUSE IN FUTURE PROJECTS

1. A salon booking app: the Takings and Unpaid deposits pages. 2. A school fee tracker: Fees received and Outstanding pages. Copy the file, change the words and the API path.

## WHEN SOMETHING GOES WRONG

Error page -> the API is failing (read the server log). Zeros that look wrong -> compare with the Payments page for the same days; both use the same paid rule.

## EXPLAINED PIECE BY PIECE

Read the address, ask the API, shape it, draw tiles, switch pills, rows, the CSV link.

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import Link from 'next/link';
import { serverGet } from '../../../../lib/serverApi';
import PageHeader from '../../../../components/shared/PageHeader';
import SectionCard from '../../../../components/shared/SectionCard';
import FilterPills from '../../../../components/shared/FilterPills';
import EmptyState from '../../../../components/shared/EmptyState';
import ReportPeriodBar from '../../../../components/owner/reports/ReportPeriodBar';
import ReportTiles from '../../../../components/owner/reports/ReportTiles';
import ReportBarRows from '../../../../components/owner/reports/ReportBarRows';
import { BTN } from '../../../../components/owner/buttonStyles';
import { parseReportSearch, customReady, reportApiPath, reportHref, reportCsvHref, paymentsReportView } from '../../../../lib/reportsView';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
const BASE = '/reports/payments';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
export default async function PaymentsReportPage({ searchParams }) {
  const state = parseReportSearch(await searchParams);
  const ready = customReady(state);
  // Ask the API only when the period is complete.
  const view = ready ? paymentsReportView(await serverGet(reportApiPath('payments', state))) : null;
  const viewItems = [
    { key: 'day', label: 'By day', href: reportHref(BASE, { ...state, view: 'day' }) },
    { key: 'method', label: 'By way of paying', href: reportHref(BASE, { ...state, view: 'method' }) },
  ];
  return (
    <div className="space-y-5">
      <PageHeader title="Payments received" subtitle={view?.rangeText || 'Money that came in, in the period you pick.'}>
        {ready && <a href={reportCsvHref('payments', state)} className={BTN.neutral}>Download CSV</a>}
      </PageHeader>
      <ReportPeriodBar base={BASE} state={state} />
      {!ready && <EmptyState title="Pick both days" message="Choose a From day and a To day, then tap Show." />}
      {view && (
        <>
          <ReportTiles tiles={view.tiles} />
          {view.empty ? (
            <EmptyState title="No payments in this period" message="Paid orders will show here once money comes in." />
          ) : (
            <SectionCard title={state.view === 'method' ? 'By way of paying' : 'By day'} aside={<FilterPills label="Group the rows" items={viewItems} current={state.view} />}>
              <ReportBarRows rows={state.view === 'method' ? view.methodRows : view.dayRows} />
            </SectionCard>
          )}
          <Link href="/payments" className="text-sm font-semibold text-brand-orange">Open Payments</Link>
        </>
      )}
    </div>
  );
}
```

Plain words: this block is explained by the comments written inside it (see the code above).

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Error page -> the API is failing (read the server log). Zeros that look wrong -> compare with the Payments page for the same days; both use the same paid rule.

## If you only read this part

- **Why This File Exists:**   Shows how much money came in over a period, by day and by way of paying, with a CSV for your accountant.
- **What It Solves:**   Real life: Amina opens Reports, Payments received, taps Last month: KES 84,300 from 46 orders, Till is the biggest way of paying.
- **How To Use:**   Open /reports/payments.
