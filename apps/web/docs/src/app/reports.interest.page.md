# page.js

**FILE: apps/web/src/app/(authed)/reports/interest/page.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [src/app/(authed)/reports/interest/page.js](../../../src/app/%28authed%29/reports/interest/page.js) : the code itself.
- apps/web/docs/src/app/(authed)/reports/interest/page.md : .. the guide for this file (guide written alongside the delivery)
- [apps/web/src/lib/interestView.js](../../../src/lib/interestView.js) : .. turns the API numbers into tiles and rows
- [apps/web/src/lib/reportsView.js](../../../src/lib/reportsView.js) : .. parseReportSearch, customReady, reportApiPath, reportHref (shared by every report)
- [apps/web/src/components/owner/reports/ReportPeriodBar.js](../../../src/components/owner/reports/ReportPeriodBar.js) : .. This week / This month / Pick dates
- [apps/web/src/components/owner/reports/ReportTiles.js](../../../src/components/owner/reports/ReportTiles.js) : .. the four tiles
- [apps/web/src/components/owner/reports/ReportBarRows.js](../../../src/components/owner/reports/ReportBarRows.js) : .. the day and product rows with bars
- [apps/web/src/lib/stockReportView.js](../../../src/lib/stockReportView.js) : .. REPORTS_HUB lists this report on the Reports page
- [apps/web/src/components/owner/Sidebar.js](../../../src/components/owner/Sidebar.js) : .. the menu item Interest and visits
- [apps/api/src/controllers/reportsInterest.controller.js](../../../../api/src/controllers/reportsInterest.controller.js) : .. GET /v1/reports/interest, the data source
- [apps/web/tests/interestLayout.test.mjs](../../../tests/interestLayout.test.mjs) : .. checks this page is built from the shared pieces

## WHY THIS FILE EXISTS

The page where you see how many people looked at your shop, how many tapped WhatsApp or Call, and which products people ask about. It sits under Reports, next to Payments received.

## WHY IMPORTANT

It answers 'is anyone looking, and do they get in touch?' which tells you whether to share your link more or fix your photos and prices.

## DANGER

If it fetched before both custom dates are picked, the API would answer 400 and the page would break; the customReady check stops that. If it built its own tiles instead of the shared ones, this page would stop matching the other reports.

## WHAT IT SOLVES

Real life: Mama Achieng shares her link on WhatsApp status on Monday. By Friday this page says 85 visits, 11 WhatsApp taps, and Black heels is the most asked about.

## SYSTEM DESIGN PRINCIPLE

Thin shell over pure rules (interestView). DRY: same period bar, tiles, rows and empty state as Payments received.

## SYSTEM DESIGN

Layer: page (server component).
  Flow: menu / hub / Overview tile -> [this page] -> serverGet /reports/interest -> controller -> service -> shop_events + orders (RLS).
  In: the address words (period, from, to). Out: the page. Must never: compute numbers itself or show personal data.
  Scaling: one request, one shop.

## RULES

- Same period choices as the other reports.
  - Nothing personal is shown, only counts.
  - Empty period shows a friendly message.
  - Counting starts the day this feature ships.

## WHY IT IS USED

Linked from three places (sidebar, Reports hub, Overview row) so you find it without hunting.

## PRACTICAL EXAMPLE

Open /reports/interest?period=this_week to see the last 7 days.

## DECISIONS

A full page plus a small Overview row (mockup A+B you approved). The period bar and layout are copied from Payments received by reuse, not by copy-paste.

## WHERE USED

Route /reports/interest.

## TRADEOFFS

Rough counts (one visit per phone per day) in return for no tracking of people.

## HOW TO USE

Open Interest and visits in the menu, pick a period, read the four tiles, then the line about every 100 visitors, then the products list.

## REUSE IN FUTURE PROJECTS

1. Salon app: copy as /reports/interest with the label 'Bookings'.
  2. Farm marketplace: same page for buyer calls.
  Copy checklist: page.js, interestView.js, the API endpoint; shared report components are already there.

## WHEN SOMETHING GOES WRONG

Symptom: 'Pick both days' message. Cause: custom period without both dates. Fix: choose both.
  Symptom: always empty. Cause: nobody visited yet, or API not redeployed. Where: the Network tab. Fix: redeploy API and run migration 046.

## EXPLAINED PIECE BY PIECE

The page reads the period from the address, asks the API only when the period is complete, then draws tiles, the funnel sentence, the by-day rows and the products list.

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import Link from 'next/link';
import { serverGet } from '../../../../lib/serverApi';
import PageHeader from '../../../../components/shared/PageHeader';
import SectionCard from '../../../../components/shared/SectionCard';
import EmptyState from '../../../../components/shared/EmptyState';
import ReportPeriodBar from '../../../../components/owner/reports/ReportPeriodBar';
import ReportTiles from '../../../../components/owner/reports/ReportTiles';
import ReportBarRows from '../../../../components/owner/reports/ReportBarRows';
import { parseReportSearch, customReady, reportApiPath } from '../../../../lib/reportsView';
import { interestReportView } from '../../../../lib/interestView';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
const BASE = '/reports/interest';
```

The address of this page without any words; ReportPeriodBar adds ?period=... to it.

```js
export default async function InterestReportPage({ searchParams }) {
  const state = parseReportSearch(await searchParams);
  const ready = customReady(state);
  const view = ready ? interestReportView(await serverGet(reportApiPath('interest', state))) : null;

  return (
    <div className="space-y-5">
      <PageHeader title="Interest and visits" subtitle={view?.rangeText || 'How many people looked at your shop, and got in touch.'} />
      <ReportPeriodBar base={BASE} state={state} />

      {!ready && <EmptyState title="Pick both days" message="Choose a From day and a To day, then tap Show." />}

      {view && (
        <>
          <ReportTiles tiles={view.tiles} />
          {view.empty ? (
            <EmptyState title="Nothing counted in this period yet" message="Visits and taps are counted from the day this page started. Share your shop link and check back." />
          ) : (
            <>
              {view.funnelLine && (
                <SectionCard title="Out of every 100 visitors">
                  <p className="text-sm text-brand-navy">{view.funnelLine}</p>
                  <p className="mt-1 text-xs text-gray-500">A rough guide: each phone is counted once a day, and nothing about the person is kept.</p>
                </SectionCard>
              )}
              <SectionCard title="Most asked about">
                {view.topRows.length ? (
                  <ReportBarRows rows={view.topRows} />
                ) : (
                  <p className="text-sm text-gray-500">No product has been asked about yet. Taps on a product page&apos;s WhatsApp or Call button show up here.</p>
                )}
              </SectionCard>
              <SectionCard title="By day">
                <ReportBarRows rows={view.dayRows} />
              </SectionCard>
            </>
          )}
          <Link href="/reports" className="text-sm font-semibold text-brand-orange">All reports</Link>
        </>
      )}
    </div>
  );
}
```

The page. searchParams carries the period the owner picked. Nothing is fetched until the period is complete.

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Symptom: 'Pick both days' message. Cause: custom period without both dates. Fix: choose both.
  Symptom: always empty. Cause: nobody visited yet, or API not redeployed. Where: the Network tab. Fix: redeploy API and run migration 046.

## If you only read this part

- **Why This File Exists:**   The page where you see how many people looked at your shop, how many tapped WhatsApp or Call, and which products people ask about. It sits under Reports, next to Payments received.
- **What It Solves:**   Real life: Mama Achieng shares her link on WhatsApp status on Monday. By Friday this page says 85 visits, 11 WhatsApp taps, and Black heels is the most asked about.
- **How To Use:**   Open Interest and visits in the menu, pick a period, read the four tiles, then the line about every 100 visitors, then the products list.
